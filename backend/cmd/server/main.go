package main

import (
	"io"
	"log"
	"os"

	"inserv-backend/internal/config"
	"inserv-backend/internal/database"
	"inserv-backend/internal/routes"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	// Initialize config
	cfg := config.New()

	// Configure logging for production
	if cfg.Environment == "production" {
		// Disable debug output in production
		log.SetFlags(log.LstdFlags | log.Lshortfile)
		gin.DefaultWriter = io.Discard
		gin.DefaultErrorWriter = os.Stderr
	}

	// Initialize database
	db, err := database.New(cfg.DatabasePath, cfg.Environment)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Run migrations
	if err := database.Migrate(db); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Setup Gin
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Use custom middleware for production logging
	var r *gin.Engine
	if cfg.Environment == "production" {
		r = gin.New()
		r.Use(gin.Recovery())
		// Production logger - only log errors
		r.Use(gin.LoggerWithConfig(gin.LoggerConfig{
			SkipPaths: []string{"/health"},
		}))
	} else {
		r = gin.Default()
	}

	// Setup routes
	routes.Setup(r, db, cfg)

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port http://localhost:%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: http://localhost:%v", err)
	}
}
