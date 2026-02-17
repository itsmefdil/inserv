import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { serverService } from '../services/servers';
import { serviceService } from '../services/services';
import Terminal from '../components/common/Terminal';
import type { Server, Service, ServerCredential, ServiceRequest, CredentialRequest, Environment } from '../types';

const environmentBadgeClass: Record<Environment, string> = {
    dev: 'badge-dev',
    staging: 'badge-staging',
    production: 'badge-production',
};

export default function ServerDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [server, setServer] = useState<Server | null>(null);
    const [loading, setLoading] = useState(true);
    const [showServiceModal, setShowServiceModal] = useState(false);
    const [showCredentialModal, setShowCredentialModal] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [editingCredential, setEditingCredential] = useState<ServerCredential | null>(null);
    const [showTerminal, setShowTerminal] = useState(false);
    const [terminalCredentialId, setTerminalCredentialId] = useState<number | null>(null);

    useEffect(() => {
        if (id) loadServer();
    }, [id]);

    const loadServer = async () => {
        try {
            const data = await serverService.get(Number(id));
            setServer(data);
        } catch (error) {
            console.error('Failed to load server:', error);
            navigate('/servers');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteService = async (serviceId: number) => {
        if (!confirm('Delete this service?')) return;
        try {
            await serviceService.delete(serviceId);
            loadServer();
        } catch (error) {
            console.error('Failed to delete service:', error);
        }
    };

    const handleDeleteCredential = async (credentialId: number) => {
        if (!confirm('Delete this credential?')) return;
        try {
            await serverService.deleteCredential(credentialId);
            loadServer();
        } catch (error) {
            console.error('Failed to delete credential:', error);
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>;
    }

    if (!server) {
        return <div className="text-center text-slate-400">Server not found</div>;
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Link to="/servers" className="text-slate-400 hover:text-white">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </Link>
                        <h1 className="text-3xl font-bold text-white">{server.name}</h1>
                        <span className={environmentBadgeClass[server.environment]}>{server.environment}</span>
                    </div>
                    {server.description && <p className="text-slate-400">{server.description}</p>}
                </div>
                <Link to={`/servers/${id}/edit`} className="btn-secondary">Edit Server</Link>
            </div>

            {/* Server Info */}
            <div className="card">
                <h2 className="text-lg font-semibold text-white mb-4">Server Information</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                        <span className="text-slate-400 text-sm">Hostname</span>
                        <p className="text-white">{server.hostname || '-'}</p>
                    </div>
                    <div>
                        <span className="text-slate-400 text-sm">IP Address</span>
                        <p className="text-white">{server.ip_address || '-'}</p>
                    </div>
                    <div>
                        <span className="text-slate-400 text-sm">Port</span>
                        <p className="text-white">{server.port}</p>
                    </div>
                    <div>
                        <span className="text-slate-400 text-sm">Status</span>
                        <p className="flex items-center gap-2">
                            <span className="status-dot-active" />
                            <span className="text-white capitalize">{server.status}</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Credentials */}
            <div className="card">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-white">Credentials</h2>
                    <button onClick={() => { setEditingCredential(null); setShowCredentialModal(true); }} className="btn-ghost text-sm">
                        + Add Credential
                    </button>
                </div>
                {server.credentials && server.credentials.length > 0 ? (
                    <div className="space-y-3">
                        {server.credentials.map((cred) => (
                            <div key={cred.id} className="glass-light rounded-lg p-3 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <span className="badge bg-slate-600 text-slate-200">{cred.label}</span>
                                    <span className="text-white">{cred.username}</span>
                                    <span className="text-slate-500">••••••••</span>
                                    {cred.is_default && <span className="badge bg-gray-600/20 text-gray-400">Default</span>}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => { setTerminalCredentialId(cred.id); setShowTerminal(true); }}
                                        className="text-green-400 hover:text-green-300"
                                        title="SSH Connect"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                    </button>
                                    <button onClick={() => { setEditingCredential(cred); setShowCredentialModal(true); }} className="text-slate-400 hover:text-white">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                        </svg>
                                    </button>
                                    <button onClick={() => handleDeleteCredential(cred.id)} className="text-red-400 hover:text-red-300">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400 text-center py-4">No credentials added yet</p>
                )}
            </div>

            {/* Services */}
            <div className="card">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-white">Services</h2>
                    <button onClick={() => { setEditingService(null); setShowServiceModal(true); }} className="btn-ghost text-sm">
                        + Add Service
                    </button>
                </div>
                {server.services && server.services.length > 0 ? (
                    <div className="space-y-3">
                        {server.services.map((svc) => (
                            <div key={svc.id} className="glass-light rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <span className={svc.status === 'running' ? 'status-dot-active' : 'status-dot-inactive'} />
                                        <div>
                                            <span className="text-white font-medium">{svc.name}</span>
                                            {svc.port && <span className="text-slate-400 ml-2">:{svc.port}</span>}
                                        </div>
                                        {svc.protocol && <span className="badge bg-slate-600 text-slate-300">{svc.protocol}</span>}
                                        {svc.username && <span className="text-slate-400 text-sm">@{svc.username}</span>}
                                    </div>
                                    <div className="flex gap-2">
                                        {svc.url && (
                                            <a href={svc.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-300">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                </svg>
                                            </a>
                                        )}
                                        <button onClick={() => { setEditingService(svc); setShowServiceModal(true); }} className="text-slate-400 hover:text-white">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </button>
                                        <button onClick={() => handleDeleteService(svc.id)} className="text-red-400 hover:text-red-300">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                {svc.description && <p className="text-slate-400 text-sm mt-2">{svc.description}</p>}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400 text-center py-4">No services added yet</p>
                )}
            </div>

            {/* Service Modal */}
            {showServiceModal && (
                <ServiceModal
                    serverId={server.id}
                    service={editingService}
                    onClose={() => { setShowServiceModal(false); setEditingService(null); }}
                    onSave={loadServer}
                />
            )}

            {/* Credential Modal */}
            {showCredentialModal && (
                <CredentialModal
                    serverId={server.id}
                    credential={editingCredential}
                    onClose={() => { setShowCredentialModal(false); setEditingCredential(null); }}
                    onSave={loadServer}
                />
            )}

            {/* SSH Terminal */}
            {showTerminal && terminalCredentialId && (
                <Terminal
                    serverId={server.id}
                    credentialId={terminalCredentialId}
                    onClose={() => { setShowTerminal(false); setTerminalCredentialId(null); }}
                />
            )}
        </div>
    );
}

// Service Modal Component
function ServiceModal({ serverId, service, onClose, onSave }: {
    serverId: number;
    service: Service | null;
    onClose: () => void;
    onSave: () => void;
}) {
    const [form, setForm] = useState<ServiceRequest>({
        name: service?.name || '',
        port: service?.port,
        protocol: service?.protocol || '',
        username: service?.username || '',
        password: service?.password || '',
        description: service?.description || '',
        url: service?.url || '',
        status: service?.status || 'running',
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (service) {
                await serviceService.update(service.id, form);
            } else {
                await serviceService.create(serverId, form);
            }
            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save service:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="card w-full max-w-md">
                <h2 className="text-xl font-semibold text-white mb-4">{service ? 'Edit' : 'Add'} Service</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" placeholder="Service name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required />
                    <div className="grid grid-cols-2 gap-4">
                        <input type="number" placeholder="Port" value={form.port || ''} onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || undefined })} className="input" />
                        <input type="text" placeholder="Protocol" value={form.protocol} onChange={(e) => setForm({ ...form, protocol: e.target.value })} className="input" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <input type="text" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="input" />
                        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" />
                    </div>
                    <input type="url" placeholder="URL" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="input" />
                    <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={2} />
                    <div className="flex gap-4 justify-end">
                        <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
                        <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : 'Save'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// Credential Modal Component
function CredentialModal({ serverId, credential, onClose, onSave }: {
    serverId: number;
    credential: ServerCredential | null;
    onClose: () => void;
    onSave: () => void;
}) {
    const [form, setForm] = useState<CredentialRequest>({
        label: credential?.label || '',
        username: credential?.username || '',
        password: credential?.password || '',
        ssh_key: credential?.ssh_key || '',
        is_default: credential?.is_default || false,
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (credential) {
                await serverService.updateCredential(credential.id, form);
            } else {
                await serverService.createCredential(serverId, form);
            }
            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save credential:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="card w-full max-w-md">
                <h2 className="text-xl font-semibold text-white mb-4">{credential ? 'Edit' : 'Add'} Credential</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" placeholder="Label (e.g. root, deploy)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="input" required />
                    <input type="text" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="input" required />
                    <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" />
                    <textarea placeholder="SSH Key (optional)" value={form.ssh_key} onChange={(e) => setForm({ ...form, ssh_key: e.target.value })} className="input font-mono text-xs" rows={3} />
                    <label className="flex items-center gap-2 text-slate-300">
                        <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="rounded" />
                        Set as default credential
                    </label>
                    <div className="flex gap-4 justify-end">
                        <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
                        <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : 'Save'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
