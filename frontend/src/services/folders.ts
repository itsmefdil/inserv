import axios from './api';
import type { Folder, FolderRequest } from '../types';

export const folderService = {
    list: async (environment?: string) => {
        const params = new URLSearchParams();
        if (environment) params.append('environment', environment);
        const response = await axios.get<Folder[]>(`/folders?${params}`);
        return response.data;
    },

    create: async (data: FolderRequest) => {
        const response = await axios.post<Folder>('/folders', data);
        return response.data;
    },

    update: async (id: number, data: FolderRequest) => {
        const response = await axios.put<Folder>(`/folders/${id}`, data);
        return response.data;
    },

    delete: async (id: number) => {
        await axios.delete(`/folders/${id}`);
    }
};
