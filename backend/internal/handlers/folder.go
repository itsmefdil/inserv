package handlers

import (
	"net/http"

	"inserv-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type FolderHandler struct {
	DB *gorm.DB
}

func NewFolderHandler(db *gorm.DB) *FolderHandler {
	return &FolderHandler{DB: db}
}

func (h *FolderHandler) Create(c *gin.Context) {
	userId, _ := c.Get("user_id")

	var req models.FolderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	folder := models.Folder{
		UserID:      userId.(uint),
		Name:        req.Name,
		Environment: req.Environment,
		Color:       req.Color,
	}

	if err := h.DB.Create(&folder).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create folder"})
		return
	}

	c.JSON(http.StatusCreated, folder)
}

func (h *FolderHandler) List(c *gin.Context) {
	userId, _ := c.Get("user_id")
	environment := c.Query("environment")
	var folders []models.Folder

	query := h.DB.Where("user_id = ?", userId)
	if environment != "" {
		query = query.Where("environment = ?", environment)
	}

	if err := query.Find(&folders).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch folders"})
		return
	}

	// Count servers for each folder
	for i := range folders {
		var count int64
		h.DB.Model(&models.Server{}).Where("folder_id = ? AND user_id = ?", folders[i].ID, userId).Count(&count)
		folders[i].ServerCount = int(count)
	}

	c.JSON(http.StatusOK, folders)
}

func (h *FolderHandler) Update(c *gin.Context) {
	userId, _ := c.Get("user_id")
	id := c.Param("id")

	var folder models.Folder
	if err := h.DB.Where("id = ? AND user_id = ?", id, userId).First(&folder).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Folder not found"})
		return
	}

	var req models.FolderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	folder.Name = req.Name
	folder.Environment = req.Environment
	folder.Color = req.Color

	if err := h.DB.Save(&folder).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update folder"})
		return
	}

	c.JSON(http.StatusOK, folder)
}

func (h *FolderHandler) Delete(c *gin.Context) {
	userId, _ := c.Get("user_id")
	id := c.Param("id")

	if err := h.DB.Where("id = ? AND user_id = ?", id, userId).Delete(&models.Folder{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete folder"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Folder deleted successfully"})
}
