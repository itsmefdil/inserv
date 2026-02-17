import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { serverService } from '../services/servers';
import { folderService } from '../services/folders';
import type { ServerRequest, Environment, Folder } from '../types';

const environments: Environment[] = ['dev', 'staging', 'production'];

export default function ServerForm() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const isEdit = !!id;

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
        loadFolders();
        if (isEdit) loadServer();
    }, [id]);

    const loadFolders = async () => {
        try {
            const data = await folderService.list();
            setFolders(data);
        } catch (error) {
            console.error('Failed to load folders:', error);
        }
    };

    const loadServer = async () => {
        try {
            const server = await serverService.get(Number(id));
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
            navigate('/servers');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isEdit) {
                await serverService.update(Number(id), form);
            } else {
                await serverService.create(form);
            }
            navigate('/servers');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to save server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <Link to="/servers" className="text-slate-400 hover:text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </Link>
                <h1 className="text-3xl font-bold text-white">
                    {isEdit ? 'Edit Server' : 'Add New Server'}
                </h1>
            </div>

            <div className="card">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Server Name *</label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="input"
                            placeholder="My Server"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Hostname</label>
                            <input
                                type="text"
                                value={form.hostname}
                                onChange={(e) => setForm({ ...form, hostname: e.target.value })}
                                className="input"
                                placeholder="server.example.com"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">IP Address</label>
                            <input
                                type="text"
                                value={form.ip_address}
                                onChange={(e) => setForm({ ...form, ip_address: e.target.value })}
                                className="input"
                                placeholder="192.168.1.1"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">SSH Port</label>
                            <input
                                type="number"
                                value={form.port}
                                onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 22 })}
                                className="input"
                                placeholder="22"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Environment *</label>
                            <select
                                value={form.environment}
                                onChange={(e) => setForm({ ...form, environment: e.target.value as Environment })}
                                className="input"
                            >
                                {environments.map((env) => (
                                    <option key={env} value={env} className="bg-slate-800">
                                        {env.charAt(0).toUpperCase() + env.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Folder</label>
                            <select
                                value={form.folder_id || ''}
                                onChange={(e) => setForm({ ...form, folder_id: e.target.value ? Number(e.target.value) : null })}
                                className="input"
                            >
                                <option value="">No Folder</option>
                                {folders.map((folder) => (
                                    <option key={folder.id} value={folder.id} className="bg-slate-800">
                                        {folder.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Tags</label>
                            <input
                                type="text"
                                value={form.tags}
                                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                                className="input"
                                placeholder="web, database, cache"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Description</label>
                        <textarea
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className="input"
                            rows={3}
                            placeholder="Optional description..."
                        />
                    </div>

                    <div className="flex gap-4 pt-4">
                        <button
                            type="button"
                            onClick={() => navigate('/servers')}
                            className="btn-secondary flex-1"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Saving...' : isEdit ? 'Update Server' : 'Create Server'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
