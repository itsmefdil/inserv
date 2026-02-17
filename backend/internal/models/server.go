package models

import "time"

type Server struct {
	ID          uint                `json:"id" gorm:"primaryKey"`
	UserID      uint                `json:"user_id" gorm:"not null"`
	Name        string              `json:"name" gorm:"not null"`
	Hostname    string              `json:"hostname"`
	IPAddress   string              `json:"ip_address"`
	Port        int                 `json:"port" gorm:"default:22"`
	Description string              `json:"description"`
	Environment string              `json:"environment" gorm:"check:environment IN ('dev', 'staging', 'production')"`
	Status      string              `json:"status" gorm:"default:active"`
	Tags        string              `json:"tags"` // JSON array stored as string
	CreatedAt   time.Time           `json:"created_at"`
	UpdatedAt   time.Time           `json:"updated_at"`
	FolderID    *uint               `json:"folder_id"` // Nullable
	Credentials []ServerCredential  `json:"credentials,omitempty" gorm:"foreignKey:ServerID;constraint:OnDelete:CASCADE"`
	Services    []Service           `json:"services,omitempty" gorm:"foreignKey:ServerID;constraint:OnDelete:CASCADE"`
}

type ServerCredential struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	ServerID  uint      `json:"server_id" gorm:"not null"`
	Label     string    `json:"label" gorm:"not null"` // e.g. 'root', 'deploy', 'admin'
	Username  string    `json:"username" gorm:"not null"`
	Password  string    `json:"password,omitempty"` // encrypted
	SSHKey    string    `json:"ssh_key,omitempty"`
	IsDefault bool      `json:"is_default" gorm:"default:false"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type ServerRequest struct {
	Name        string `json:"name" binding:"required"`
	Hostname    string `json:"hostname"`
	IPAddress   string `json:"ip_address"`
	Port        int    `json:"port"`
	Description string `json:"description"`
	Environment string `json:"environment" binding:"required,oneof=dev staging production"`
	Tags        string `json:"tags"`
	FolderID    *uint  `json:"folder_id"`
}

type CredentialRequest struct {
	Label     string `json:"label" binding:"required"`
	Username  string `json:"username" binding:"required"`
	Password  string `json:"password"`
	SSHKey    string `json:"ssh_key"`
	IsDefault bool   `json:"is_default"`
}
