import { useState, useEffect } from 'react';
import { serverService } from '../../services/servers';
import { folderService } from '../../services/folders';
import type { ServerRequest, Environment, Folder } from '../../types';

const environments: Environment[] = ['dev', 'staging', 'production'];

interface ServerFormSidebarProps {
    isOpen: boolean;
    onClose: () => void;
    serverId?: number;
    onSuccess: () => void;
}

export default function ServerFormSidebar({ isOpen, onClose, serverId, onSuccess }: ServerFormSidebarProps) {
    const isEdit = !!serverId;

    const [form, setForm] = useState<ServerRequest>({
        name: '',
        hostname: '',
        ip_address: '',
        port: 22,
        description: '',
        environment: 'dev',
        tags: '',
        folder_id: null,
    });
    const [folders, setFolders] = useState<Folder[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            loadFolders();
            if (isEdit) {
                loadServer();
            } else {
                setForm({
                    name: '',
                    hostname: '',
                    ip_address: '',
                    port: 22,
                    description: '',
                    environment: 'dev',
                    tags: '',
                    folder_id: null,
                });
                setError('');
            }
        }
    }, [isOpen, serverId]);

    const loadFolders = async () => {
        try {
            const data = await folderService.list();
            setFolders(data);
        } catch (error) {
            console.error('Failed to load folders:', error);
        }
    };

    const loadServer = async () => {
        if (!serverId) return;
        try {
            const server = await serverService.get(serverId);
            setForm({
                name: server.name,
                hostname: server.hostname || '',
                ip_address: server.ip_address || '',
                port: server.port,
                description: server.description || '',
                environment: server.environment,
                tags: server.tags || '',
                folder_id: server.folder_id || null,
            });
        } catch (error) {
            console.error('Failed to load server:', error);
            setError('Failed to load server');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isEdit && serverId) {
                await serverService.update(serverId, form);
            } else {
                await serverService.create(form);
            }
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to save server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className={`
                h-full bg-slate-900 border-l border-slate-700 overflow-hidden
                transition-all duration-300 ease-in-out
                ${isOpen ? 'w-[480px] opacity-100' : 'w-0 opacity-0'}
            `}
        >
            <div className="w-[480px] h-full flex flex-col">
                {/* Header */}
                <div className="shrink-0 bg-slate-900 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-white">
                        {isEdit ? 'Edit Server' : 'Add New Server'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Form Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {error && (
                            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        {/* Server Name */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                Server Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="input w-full"
                                placeholder="Production API Server"
                            />
                        </div>

                        {/* Hostname & IP */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    Hostname
                                </label>
                                <input
                                    type="text"
                                    value={form.hostname}
                                    onChange={(e) => setForm({ ...form, hostname: e.target.value })}
                                    className="input w-full"
                                    placeholder="api.example.com"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    IP Address
                                </label>
                                <input
                                    type="text"
                                    value={form.ip_address}
                                    onChange={(e) => setForm({ ...form, ip_address: e.target.value })}
                                    className="input w-full"
                                    placeholder="192.168.1.100"
                                />
                            </div>
                        </div>

                        {/* Port */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                SSH Port
                            </label>
                            <input
                                type="number"
                                value={form.port}
                                onChange={(e) => setForm({ ...form, port: Number(e.target.value) })}
                                className="input w-full"
                                placeholder="22"
                            />
                        </div>

                        {/* Environment */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                Environment *
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {environments.map(env => (
                                    <button
                                        key={env}
                                        type="button"
                                        onClick={() => setForm({ ...form, environment: env })}
                                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${form.environment === env
                                                ? 'bg-gray-600 text-white'
                                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                            }`}
                                    >
                                        {env.charAt(0).toUpperCase() + env.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Folder */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                Folder
                            </label>
                            <select
                                value={form.folder_id || ''}
                                onChange={(e) => setForm({ ...form, folder_id: e.target.value ? Number(e.target.value) : null })}
                                className="input w-full"
                            >
                                <option value="">No Folder</option>
                                {folders.map(folder => (
                                    <option key={folder.id} value={folder.id}>
                                        {folder.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                Description
                            </label>
                            <textarea
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="input w-full"
                                rows={3}
                                placeholder="Server description..."
                            />
                        </div>

                        {/* Tags */}
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                Tags
                            </label>
                            <input
                                type="text"
                                value={form.tags}
                                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                                className="input w-full"
                                placeholder="production, api, critical"
                            />
                            <p className="text-xs text-slate-500 mt-1">Comma-separated tags</p>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-4 border-t border-slate-700">
                            <button
                                type="button"
                                onClick={onClose}
                                className="btn-secondary flex-1"
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn-primary flex-1"
                                disabled={loading}
                            >
                                {loading ? 'Saving...' : (isEdit ? 'Update' : 'Create')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
