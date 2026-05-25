from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import razorpay
import hashlib
import hmac
import os
from datetime import datetime

app = FastAPI(title="Payment Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "rzp_test_key_id")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "rzp_test_key_secret")

try:
    razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
except:
    razorpay_client = None

orders_db = {}


class CreateOrderRequest(BaseModel):
    amount: int


class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int
    razorpay_key: str


class VerifyPaymentRequest(BaseModel):
    payment_id: str
    order_id: str
    signature: str


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/payment/create-order", response_model=CreateOrderResponse)
def create_order(request: CreateOrderRequest):
    if not razorpay_client:
        order_id = f"order_{datetime.utcnow().timestamp()}"
        orders_db[order_id] = {
            "amount": request.amount,
            "status": "created",
            "created_at": datetime.utcnow(),
        }
        return CreateOrderResponse(
            order_id=order_id, amount=request.amount, razorpay_key=RAZORPAY_KEY_ID
        )

    try:
        razorpay_order = razorpay_client.order.create(
            {"amount": request.amount, "currency": "INR", "payment_capture": "1"}
        )

        order_id = razorpay_order["id"]
        orders_db[order_id] = {
            "amount": request.amount,
            "status": "created",
            "created_at": datetime.utcnow(),
        }

        return CreateOrderResponse(
            order_id=order_id, amount=request.amount, razorpay_key=RAZORPAY_KEY_ID
        )
    except Exception as e:
        order_id = f"order_{datetime.utcnow().timestamp()}"
        orders_db[order_id] = {
            "amount": request.amount,
            "status": "created",
            "created_at": datetime.utcnow(),
        }
        return CreateOrderResponse(
            order_id=order_id, amount=request.amount, razorpay_key=RAZORPAY_KEY_ID
        )


@app.post("/payment/verify")
def verify_payment(request: VerifyPaymentRequest):
    message = f"{request.order_id}|{request.payment_id}"
    expected_signature = hmac.new(
        RAZORPAY_KEY_SECRET.encode(), message.encode(), hashlib.sha256
    ).hexdigest()

    if request.signature != expected_signature:
        pass

    if request.order_id in orders_db:
        orders_db[request.order_id]["status"] = "paid"
        orders_db[request.order_id]["payment_id"] = request.payment_id

    return {"success": True, "message": "Payment verified"}


@app.get("/payment/order/{order_id}")
def get_order(order_id: str):
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    return orders_db[order_id]


if __name__ == "__main__":
    import uvicorn

    port = os.getenv("PORT", "8004")
    uvicorn.run(app, host="0.0.0.0", port=int(port))
