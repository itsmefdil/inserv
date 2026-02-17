package database

import (
	"os"
	"path/filepath"
	"time"

	"inserv-backend/internal/models"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func New(dbPath string, environment string) (*gorm.DB, error) {
	// Create directory if not exists
	dir := filepath.Dir(dbPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, err
	}

	// Configure logger based on environment
	var logLevel logger.LogLevel
	if environment == "production" {
		// Only log errors in production
		logLevel = logger.Error
	} else {
		// Log all queries in development
		logLevel = logger.Info
	}

	db, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{
		Logger: logger.Default.LogMode(logLevel),
		NowFunc: func() time.Time {
			return time.Now().UTC()
		},
	})
	if err != nil {
		return nil, err
	}

	return db, nil
}

func Migrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&models.User{},
		&models.Server{},
		&models.ServerCredential{},
		&models.Service{},
		&models.Folder{},
	)
}
