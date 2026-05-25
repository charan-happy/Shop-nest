import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const [products, setProducts] = useState<any[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    fetch('http://localhost:8000/catalog/products')
      .then(res => res.json())
      .then(data => setProducts(data.slice(0, 3)))
      .catch(() => {})
  }, [])

  return (
    <div className="relative">
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="hero-glow"></div>
        <div className="max-w-7xl mx-auto px-4 py-20 text-center relative z-10">
          <div className="animate-fade-in-up">
            <span className="inline-block bg-orange-500/20 text-orange-400 px-4 py-2 rounded-full text-sm font-medium mb-6">
              India's Premium Shopping Destination
            </span>
          </div>
          <h1 className="text-6xl md:text-8xl font-bold mb-6 animate-fade-in-up">
            Shop <span className="gradient-text">Nest</span>
          </h1>
          <p className="text-xl md:text-2xl text-slate-400 max-w-2xl mx-auto mb-10">
            Discover premium products with exclusive deals.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button onClick={() => navigate('/products')} className="btn-primary text-lg px-8 py-4">
              Shop Now
            </button>
            <button onClick={() => navigate('/register')} className="btn-secondary text-lg px-8 py-4">
              Create Account
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold mb-10 text-center">
          Trending <span className="gradient-text">Products</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="product-card">
              <img src={product.image} alt={product.name} className="product-image" />
              <div className="p-5">
                <h3 className="font-semibold mb-2">{product.name}</h3>
                <p className="price-tag">₹{product.price?.toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}