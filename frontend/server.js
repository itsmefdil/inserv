const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = 5130;
const VITE_BACKEND_URL = 'http://localhost:8088';

// Proxy API requests
app.use(createProxyMiddleware({
    target: VITE_BACKEND_URL,
    changeOrigin: true,
    ws: true,
    pathFilter: '/api',
}));

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Handle client-side routing, return all requests to index.html
app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Frontend server is running on port http://localhost:${PORT}`);
    console.log(`Proxying API requests to ${VITE_BACKEND_URL}`);
});
