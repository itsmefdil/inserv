package handlers

import (
	"net/http"
	"strconv"

	"inserv-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ServerHandler struct {
	db *gorm.DB
}

func NewServerHandler(db *gorm.DB) *ServerHandler {
	return &ServerHandler{db: db}
}

func (h *ServerHandler) List(c *gin.Context) {
	userID := c.GetUint("user_id")
	environment := c.Query("environment")
	search := c.Query("search")
	folderID := c.Query("folder_id")

	query := h.db.Where("user_id = ?", userID).Preload("Credentials").Preload("Services")

	if environment != "" {
		query = query.Where("environment = ?", environment)
	}

	if folderID != "" {
		if folderID == "null" {
			query = query.Where("folder_id IS NULL")
		} else {
			query = query.Where("folder_id = ?", folderID)
		}
	}

	if search != "" {
		query = query.Where("name LIKE ? OR hostname LIKE ? OR ip_address LIKE ?",
			"%"+search+"%", "%"+search+"%", "%"+search+"%")
	}

	var servers []models.Server
	if err := query.Order("created_at DESC").Find(&servers).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch servers"})
		return
	}

	c.JSON(http.StatusOK, servers)
}

func (h *ServerHandler) Get(c *gin.Context) {
	userID := c.GetUint("user_id")
	id, _ := strconv.Atoi(c.Param("id"))

	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", id, userID).
		Preload("Credentials").Preload("Services").
		First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	c.JSON(http.StatusOK, server)
}

func (h *ServerHandler) Create(c *gin.Context) {
	userID := c.GetUint("user_id")

	var req models.ServerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	server := models.Server{
		UserID:      userID,
		Name:        req.Name,
		Hostname:    req.Hostname,
		IPAddress:   req.IPAddress,
		Port:        req.Port,
		Description: req.Description,
		Environment: req.Environment,
		Tags:        req.Tags,
		FolderID:    req.FolderID,
	}

	if server.Port == 0 {
		server.Port = 22
	}

	if err := h.db.Create(&server).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create server"})
		return
	}

	c.JSON(http.StatusCreated, server)
}

func (h *ServerHandler) Update(c *gin.Context) {
	userID := c.GetUint("user_id")
	id, _ := strconv.Atoi(c.Param("id"))

	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", id, userID).First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	var req models.ServerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	server.Name = req.Name
	server.Hostname = req.Hostname
	server.IPAddress = req.IPAddress
	server.Port = req.Port
	server.Description = req.Description
	server.Environment = req.Environment
	server.Tags = req.Tags
	server.FolderID = req.FolderID

	if err := h.db.Save(&server).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update server"})
		return
	}

	c.JSON(http.StatusOK, server)
}

func (h *ServerHandler) Delete(c *gin.Context) {
	userID := c.GetUint("user_id")
	id, _ := strconv.Atoi(c.Param("id"))

	result := h.db.Where("id = ? AND user_id = ?", id, userID).Delete(&models.Server{})
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Server deleted successfully"})
}

// Credentials handlers
func (h *ServerHandler) ListCredentials(c *gin.Context) {
	userID := c.GetUint("user_id")
	serverID, _ := strconv.Atoi(c.Param("id"))

	// Verify server ownership
	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", serverID, userID).First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	var credentials []models.ServerCredential
	if err := h.db.Where("server_id = ?", serverID).Find(&credentials).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch credentials"})
		return
	}

	c.JSON(http.StatusOK, credentials)
}

func (h *ServerHandler) CreateCredential(c *gin.Context) {
	userID := c.GetUint("user_id")
	serverID, _ := strconv.Atoi(c.Param("id"))

	// Verify server ownership
	var server models.Server
	if err := h.db.Where("id = ? AND user_id = ?", serverID, userID).First(&server).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	var req models.CredentialRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	credential := models.ServerCredential{
		ServerID:  uint(serverID),
		Label:     req.Label,
		Username:  req.Username,
		Password:  req.Password,
		SSHKey:    req.SSHKey,
		IsDefault: req.IsDefault,
	}

	if err := h.db.Create(&credential).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create credential"})
		return
	}

	c.JSON(http.StatusCreated, credential)
}

func (h *ServerHandler) UpdateCredential(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("credentialId"))

	var credential models.ServerCredential
	if err := h.db.First(&credential, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Credential not found"})
		return
	}

	var req models.CredentialRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	credential.Label = req.Label
	credential.Username = req.Username
	credential.Password = req.Password
	credential.SSHKey = req.SSHKey
	credential.IsDefault = req.IsDefault

	if err := h.db.Save(&credential).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update credential"})
		return
	}

	c.JSON(http.StatusOK, credential)
}

func (h *ServerHandler) DeleteCredential(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("credentialId"))

	result := h.db.Delete(&models.ServerCredential{}, id)
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Credential not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Credential deleted successfully"})
}
