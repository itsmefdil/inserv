import api from './api';
import type { Service, ServiceRequest } from '../types';

export const serviceService = {
    async list(serverId: number): Promise<Service[]> {
        const response = await api.get<Service[]>(`/servers/${serverId}/services`);
        return response.data;
    },

    async get(serviceId: number): Promise<Service> {
        const response = await api.get<Service>(`/services/${serviceId}`);
        return response.data;
    },

    async create(serverId: number, data: ServiceRequest): Promise<Service> {
        const response = await api.post<Service>(`/servers/${serverId}/services`, data);
        return response.data;
    },

    async update(serviceId: number, data: ServiceRequest): Promise<Service> {
        const response = await api.put<Service>(`/services/${serviceId}`, data);
        return response.data;
    },

    async delete(serviceId: number): Promise<void> {
        await api.delete(`/services/${serviceId}`);
    },
};
