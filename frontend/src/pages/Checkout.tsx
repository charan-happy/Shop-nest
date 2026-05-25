import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

declare global {
  interface Window {
    Razorpay: any
  }
}

export default function Checkout() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cartItems, setCartItems] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [step, setStep] = useState(1)
  const navigate = useNavigate()

  useEffect(() => {
    api.getCart().then((data) => {
      setCartItems(data.items || [])
      const t = data.items?.reduce((sum: number, item: any) => sum + (item.product?.price || 0) * item.quantity, 0) || 0
      setTotal(t)
    }).catch(() => {})
  }, [])

  const handlePayment = async () => {
    if (cartItems.length === 0) {
      setError('Your cart is empty')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { order_id, amount, razorpay_key } = await api.createPaymentOrder(Math.round(total * 100))

      const options = {
        key: razorpay_key,
        amount: amount,
        currency: 'INR',
        name: 'ShopNest',
        description: 'Order Payment',
        order_id: order_id,
        handler: async (response: any) => {
          try {
            const verifyResult = await api.verifyPayment(
              response.razorpay_payment_id,
              response.razorpay_order_id,
              response.razorpay_signature
            )
            
            if (verifyResult.success) {
              navigate('/orders')
            }
          } catch (err) {
            setError('Payment verification failed')
          }
        },
        prefill: {
          name: 'Customer',
          email: 'customer@example.com',
          contact: '9999999999'
        },
        theme: { color: '#f97316' }
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err: any) {
      setError(err.message || 'Payment failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">
          <span className="gradient-text">Checkout</span>
        </h1>
        <p className="text-slate-400">Complete your order</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="glass-card p-6">
            <div className="flex gap-3 mb-8">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 1 ? 'orange-gradient' : 'bg-slate-800'}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 2 ? 'cyan-gradient' : 'bg-slate-800'}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 3 ? 'purple-gradient' : 'bg-slate-800'}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            {step === 1 && (
              <div>
                <h2 className="text-xl font-semibold mb-6">Delivery Address</h2>
                <div className="space-y-4">
                  <input type="text" placeholder="Full Name" className="input-field" defaultValue="John Doe" />
                  <input type="text" placeholder="Address Line 1" className="input-field" defaultValue="123 Main Street" />
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="City" className="input-field" defaultValue="Mumbai" />
                    <input type="text" placeholder="Pincode" className="input-field" defaultValue="400001" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="State" className="input-field" defaultValue="Maharashtra" />
                    <input type="text" placeholder="Mobile" className="input-field" defaultValue="9988776655" />
                  </div>
                </div>
                <button onClick={() => setStep(2)} className="btn-primary w-full mt-6">
                  Continue to Payment
                </button>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="text-xl font-semibold mb-6">Payment Method</h2>
                <div className="space-y-3">
                  <div className="glass-card p-4 flex items-center gap-3 cursor-pointer border-orange-500">
                    <input type="radio" name="payment" defaultChecked className="w-5 h-5 accent-orange-500" />
                    <div>
                      <p className="font-semibold">UPI / Card / Net Banking</p>
                      <p className="text-sm text-slate-400">Pay securely with Razorpay</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 mt-6">
                  <button onClick={() => setStep(1)} className="btn-secondary flex-1">
                    Back
                  </button>
                  <button onClick={handlePayment} disabled={loading} className="btn-primary flex-1">
                    {loading ? 'Processing...' : 'Pay Now'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="glass-card p-6 sticky top-20">
            <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
            
            <div className="space-y-3 mb-4 max-h-60 overflow-y-auto scrollbar-thin">
              {cartItems.map((item) => (
                <div key={item.product_id} className="flex gap-3">
                  <img src={item.product?.image} alt="" className="w-12 h-12 object-cover rounded-lg" />
                  <div className="flex-1">
                    <p className="text-sm font-medium line-clamp-1">{item.product?.name}</p>
                    <p className="text-xs text-slate-400">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold">₹{((item.product?.price || 0) * item.quantity).toLocaleString('en-IN')}</p>
                </div>
              ))}
              {cartItems.length === 0 && (
                <p className="text-slate-400 text-sm">Your cart is empty</p>
              )}
            </div>
            
            <div className="border-t border-slate-700 pt-3 mt-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Shipping</span>
                <span className="text-green-400">Free</span>
              </div>
            </div>
            
            <div className="border-t border-slate-700 pt-3 mt-3 flex justify-between">
              <span className="font-semibold">Total</span>
              <span className="price-tag text-xl">₹{total.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="fixed bottom-4 right-4 bg-red-500/90 text-white px-6 py-3 rounded-xl shadow-lg">
          {error}
        </div>
      )}
    </div>
  )
}