# Build stage
FROM golang:1.25-alpine AS builder

WORKDIR /app

# Install dependencies
RUN apk add --no-cache gcc musl-dev

# Copy go mod files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=1 GOOS=linux go build -o /inserv-backend ./cmd/server

# Run stage
FROM alpine:latest

WORKDIR /app

# Install SQLite dependencies
RUN apk add --no-cache ca-certificates sqlite-libs

# Copy binary from builder
COPY --from=builder /inserv-backend .

# Create data directory
RUN mkdir -p /data

EXPOSE 8080

CMD ["./inserv-backend"]
