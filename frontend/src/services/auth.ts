import api from './api';
import type { LoginRequest, RegisterRequest, LoginResponse, User } from '../types';

export const authService = {
    async login(data: LoginRequest): Promise<LoginResponse> {
        const response = await api.post<LoginResponse>('/auth/login', data);
        localStorage.setItem('token', response.data.token);
        return response.data;
    },

    async register(data: RegisterRequest): Promise<LoginResponse> {
        const response = await api.post<LoginResponse>('/auth/register', data);
        localStorage.setItem('token', response.data.token);
        return response.data;
    },

    async me(): Promise<User> {
        const response = await api.get<User>('/auth/me');
        return response.data;
    },

    logout() {
        localStorage.removeItem('token');
        window.location.href = '/login';
    },

    isAuthenticated(): boolean {
        return !!localStorage.getItem('token');
    },
};
