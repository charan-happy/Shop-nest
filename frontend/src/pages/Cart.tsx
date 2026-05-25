import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

export default function Cart() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.getCart().then((data) => {
      setItems(data.items || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const total = items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0)

  const handleRemove = async (productId: string) => {
    await api.removeFromCart(productId)
    setItems(items.filter(i => i.product_id !== productId))
  }

  const handleUpdateQty = async (productId: string, qty: number) => {
    if (qty <= 0) {
      await handleRemove(productId)
    } else {
      await api.updateCartItem(productId, qty)
      setItems(items.map(i => i.product_id === productId ? { ...i, quantity: qty } : i))
    }
  }

  if (loading) return (
    <div className="flex justify-center py-24">
      <div className="loading-spinner w-14 h-14"></div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">
          Shopping <span className="gradient-text">Cart</span>
        </h1>
        <p className="text-slate-400">{items.length} items in your cart</p>
      </div>
      
      {items.length === 0 ? (
        <div className="glass-card p-12 text-center animate-fade-in-up">
          <div className="w-24 h-24 rounded-2xl orange-gradient flex items-center justify-center mx-auto mb-6 animate-float">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
          <p className="text-slate-400 mb-8">Looks like you haven't added anything yet</p>
          <button onClick={() => navigate('/products')} className="btn-primary">
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <div 
              key={item.product_id} 
              className="glass-card p-4 flex items-center gap-4 animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <img 
                src={item.product?.image} 
                alt={item.product?.name} 
                className="w-24 h-24 object-cover rounded-xl"
              />
              <div className="flex-1">
                <h3 className="font-semibold">{item.product?.name}</h3>
                <p className="text-slate-400 text-sm line-clamp-1">{item.product?.description}</p>
                <p className="price-tag mt-2">₹{(item.product?.price || 0).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => handleUpdateQty(item.product_id, item.quantity - 1)} 
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
                >
                  -
                </button>
                <span className="w-8 text-center font-semibold">{item.quantity}</span>
                <button 
                  onClick={() => handleUpdateQty(item.product_id, item.quantity + 1)} 
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
                >
                  +
                </button>
              </div>
              <button 
                onClick={() => handleRemove(item.product_id)} 
                className="w-10 h-10 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 flex items-center justify-center transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))}
          
          <div className="glass-card p-6 mt-8">
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg text-slate-400">Subtotal</span>
              <span className="text-2xl font-bold">₹{total.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center mb-6">
              <span className="text-slate-400">Shipping</span>
              <span className="text-green-400">Free</span>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-slate-700 mb-6">
              <span className="text-xl font-bold">Total</span>
              <span className="price-tag text-3xl">₹{total.toLocaleString('en-IN')}</span>
            </div>
            <button 
              onClick={() => navigate('/checkout')} 
              className="btn-primary w-full py-4 text-lg"
            >
              Checkout Now
            </button>
          </div>
        </div>
      )}
    </div>
  )
}