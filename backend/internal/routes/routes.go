package routes

import (
	"inserv-backend/internal/config"
	"inserv-backend/internal/handlers"
	"inserv-backend/internal/middleware"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func Setup(r *gin.Engine, db *gorm.DB, cfg *config.Config) {
	// Middleware
	r.Use(middleware.CORS(cfg))

	// Handlers
	authHandler := handlers.NewAuthHandler(db, cfg)
	serverHandler := handlers.NewServerHandler(db)
	serviceHandler := handlers.NewServiceHandler(db)
	dashboardHandler := handlers.NewDashboardHandler(db)

	terminalHandler := handlers.NewTerminalHandler(db)
	folderHandler := handlers.NewFolderHandler(db)

	// API routes
	api := r.Group("/api")
	{
		// Auth routes (public)
		auth := api.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
		}

		// Terminal WebSocket (auth via query param)
		api.GET("/terminal/ssh", terminalHandler.SSHConnect)

		// Protected routes
		protected := api.Group("")
		protected.Use(middleware.Auth(cfg))
		{
			// Auth
			protected.GET("/auth/me", authHandler.Me)

			// Dashboard
			protected.GET("/dashboard/stats", dashboardHandler.Stats)

			// Servers
			servers := protected.Group("/servers")
			{
				servers.GET("", serverHandler.List)
				servers.POST("", serverHandler.Create)
				servers.GET("/:id", serverHandler.Get)
				servers.PUT("/:id", serverHandler.Update)
				servers.DELETE("/:id", serverHandler.Delete)

				// Server credentials
				servers.GET("/:id/credentials", serverHandler.ListCredentials)
				servers.POST("/:id/credentials", serverHandler.CreateCredential)

				// Server services
				servers.GET("/:id/services", serviceHandler.List)
				servers.POST("/:id/services", serviceHandler.Create)
			}

			// Credentials (by ID)
			protected.PUT("/credentials/:credentialId", serverHandler.UpdateCredential)
			protected.DELETE("/credentials/:credentialId", serverHandler.DeleteCredential)

			// Services (by ID)
			protected.GET("/services/:serviceId", serviceHandler.Get)
			protected.PUT("/services/:serviceId", serviceHandler.Update)
			protected.DELETE("/services/:serviceId", serviceHandler.Delete)
			
			// Folders
			folders := protected.Group("/folders")
			{
				folders.GET("", folderHandler.List)
				folders.POST("", folderHandler.Create)
				folders.PUT("/:id", folderHandler.Update)
				folders.DELETE("/:id", folderHandler.Delete)
			}
		}
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})
}
