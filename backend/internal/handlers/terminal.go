package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"time"

	"inserv-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"golang.org/x/crypto/ssh"
	"gorm.io/gorm"
)

type ResizeMessage struct {
	Type string `json:"type"`
	Cols int    `json:"cols"`
	Rows int    `json:"rows"`
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins in development
	},
}

type TerminalHandler struct {
	db *gorm.DB
}

func NewTerminalHandler(db *gorm.DB) *TerminalHandler {
	return &TerminalHandler{db: db}
}

func (h *TerminalHandler) SSHConnect(c *gin.Context) {
	// Get parameters
	serverID, _ := strconv.Atoi(c.Query("server_id"))
	credentialID, _ := strconv.Atoi(c.Query("credential_id"))

	// Get server
	var server models.Server
	if err := h.db.First(&server, serverID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Server not found"})
		return
	}

	// Get credential
	var credential models.ServerCredential
	if err := h.db.First(&credential, credentialID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Credential not found"})
		return
	}

	// Upgrade to WebSocket
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("WebSocket upgrade failed: %v", err)
		return
	}
	defer conn.Close()

	// SSH config
	sshConfig := &ssh.ClientConfig{
		User:            credential.Username,
		Auth:            []ssh.AuthMethod{},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(), // TODO: Add proper host key verification
		Timeout:         10 * time.Second,
	}

	// Add password auth if available
	if credential.Password != "" {
		sshConfig.Auth = append(sshConfig.Auth, ssh.Password(credential.Password))
	}

	// Add SSH key auth if available
	if credential.SSHKey != "" {
		signer, err := ssh.ParsePrivateKey([]byte(credential.SSHKey))
		if err != nil {
			conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mError parsing SSH key: "+err.Error()+"\x1b[0m\r\n"))
			return
		}
		sshConfig.Auth = append(sshConfig.Auth, ssh.PublicKeys(signer))
	}

	if len(sshConfig.Auth) == 0 {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mNo authentication method available\x1b[0m\r\n"))
		return
	}

	// Connect to SSH server
	addr := server.IPAddress
	if addr == "" {
		addr = server.Hostname
	}
	if addr == "" {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mServer has no IP address or hostname\x1b[0m\r\n"))
		return
	}

	sshAddr := addr + ":" + strconv.Itoa(server.Port)
	sshClient, err := ssh.Dial("tcp", sshAddr, sshConfig)
	if err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mSSH connection failed: "+err.Error()+"\x1b[0m\r\n"))
		return
	}
	defer sshClient.Close()

	// Create SSH session
	session, err := sshClient.NewSession()
	if err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mSSH session failed: "+err.Error()+"\x1b[0m\r\n"))
		return
	}
	defer session.Close()

	// Request PTY with better default size
	modes := ssh.TerminalModes{
		ssh.ECHO:          1,
		ssh.TTY_OP_ISPEED: 14400,
		ssh.TTY_OP_OSPEED: 14400,
	}

	// Start with default terminal size
	if err := session.RequestPty("xterm-256color", 24, 80, modes); err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mPTY request failed: "+err.Error()+"\x1b[0m\r\n"))
		return
	}

	// Get stdin/stdout pipes
	stdin, err := session.StdinPipe()
	if err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mStdin pipe failed\x1b[0m\r\n"))
		return
	}

	stdout, err := session.StdoutPipe()
	if err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mStdout pipe failed\x1b[0m\r\n"))
		return
	}

	stderr, err := session.StderrPipe()
	if err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mStderr pipe failed\x1b[0m\r\n"))
		return
	}

	// Start shell
	if err := session.Shell(); err != nil {
		conn.WriteMessage(websocket.TextMessage, []byte("\r\n\x1b[31mShell start failed: "+err.Error()+"\x1b[0m\r\n"))
		return
	}

	// Forward stdout to WebSocket
	go func() {
		buf := make([]byte, 1024)
		for {
			n, err := stdout.Read(buf)
			if err != nil {
				return
			}
			conn.WriteMessage(websocket.TextMessage, buf[:n])
		}
	}()

	// Forward stderr to WebSocket
	go func() {
		buf := make([]byte, 1024)
		for {
			n, err := stderr.Read(buf)
			if err != nil {
				return
			}
			conn.WriteMessage(websocket.TextMessage, buf[:n])
		}
	}()

	// Read from WebSocket and send to stdin
	for {
		_, msg, err := conn.ReadMessage()
		if err != nil {
			break
		}

		// Try to parse as JSON (resize message)
		var resizeMsg ResizeMessage
		if err := json.Unmarshal(msg, &resizeMsg); err == nil && resizeMsg.Type == "resize" {
			// Handle window resize
			if resizeMsg.Cols > 0 && resizeMsg.Rows > 0 {
				session.WindowChange(resizeMsg.Rows, resizeMsg.Cols)
			}
			continue
		}

		// Otherwise, treat as regular input
		stdin.Write(msg)
	}

	session.Wait()
}
