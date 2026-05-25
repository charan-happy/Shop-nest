const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  stock: number
  category: string
  rating?: number
}

export interface CartItem {
  product_id: string
  quantity: number
  product?: Product
}

export interface Order {
  id: string
  items: CartItem[]
  total: number
  status: string
  created_at: string
  quantity?: number
}

class ApiService {
  private token: string | null = localStorage.getItem('token')

  setToken(token: string) {
    this.token = token
    localStorage.setItem('token', token)
  }

  clearToken() {
    this.token = null
    localStorage.removeItem('token')
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...options.headers,
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }))
      throw new Error(error.message || 'Request failed')
    }

    return response.json()
  }

  async login(email: string, password: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    this.setToken(data.token)
    return data
  }

  async register(email: string, password: string, name: string) {
    return this.request<{ message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })
  }

  async getProducts(category?: string) {
    const query = category ? `?category=${category}` : ''
    return this.request<Product[]>(`/catalog/products${query}`)
  }

  async getProduct(id: string) {
    return this.request<Product>(`/catalog/products/${id}`)
  }

  async getCart() {
    return this.request<{ items: CartItem[] }>('/cart')
  }

  async addToCart(productId: string, quantity: number) {
    return this.request<{ message: string }>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    })
  }

  async updateCartItem(productId: string, quantity: number) {
    return this.request<{ message: string }>(`/cart/items/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    })
  }

  async removeFromCart(productId: string) {
    return this.request<{ message: string }>(`/cart/items/${productId}`, {
      method: 'DELETE',
    })
  }

  async createPaymentOrder(amount: number) {
    return this.request<{ order_id: string; amount: number; razorpay_key: string }>(
      '/payment/create-order',
      { method: 'POST', body: JSON.stringify({ amount }) }
    )
  }

  async verifyPayment(paymentId: string, orderId: string, signature: string) {
    return this.request<{ success: boolean }>('/payment/verify', {
      method: 'POST',
      body: JSON.stringify({ payment_id: paymentId, order_id: orderId, signature }),
    })
  }

  async getOrders() {
    return this.request<Order[]>('/orders')
  }

  async getOrder(id: string) {
    return this.request<Order>(`/orders/${id}`)
  }
}

export const api = new ApiService()