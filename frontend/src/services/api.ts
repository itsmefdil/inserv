import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle response errors
api.interceptors.response.use(
    (response) => {
        // Dispatch event that backend is online if it was previously offline
        window.dispatchEvent(new Event('backend-online'));
        return response;
    },
    (error) => {
        // Handle unauthorized (401)
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            // Only redirect if not already on login page to avoid loops
            if (!window.location.pathname.startsWith('/login')) {
                window.location.href = '/login';
            }
        }

        // Handle network errors (no response or status 0/503/504)
        if (!error.response || error.code === 'ERR_NETWORK' || error.response.status >= 500) {
            // Dispatch event for UI to show warning
            window.dispatchEvent(new Event('backend-offline'));
        }

        return Promise.reject(error);
    }
);

export default api;
