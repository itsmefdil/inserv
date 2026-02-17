package config

import "os"

type Config struct {
	Environment  string
	DatabasePath string
	JWTSecret    string
	AllowOrigins string
}

func New() *Config {
	return &Config{
		Environment:  getEnv("ENVIRONMENT", "development"),
		DatabasePath: getEnv("DATABASE_PATH", "./data/inserv.db"),
		JWTSecret:    getEnv("JWT_SECRET", "your-secret-key-change-in-production"),
		AllowOrigins: getEnv("ALLOW_ORIGINS", "http://localhost:5173"),
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
