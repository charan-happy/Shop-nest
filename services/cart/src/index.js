import express from 'express'
import Redis from 'ioredis'

const app = express()
app.use(express.json())

const redisClient = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  lazy: true
})

const CATALOG_SERVICE = process.env.CATALOG_SERVICE_URL || 'http://localhost:8002'

const getCartKey = (userId) => `cart:${userId}`

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.get('/cart', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || 'anonymous'
    const cartKey = getCartKey(userId)
    const items = await redisClient.hgetall(cartKey)
    
    if (!items || Object.keys(items).length === 0) {
      return res.json({ items: [] })
    }

    const cartItems = await Promise.all(
      Object.keys(items).map(async (productId) => {
        try {
          const response = await fetch(`${CATALOG_SERVICE}/catalog/products/${productId}`)
          const product = await response.json()
          return { product_id: productId, quantity: parseInt(items[productId]), product }
        } catch {
          return { product_id: productId, quantity: parseInt(items[productId]), product: null }
        }
      })
    )

    res.json({ items: cartItems.filter(i => i.product) })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cart' })
  }
})

app.post('/cart/items', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || 'anonymous'
    const { product_id, quantity = 1 } = req.body
    
    if (!product_id) {
      return res.status(400).json({ error: 'product_id required' })
    }

    const cartKey = getCartKey(userId)
    const existing = await redisClient.hget(cartKey, product_id)
    const newQuantity = existing ? parseInt(existing) + quantity : quantity

    await redisClient.hset(cartKey, product_id, newQuantity.toString())
    await redisClient.expire(cartKey, 7 * 24 * 60 * 60)

    res.json({ message: 'Item added to cart' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to add item' })
  }
})

app.put('/cart/items/:productId', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || 'anonymous'
    const { productId } = req.params
    const { quantity } = req.body

    if (quantity <= 0) {
      await redisClient.hdel(getCartKey(userId), productId)
    } else {
      await redisClient.hset(getCartKey(userId), productId, quantity.toString())
    }

    res.json({ message: 'Cart updated' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cart' })
  }
})

app.delete('/cart/items/:productId', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || 'anonymous'
    await redisClient.hdel(getCartKey(userId), req.params.productId)
    res.json({ message: 'Item removed' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove item' })
  }
})

const PORT = process.env.PORT || 8003
app.listen(PORT, () => {
  console.log(`Cart service running on port ${PORT}`)
})