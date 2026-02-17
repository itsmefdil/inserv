package models

import "time"

type Service struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	ServerID    uint      `json:"server_id" gorm:"not null"`
	Name        string    `json:"name" gorm:"not null"`
	Port        int       `json:"port"`
	Protocol    string    `json:"protocol"`
	Username    string    `json:"username"`
	Password    string    `json:"password,omitempty"` // encrypted
	Description string    `json:"description"`
	URL         string    `json:"url"`
	Status      string    `json:"status" gorm:"default:running"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type ServiceRequest struct {
	Name        string `json:"name" binding:"required"`
	Port        int    `json:"port"`
	Protocol    string `json:"protocol"`
	Username    string `json:"username"`
	Password    string `json:"password"`
	Description string `json:"description"`
	URL         string `json:"url"`
	Status      string `json:"status"`
}
