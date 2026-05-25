package main

import (
	"database/sql"
	"log"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

type Order struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	ProductID int       `json:"product_id"`
	Quantity  int       `json:"quantity"`
	Total     float64   `json:"total"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type OrderHandler struct {
	db *sql.DB
}

func NewOrderHandler(db *sql.DB) *OrderHandler {
	return &OrderHandler{db: db}
}

func RunMigrations(db *sql.DB) error {
	query := `
	CREATE TABLE IF NOT EXISTS orders (
		id SERIAL PRIMARY KEY,
		user_id INT NOT NULL,
		product_id INT NOT NULL,
		quantity INT NOT NULL,
		total DECIMAL(10,2) NOT NULL,
		status VARCHAR(50) DEFAULT 'pending',
		created_at TIMESTAMP DEFAULT NOW()
	)`
	_, err := db.Exec(query)
	return err
}

func (h *OrderHandler) GetOrders(c *gin.Context) {
	userID := c.Query("user_id")
	rows, err := h.db.Query("SELECT id, user_id, product_id, quantity, total, status, created_at FROM orders WHERE user_id = $1", userID)
	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var orders []Order
	for rows.Next() {
		var o Order
		if err := rows.Scan(&o.ID, &o.UserID, &o.ProductID, &o.Quantity, &o.Total, &o.Status, &o.CreatedAt); err != nil {
			continue
		}
		orders = append(orders, o)
	}
	c.JSON(200, orders)
}

func (h *OrderHandler) CreateOrder(c *gin.Context) {
	var req struct {
		UserID    int     `json:"user_id"`
		ProductID int     `json:"product_id"`
		Quantity  int     `json:"quantity"`
		Total     float64 `json:"total"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(400, gin.H{"error": err.Error()})
		return
	}

	var orderID int
	err := h.db.QueryRow(`
		INSERT INTO orders (user_id, product_id, quantity, total, status)
		VALUES ($1, $2, $3, $4, 'pending')
		RETURNING id`,
		req.UserID, req.ProductID, req.Quantity, req.Total,
	).Scan(&orderID)

	if err != nil {
		c.JSON(500, gin.H{"error": err.Error()})
		return
	}
	c.JSON(201, gin.H{"order_id": orderID, "status": "pending"})
}

func (h *OrderHandler) GetOrder(c *gin.Context) {
	id := c.Param("id")
	var o Order
	err := h.db.QueryRow(`
		SELECT id, user_id, product_id, quantity, total, status, created_at 
		FROM orders WHERE id = $1`, id).Scan(&o.ID, &o.UserID, &o.ProductID, &o.Quantity, &o.Total, &o.Status, &o.CreatedAt)

	if err != nil {
		c.JSON(404, gin.H{"error": "order not found"})
		return
	}
	c.JSON(200, o)
}

func authMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(401, gin.H{"error": "unauthorized"})
			c.Abort()
			return
		}
		c.Next()
	}
}

func main() {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://shopnest:shopnest123@postgres:5432/shopnest?sslmode=disable"
	}

	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatalf("Failed to ping database: %v", err)
	}

	if err := RunMigrations(db); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	handler := NewOrderHandler(db)
	r := gin.Default()

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	orders := r.Group("/orders")
	orders.Use(authMiddleware())
	{
		orders.GET("", handler.GetOrders)
		orders.POST("", handler.CreateOrder)
		orders.GET("/:id", handler.GetOrder)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8005"
	}

	log.Printf("Order service starting on port %s", port)
	r.Run(":" + port)
}
