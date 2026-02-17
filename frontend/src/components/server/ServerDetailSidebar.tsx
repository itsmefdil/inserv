import { useState, useEffect } from 'react';
import { serverService } from '../../services/servers';
import { serviceService } from '../../services/services';
import { copySSHCommand } from '../../utils/clipboard';
import type { Server, CredentialRequest, ServiceRequest, ServerCredential, Service } from '../../types';

interface ServerDetailSidebarProps {
    isOpen: boolean;
    onClose: () => void;
    serverId?: number;
    onEdit: (serverId: number) => void;
    onConnect?: (serverId: number, credentialId: number) => void;
}

type ViewState = 'details' | 'add_credential' | 'edit_credential' | 'add_service' | 'edit_service';
type Tab = 'connection' | 'credentials' | 'services';

export default function ServerDetailSidebar({ isOpen, onClose, serverId, onEdit, onConnect }: ServerDetailSidebarProps) {
    const [server, setServer] = useState<Server | null>(null);
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState<ViewState>('details');
    const [activeTab, setActiveTab] = useState<Tab>('connection');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [copiedPasswordId, setCopiedPasswordId] = useState<number | null>(null);
    const [copiedUsernameId, setCopiedUsernameId] = useState<number | null>(null);

    // Form States
    const [credForm, setCredForm] = useState<CredentialRequest>({ label: '', username: '', password: '', ssh_key: '' });
    const [serviceForm, setServiceForm] = useState<ServiceRequest>({ name: '', port: undefined, protocol: 'tcp', status: 'running' });

    useEffect(() => {
        if (serverId) {
            loadServer();
            setView('details');
        } else {
            setServer(null);
        }
    }, [serverId]);

    const loadServer = async () => {
        if (!serverId) return;
        setLoading(true);
        try {
            const data = await serverService.get(serverId);
            setServer(data);
        } catch (error) {
            console.error('Failed to load server:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEditCredential = (cred: ServerCredential) => {
        setEditId(cred.id);
        setCredForm({
            label: cred.label,
            username: cred.username,
            password: '', 
            ssh_key: cred.ssh_key || ''
        });
        setView('edit_credential');
    };

    const handleSubmitCredential = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!serverId) return;
        setIsSubmitting(true);
        try {
            if (view === 'edit_credential' && editId) {
                await serverService.updateCredential(editId, credForm);
            } else {
                await serverService.createCredential(serverId, credForm);
            }
            await loadServer();
            setView('details');
            setCredForm({ label: '', username: '', password: '', ssh_key: '' });
            setEditId(null);
        } catch (error) {
            console.error('Failed to save credential:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteCredential = async (id: number) => {
        if (!confirm('Are you sure you want to delete this credential?')) return;
        try {
            await serverService.deleteCredential(id);
            await loadServer();
            setView('details');
            setCredForm({ label: '', username: '', password: '', ssh_key: '' });
            setEditId(null);
        } catch (error) {
            console.error('Failed to delete credential:', error);
        }
    };

    const handleEditService = (svc: Service) => {
        setEditId(svc.id);
        setServiceForm({
            name: svc.name,
            port: svc.port,
            protocol: svc.protocol || 'tcp',
            status: svc.status,
            description: svc.description,
            url: svc.url
        });
        setView('edit_service');
    };

    const handleSubmitService = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!serverId) return;
        setIsSubmitting(true);
        try {
             if (view === 'edit_service' && editId) {
                await serviceService.update(editId, serviceForm);
             } else {
                await serviceService.create(serverId, serviceForm);
             }
            await loadServer();
            setView('details');
            setServiceForm({ name: '', port: undefined, protocol: 'tcp', status: 'running' });
            setEditId(null);
        } catch (error) {
            console.error('Failed to save service:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteService = async (id: number) => {
        if (!confirm('Are you sure you want to delete this service?')) return;
        try {
            await serviceService.delete(id);
            await loadServer();
            setView('details');
            setServiceForm({ name: '', port: undefined, protocol: 'tcp', status: 'running' });
            setEditId(null);
        } catch (error) {
            console.error('Failed to delete service:', error);
        }
    };

    const handleCopySSH = async (cred: ServerCredential) => {
        if (!server) return;
        
        const host = server.hostname || server.ip_address;
        if (!host) {
            alert('No hostname or IP address configured for this server');
            return;
        }

        try {
            await copySSHCommand(cred.username, host, server.port);
            setCopiedId(cred.id);
            setTimeout(() => setCopiedId(null), 2000);
        } catch (error) {
            console.error('Failed to copy SSH command:', error);
            alert('Failed to copy SSH command');
        }
    };

    const handleCopyPassword = async (cred: ServerCredential) => {
        if (!cred.password) {
            alert('No password available for this credential');
            return;
        }

        try {
            const { copyToClipboard } = await import('../../utils/clipboard');
            await copyToClipboard(cred.password);
            setCopiedPasswordId(cred.id);
            setTimeout(() => setCopiedPasswordId(null), 2000);
        } catch (error) {
            console.error('Failed to copy password:', error);
            alert('Failed to copy password');
        }
    };

    const handleCopyUsername = async (cred: ServerCredential) => {
        try {
            const { copyToClipboard } = await import('../../utils/clipboard');
            await copyToClipboard(cred.username);
            setCopiedUsernameId(cred.id);
            setTimeout(() => setCopiedUsernameId(null), 2000);
        } catch (error) {
            console.error('Failed to copy username:', error);
            alert('Failed to copy username');
        }
    };

    const envColors = {
        dev: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
        staging: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        production: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    };

    const renderHeader = () => (
        <div className="shrink-0 bg-slate-900 border-b border-slate-700">
            <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    {view !== 'details' && (
                        <button
                            onClick={() => {
                                setView('details');
                                setEditId(null);
                                setCredForm({ label: '', username: '', password: '', ssh_key: '' });
                                setServiceForm({ name: '', port: undefined, protocol: 'tcp', status: 'running' });
                            }}
                            className="text-slate-400 hover:text-white transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                    )}
                    <h2 className="text-xl font-bold text-white">
                        {view === 'details' ? 'Server Details' :
                         view === 'add_credential' ? 'Add Credential' :
                         view === 'edit_credential' ? 'Edit Credential' :
                         view === 'add_service' ? 'Add Service' : 
                         view === 'edit_service' ? 'Edit Service' : ''}
                    </h2>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            
            {view === 'details' && server && (
                <div className="flex px-6 space-x-6">
                    {(['connection', 'credentials', 'services'] as Tab[]).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`
                                pb-3 text-sm font-medium border-b-2 transition-colors capitalize
                                ${activeTab === tab 
                                    ? 'border-gray-500 text-gray-400' 
                                    : 'border-transparent text-slate-400 hover:text-slate-200'}
                            `}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );

    const renderCredentialForm = () => (
        <form onSubmit={handleSubmitCredential} className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto pr-2">
                <div className="grid grid-cols-12 gap-6">
                    {/* Basic Info Column */}
                    <div className="col-span-12 md:col-span-4 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">
                                Credentials Label <span className="text-red-400">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={credForm.label}
                                onChange={(e) => setCredForm({ ...credForm, label: e.target.value })}
                                className="input-primary w-full"
                                placeholder="e.g. Root User, Deploy Key"
                            />
                        </div>
                        
                        <div>
                             <label className="block text-sm font-medium text-slate-400 mb-1">
                                Username <span className="text-red-400">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={credForm.username}
                                onChange={(e) => setCredForm({ ...credForm, username: e.target.value })}
                                className="input-primary w-full"
                                placeholder="e.g. root, ubuntu"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Password</label>
                            <input
                                type="password"
                                value={credForm.password}
                                onChange={(e) => setCredForm({ ...credForm, password: e.target.value })}
                                className="input-primary w-full"
                                placeholder={view === 'edit_credential' ? "Leave blank to keep existing" : "Optional if using SSH key"}
                            />
                        </div>
                    </div>

                    {/* Key Column */}
                    <div className="col-span-12 md:col-span-8 flex flex-col h-full min-h-[200px]">
                        <label className="block text-sm font-medium text-slate-400 mb-1">SSH Private Key</label>
                        <textarea
                            value={credForm.ssh_key}
                            onChange={(e) => setCredForm({ ...credForm, ssh_key: e.target.value })}
                            className="input-primary w-full flex-1 font-mono text-xs resize-none p-3"
                            placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                        />
                    </div>
                </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-700/50 mt-4">
                 {view === 'edit_credential' && editId && (
                    <button
                        type="button"
                        onClick={() => handleDeleteCredential(editId)}
                        className="btn-danger text-sm flex items-center gap-2 mr-auto"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Delete Credential
                    </button>
                )}
                
                <button
                    type="button"
                    onClick={() => {
                        setView('details');
                        setEditId(null);
                        setCredForm({ label: '', username: '', password: '', ssh_key: '' });
                    }}
                    className="btn-secondary px-6"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary px-6"
                >
                    {isSubmitting ? 'Saving...' : (view === 'edit_credential' ? 'Update Credential' : 'Add Credential')}
                </button>
            </div>
        </form>
    );

    const renderServiceForm = () => (
        <form onSubmit={handleSubmitService} className="h-full flex flex-col">
             <div className="flex-1 overflow-y-auto pr-2">
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                     <div className="col-span-1 md:col-span-1 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Service Name <span className="text-red-400">*</span></label>
                            <input
                                type="text"
                                required
                                value={serviceForm.name}
                                onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                                className="input-primary w-full"
                                placeholder="e.g. Nginx"
                            />
                        </div>
                    
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Port</label>
                            <input
                                type="number"
                                value={serviceForm.port || ''}
                                onChange={(e) => setServiceForm({ ...serviceForm, port: parseInt(e.target.value) || undefined })}
                                className="input-primary w-full"
                                placeholder="8080"
                            />
                        </div>
                     </div>

                     <div className="col-span-1 md:col-span-1 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Protocol</label>
                            <select
                                value={serviceForm.protocol}
                                onChange={(e) => setServiceForm({ ...serviceForm, protocol: e.target.value })}
                                className="input-primary w-full appearance-none"
                            >
                                <option value="tcp">TCP</option>
                                <option value="udp">UDP</option>
                                <option value="http">HTTP</option>
                                <option value="https">HTTPS</option>
                            </select>
                        </div>
                        
                         <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Status</label>
                            <select
                                value={serviceForm.status}
                                onChange={(e) => setServiceForm({ ...serviceForm, status: e.target.value as any })}
                                className="input-primary w-full appearance-none"
                            >
                                <option value="running">Running</option>
                                <option value="stopped">Stopped</option>
                                <option value="unknown">Unknown</option>
                            </select>
                        </div>
                     </div>

                     <div className="col-span-1 md:col-span-2 space-y-4 flex flex-col h-full">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">URL (Optional)</label>
                            <input
                                type="text"
                                value={serviceForm.url || ''}
                                onChange={(e) => setServiceForm({ ...serviceForm, url: e.target.value })}
                                className="input-primary w-full"
                                placeholder="http://localhost:8080"
                            />
                        </div>

                        <div className="flex-1 flex flex-col min-h-[100px]">
                            <label className="block text-sm font-medium text-slate-400 mb-1">Description</label>
                            <textarea
                                value={serviceForm.description || ''}
                                onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                                className="input-primary w-full flex-1 resize-none p-3"
                                placeholder="Service description..."
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-700/50 mt-4">
                 {view === 'edit_service' && editId && (
                    <button
                        type="button"
                        onClick={() => handleDeleteService(editId)}
                        className="btn-danger text-sm flex items-center gap-2 mr-auto"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Delete Service
                    </button>
                )}
                
                <button
                    type="button"
                    onClick={() => {
                        setView('details');
                        setEditId(null);
                        setServiceForm({ name: '', port: undefined, protocol: 'tcp', status: 'running' });
                    }}
                    className="btn-secondary px-6"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary px-6"
                >
                    {isSubmitting ? 'Saving...' : (view === 'edit_service' ? 'Update Service' : 'Add Service')}
                </button>
            </div>
        </form>
    );

    return (
        <div // Converted to bottom bar
            className={`
                fixed bottom-0 left-0 right-0 z-50
                bg-slate-900 border-t border-slate-700 overflow-hidden shadow-2xl
                transform transition-transform duration-300 ease-in-out
                h-[45vh] w-full
                ${isOpen ? 'translate-y-0' : 'translate-y-full'}
            `}
        >
            <div className="w-full h-full flex flex-col">
                {renderHeader()}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 container mx-auto max-w-7xl">
                    {loading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-500"></div>
                        </div>
                    ) : (view === 'add_credential' || view === 'edit_credential') ? (
                        renderCredentialForm()
                    ) : (view === 'add_service' || view === 'edit_service') ? (
                        renderServiceForm()
                    ) : server ? (
                        <div className="space-y-6">
                            
                            {/* Header Info - Always Visible in 'details' view */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <div className="w-3 h-3 rounded-full bg-green-500" />
                                        <h3 className="text-xl font-bold text-white">{server.name}</h3>
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border ${envColors[server.environment]}`}>
                                            {server.environment}
                                        </span>
                                    </div>
                                    <p className="text-slate-400 text-sm">{server.description || 'No description provided'}</p>
                                </div>
                                <div className="flex gap-2">
                                     <button
                                        onClick={() => serverId && onEdit(serverId)}
                                        className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-2"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        Edit
                                    </button>
                                </div>
                            </div>
                            
                            {/* Tab Content */}
                            <div className="mt-4">
                                {activeTab === 'connection' && (
                                    <div className="space-y-4 animate-fade-in">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="glass-light rounded-lg p-4 space-y-2">
                                                <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Network</h4>
                                                {server.hostname && (
                                                    <div className="flex justify-between items-center py-1 border-b border-slate-700/50">
                                                        <span className="text-slate-400 text-sm">Hostname</span>
                                                        <span className="text-white font-mono text-sm">{server.hostname}</span>
                                                    </div>
                                                )}
                                                {server.ip_address && (
                                                    <div className="flex justify-between items-center py-1 border-b border-slate-700/50">
                                                        <span className="text-slate-400 text-sm">IP Address</span>
                                                        <span className="text-white font-mono text-sm">{server.ip_address}</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between items-center py-1">
                                                    <span className="text-slate-400 text-sm">Port</span>
                                                    <span className="text-white font-mono text-sm">{server.port}</span>
                                                </div>
                                            </div>
                                            
                                            {server.tags && (
                                                <div className="glass-light rounded-lg p-4">
                                                    <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Tags</h4>
                                                    <div className="flex flex-wrap gap-2">
                                                        {server.tags.split(',').map((tag, i) => (
                                                            <span key={i} className="px-2 py-1 bg-slate-700 text-slate-300 rounded text-xs font-mono">
                                                                {tag.trim()}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'credentials' && (
                                    <div className="space-y-4 animate-fade-in">
                                        <div className="flex justify-between items-center">
                                             <h4 className="text-sm font-medium text-slate-400">
                                                {server.credentials?.length || 0} Credential(s) Configured
                                            </h4>
                                            <button
                                                onClick={() => {
                                                    setView('add_credential');
                                                    setEditId(null);
                                                    setCredForm({ label: '', username: '', password: '', ssh_key: '' });
                                                }}
                                                className="btn-primary text-xs px-3 py-1.5"
                                            >
                                                + Add Credential
                                            </button>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {server.credentials?.map((cred) => (
                                                <div key={cred.id} className="glass-light rounded-lg p-3 hover:bg-slate-800/50 transition-colors border border-slate-700/50 relative group">
                                                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button 
                                                            onClick={() => handleEditCredential(cred)}
                                                            className="p-1.5 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-colors"
                                                            title="Edit Credential"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                                        </button>
                                                    </div>
                                                    <div className="flex justify-between items-start mb-2 pr-6">
                                                        <div className="flex items-center gap-2">
                                                             <div className="p-1.5 bg-gray-500/20 rounded text-gray-400">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                                                             </div>
                                                             <span className="font-medium text-white truncate max-w-[120px]" title={cred.label}>{cred.label}</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2 mb-3">
                                                        <div className="flex items-center justify-between text-sm">
                                                            <div className="flex items-center gap-2 text-slate-400">
                                                                <span className="font-mono text-xs text-slate-500">USER</span>
                                                                <span className="font-mono text-xs">{cred.username}</span>
                                                            </div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleCopyUsername(cred);
                                                                }}
                                                                className="p-1 hover:bg-slate-700 rounded text-slate-500 hover:text-slate-300 transition-colors"
                                                                title="Copy Username"
                                                            >
                                                                {copiedUsernameId === cred.id ? (
                                                                    <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                                ) : (
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                                                )}
                                                            </button>
                                                        </div>
                                                        {cred.password && (
                                                            <div className="flex items-center justify-between text-sm">
                                                                <div className="flex items-center gap-2 text-slate-400">
                                                                    <span className="font-mono text-xs text-slate-500">PASS</span>
                                                                    <span className="font-mono text-xs">••••••••</span>
                                                                </div>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleCopyPassword(cred);
                                                                    }}
                                                                    className="p-1 hover:bg-slate-700 rounded text-slate-500 hover:text-slate-300 transition-colors"
                                                                    title="Copy Password"
                                                                >
                                                                    {copiedPasswordId === cred.id ? (
                                                                        <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                                    ) : (
                                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                                                    )}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => handleCopySSH(cred)}
                                                            className="flex-1 py-1.5 bg-slate-700/50 hover:bg-slate-700 text-slate-300 text-xs rounded border border-slate-600/50 transition-colors flex items-center justify-center gap-2"
                                                            title="Copy SSH Command"
                                                        >
                                                            {copiedId === cred.id ? (
                                                                <>
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                                    Copied!
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                                                    Copy SSH
                                                                </>
                                                            )}
                                                        </button>
                                                        {onConnect && (
                                                            <button
                                                                onClick={() => onConnect(server.id, cred.id)}
                                                                className="flex-1 py-1.5 bg-gray-600/20 hover:bg-gray-600/30 text-gray-400 text-xs rounded border border-gray-500/30 transition-colors flex items-center justify-center gap-2"
                                                            >
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                                                Connect
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                            {(!server.credentials || server.credentials.length === 0) && (
                                                <div className="col-span-full py-8 text-center text-slate-500 italic bg-slate-800/20 rounded-lg border border-dashed border-slate-700">
                                                    No credentials added yet
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'services' && (
                                    <div className="space-y-4 animate-fade-in">
                                         <div className="flex justify-between items-center">
                                             <h4 className="text-sm font-medium text-slate-400">
                                                {server.services?.length || 0} Service(s) Monitored
                                            </h4>
                                            <button
                                                onClick={() => {
                                                    setView('add_service');
                                                    setEditId(null);
                                                    setServiceForm({ name: '', port: undefined, protocol: 'tcp', status: 'running' });
                                                }}
                                                className="btn-primary text-xs px-3 py-1.5"
                                            >
                                                + Add Service
                                            </button>
                                        </div>

                                        <div className="space-y-2">
                                            {server.services?.map((svc) => (
                                                <div key={svc.id} className="glass-light rounded-lg p-3 flex items-center justify-between group hover:bg-slate-800/50 transition-colors relative">
                                                    <div className="flex items-center gap-4">
                                                        <div className={`p-2 rounded-lg ${
                                                            svc.status === 'running' ? 'bg-green-500/10 text-green-400' :
                                                            svc.status === 'stopped' ? 'bg-red-500/10 text-red-400' : 
                                                            'bg-slate-500/10 text-slate-400'
                                                        }`}>
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="font-medium text-white">{svc.name}</h4>
                                                                <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                                                                    svc.status === 'running' ? 'border-green-500/30 text-green-400' :
                                                                    svc.status === 'stopped' ? 'border-red-500/30 text-red-400' :
                                                                    'border-slate-500/30 text-slate-400'
                                                                }`}>
                                                                    {svc.status}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                                                                {svc.protocol && <span className="uppercase">{svc.protocol}</span>}
                                                                {svc.port && <span>:{svc.port}</span>}
                                                                {(() => {
                                                                    const displayUrl = svc.url || (svc.port && (server.ip_address || server.hostname) 
                                                                        ? `http://${server.ip_address || server.hostname}:${svc.port}` 
                                                                        : null);
                                                                    return displayUrl && (
                                                                        <a href={displayUrl} target="_blank" rel="noopener noreferrer" className="hover:text-gray-400 hover:underline truncate max-w-[200px]">
                                                                            {displayUrl}
                                                                        </a>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    
                                                    <button 
                                                        onClick={() => handleEditService(svc)}
                                                        className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-all mr-2"
                                                        title="Edit Service"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                                    </button>
                                                </div>
                                            ))}
                                            {(!server.services || server.services.length === 0) && (
                                                <div className="py-8 text-center text-slate-500 italic bg-slate-800/20 rounded-lg border border-dashed border-slate-700">
                                                    No services monitored yet
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="text-slate-400">No server selected</p>
                    )}
                </div>
            </div>
        </div>
    );
}
