import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Products() {
  const [products, setProducts] = useState<any[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    fetch('http://localhost:8000/catalog/products')
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.log('Error:', err))
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-4">Products ({products.length})</h1>
      <button onClick={() => window.location.reload()} className="mb-4 px-4 py-2 bg-blue-500 text-white rounded">Refresh</button>
      
      <div className="grid grid-cols-3 gap-4">
        {products.map((p: any) => (
          <div key={p.id} className="border rounded-lg p-4">
            <img src={p.image} alt={p.name} className="w-full h-48 object-cover mb-2" />
            <h3 className="font-bold">{p.name}</h3>
            <p className="text-orange-500">₹{p.price}</p>
            <button 
              onClick={() => navigate('/login')}
              className="w-full mt-2 py-2 bg-orange-500 text-white rounded"
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>
      
      {products.length === 0 && (
        <p className="text-center mt-10">Loading... or no products found</p>
      )}
    </div>
  )
}