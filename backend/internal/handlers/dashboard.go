package handlers

import (
	"net/http"

	"inserv-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type DashboardHandler struct {
	db *gorm.DB
}

func NewDashboardHandler(db *gorm.DB) *DashboardHandler {
	return &DashboardHandler{db: db}
}

type DashboardStats struct {
	TotalServers    int64            `json:"total_servers"`
	TotalServices   int64            `json:"total_services"`
	ByEnvironment   map[string]int64 `json:"by_environment"`
	RecentServers   []models.Server  `json:"recent_servers"`
}

func (h *DashboardHandler) Stats(c *gin.Context) {
	userID := c.GetUint("user_id")

	var stats DashboardStats
	stats.ByEnvironment = make(map[string]int64)

	// Total servers
	h.db.Model(&models.Server{}).Where("user_id = ?", userID).Count(&stats.TotalServers)

	// Total services (via join)
	h.db.Model(&models.Service{}).
		Joins("JOIN servers ON services.server_id = servers.id").
		Where("servers.user_id = ?", userID).
		Count(&stats.TotalServices)

	// By environment
	environments := []string{"dev", "staging", "production"}
	for _, env := range environments {
		var count int64
		h.db.Model(&models.Server{}).Where("user_id = ? AND environment = ?", userID, env).Count(&count)
		stats.ByEnvironment[env] = count
	}

	// Recent servers
	h.db.Where("user_id = ?", userID).
		Preload("Services").
		Order("created_at DESC").
		Limit(5).
		Find(&stats.RecentServers)

	c.JSON(http.StatusOK, stats)
}
