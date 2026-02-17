export interface User {
    id: number;
    email: string;
    name: string;
    created_at: string;
    updated_at: string;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    email: string;
    password: string;
    name: string;
}

export interface LoginResponse {
    token: string;
    user: User;
}

export interface ServerCredential {
    id: number;
    server_id: number;
    label: string;
    username: string;
    password?: string;
    ssh_key?: string;
    is_default: boolean;
    created_at: string;
    updated_at: string;
}

export interface Service {
    id: number;
    server_id: number;
    name: string;
    port?: number;
    protocol?: string;
    username?: string;
    password?: string;
    description?: string;
    url?: string;
    status: 'running' | 'stopped' | 'unknown';
    created_at: string;
    updated_at: string;
}

export type Environment = 'dev' | 'staging' | 'production';

export interface Folder {
    id: number;
    user_id: number;
    name: string;
    environment?: Environment; // Make optional for backward compat if needed, but ideally required
    color?: string;
    server_count?: number;
    created_at: string;
    updated_at: string;
}

export interface FolderRequest {
    name: string;
    environment?: Environment;
    color?: string;
}

export interface Server {
    id: number;
    user_id: number;
    name: string;
    hostname?: string;
    ip_address?: string;
    port: number;
    description?: string;
    environment: Environment;
    status: 'active' | 'inactive';
    tags?: string;
    folder_id?: number | null;
    folder?: Folder;
    credentials?: ServerCredential[];
    services?: Service[];
    created_at: string;
    updated_at: string;
}

export interface DashboardStats {
    total_servers: number;
    total_services: number;
    by_environment: Record<Environment, number>;
    recent_servers: Server[];
}

export interface ServerRequest {
    name: string;
    hostname?: string;
    ip_address?: string;
    port?: number;
    description?: string;
    environment: Environment;
    tags?: string;
    folder_id?: number | null;
}

export interface CredentialRequest {
    label: string;
    username: string;
    password?: string;
    ssh_key?: string;
    is_default?: boolean;
}

export interface ServiceRequest {
    name: string;
    port?: number;
    protocol?: string;
    username?: string;
    password?: string;
    description?: string;
    url?: string;
    status?: string;
}
