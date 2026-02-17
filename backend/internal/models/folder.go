package models

import "time"

type Folder struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	UserID      uint      `json:"user_id" gorm:"not null"`
	Name        string    `json:"name" gorm:"not null"`
	Environment string    `json:"environment" gorm:"default:'dev'"`
	Color       string    `json:"color"` // hex code, optional
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	Servers     []Server  `json:"servers,omitempty" gorm:"foreignKey:FolderID;constraint:OnDelete:SET NULL"`
	ServerCount int       `json:"server_count" gorm:"-"`
}

type FolderRequest struct {
	Name        string `json:"name" binding:"required"`
	Environment string `json:"environment"`
	Color       string `json:"color"`
}
