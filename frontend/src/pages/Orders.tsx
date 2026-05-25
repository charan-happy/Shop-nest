import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, Order } from '../services/api'

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.getOrders().then(setOrders).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex justify-center py-24">
      <div className="loading-spinner w-14 h-14"></div>
    </div>
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'bg-green-500'
      case 'shipped': return 'bg-blue-500'
      case 'processing': return 'bg-yellow-500'
      default: return 'bg-purple-500'
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">
          My <span className="gradient-text">Orders</span>
        </h1>
        <p className="text-slate-400">Track and manage your orders</p>
      </div>
      
      {orders.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-24 h-24 rounded-2xl orange-gradient flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
          <p className="text-slate-400 mb-8">You haven't placed any orders</p>
          <button onClick={() => navigate('/products')} className="btn-primary">
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, index) => (
            <div 
              key={order.id} 
              className="glass-card p-6 animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold">Order #{order.id}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)} text-white`}>
                      {order.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400">{new Date(order.created_at).toLocaleDateString('en-IN', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</p>
                </div>
                <div className="text-right">
                  <p className="price-tag text-xl">₹{(order.total || 0).toLocaleString('en-IN')}</p>
                </div>
              </div>
              
              <div className="border-t border-slate-700 pt-4">
                <p className="text-sm text-slate-400 mb-3">Items</p>
                <div className="space-y-2">
                  {(order.items || []).map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-slate-300">{item.product?.name || 'Product'} x {item.quantity || 1}</span>
                      <span>₹{((item.product?.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex gap-3 mt-4">
                <button className="btn-secondary text-sm py-2 px-4">
                  View Details
                </button>
                <button className="btn-primary text-sm py-2 px-4">
                  Track Order
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}