import api from './api';
import type { Server, ServerRequest, CredentialRequest, ServerCredential, DashboardStats } from '../types';

export const serverService = {
    async list(environment?: string, search?: string, folderId?: number | null): Promise<Server[]> {
        const params = new URLSearchParams();
        if (environment) params.append('environment', environment);
        if (search) params.append('search', search);
        if (folderId !== undefined) params.append('folder_id', folderId === null ? 'null' : folderId.toString());
        const response = await api.get<Server[]>(`/servers?${params}`);
        return response.data;
    },

    async get(id: number): Promise<Server> {
        const response = await api.get<Server>(`/servers/${id}`);
        return response.data;
    },

    async create(data: ServerRequest): Promise<Server> {
        const response = await api.post<Server>('/servers', data);
        return response.data;
    },

    async update(id: number, data: ServerRequest): Promise<Server> {
        const response = await api.put<Server>(`/servers/${id}`, data);
        return response.data;
    },

    async delete(id: number): Promise<void> {
        await api.delete(`/servers/${id}`);
    },

    // Credentials
    async listCredentials(serverId: number): Promise<ServerCredential[]> {
        const response = await api.get<ServerCredential[]>(`/servers/${serverId}/credentials`);
        return response.data;
    },

    async createCredential(serverId: number, data: CredentialRequest): Promise<ServerCredential> {
        const response = await api.post<ServerCredential>(`/servers/${serverId}/credentials`, data);
        return response.data;
    },

    async updateCredential(credentialId: number, data: CredentialRequest): Promise<ServerCredential> {
        const response = await api.put<ServerCredential>(`/credentials/${credentialId}`, data);
        return response.data;
    },

    async deleteCredential(credentialId: number): Promise<void> {
        await api.delete(`/credentials/${credentialId}`);
    },

    // Dashboard
    async getStats(): Promise<DashboardStats> {
        const response = await api.get<DashboardStats>('/dashboard/stats');
        return response.data;
    },
};
