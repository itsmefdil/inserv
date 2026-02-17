package handlers

import (
	"net/http"
	"strconv"

	"inserv-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ServiceHandler struct {
	db *gorm.DB
}

func NewServiceHandler(db *gorm.DB) *ServiceHandler {
	return &ServiceHandler{db: db}
}

func (h *ServiceHandler) List(c *gin.Context) {
	userID := c.GetUint("user_id")
	serverID, _ := strconv.Atoi(c.Param("id"))

	// Verify server ownership
	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", serverID, userID).First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	var services []models.Service
	if err := h.db.Where("server_id = ?", serverID).Order("name ASC").Find(&services).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch services"})
		return
	}

	c.JSON(http.StatusOK, services)
}

func (h *ServiceHandler) Get(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("serviceId"))

	var service models.Service
	if err := h.db.First(&service, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Service not found"})
		return
	}

	c.JSON(http.StatusOK, service)
}

func (h *ServiceHandler) Create(c *gin.Context) {
	userID := c.GetUint("user_id")
	serverID, _ := strconv.Atoi(c.Param("id"))

	// Verify server ownership
	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", serverID, userID).First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	var req models.ServiceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	service := models.Service{
		ServerID:    uint(serverID),
		Name:        req.Name,
		Port:        req.Port,
		Protocol:    req.Protocol,
		Username:    req.Username,
		Password:    req.Password,
		Description: req.Description,
		URL:         req.URL,
		Status:      req.Status,
	}

	if service.Status == "" {
		service.Status = "running"
	}

	if err := h.db.Create(&service).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create service"})
		return
	}

	c.JSON(http.StatusCreated, service)
}

func (h *ServiceHandler) Update(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("serviceId"))

	var service models.Service
	if err := h.db.First(&service, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Service not found"})
		return
	}

	var req models.ServiceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	service.Name = req.Name
	service.Port = req.Port
	service.Protocol = req.Protocol
	service.Username = req.Username
	service.Password = req.Password
	service.Description = req.Description
	service.URL = req.URL
	if req.Status != "" {
		service.Status = req.Status
	}

	if err := h.db.Save(&service).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update service"})
		return
	}

	c.JSON(http.StatusOK, service)
}

func (h *ServiceHandler) Delete(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("serviceId"))

	result := h.db.Delete(&models.Service{}, id)
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Service not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Service deleted successfully"})
}
