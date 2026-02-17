import { useState, useEffect } from 'react';
import { folderService } from '../services/folders';
import { serverService } from '../services/servers';
import type { Server, Environment, Folder } from '../types';
import ServerCard from '../components/server/ServerCard';
import ServerFormSidebar from '../components/server/ServerFormSidebar';
import ServerDetailSidebar from '../components/server/ServerDetailSidebar';

const environments: (Environment | 'all')[] = ['all', 'dev', 'staging', 'production'];

export default function ServerList() {
    const [servers, setServers] = useState<Server[]>([]);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [selectedFolder, setSelectedFolder] = useState<number | 'all' | 'uncategorized'>('all');
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<Environment | 'all'>('all');
    const [search, setSearch] = useState('');
    const [showCreateFolder, setShowCreateFolder] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
    const [editFolderName, setEditFolderName] = useState('');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [editingServerId, setEditingServerId] = useState<number | undefined>(undefined);
    const [detailSidebarOpen, setDetailSidebarOpen] = useState(false);
    const [selectedServerId, setSelectedServerId] = useState<number | undefined>(undefined);
    const [folderSidebarCollapsed, setFolderSidebarCollapsed] = useState(false);

    useEffect(() => {
        loadData();
    }, [filter, search, selectedFolder]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [serversData, foldersData] = await Promise.all([
                serverService.list(
                    filter === 'all' ? undefined : filter,
                    search || undefined,
                    selectedFolder === 'all' ? undefined : (selectedFolder === 'uncategorized' ? null : selectedFolder)
                ),
                folderService.list(filter === 'all' ? undefined : filter)
            ]);
            setFolders(foldersData);
            setServers(serversData);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateFolder = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await folderService.create({
                name: newFolderName,
                environment: filter === 'all' ? undefined : filter // Default to dev if all? Backend defaults to dev.
            });
            setNewFolderName('');
            setShowCreateFolder(false);
            loadData();
        } catch (error) {
            console.error('Failed to create folder:', error);
        }
    };

    const handleUpdateFolder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingFolder) return;

        try {
            await folderService.update(editingFolder.id, {
                name: editFolderName,
                environment: editingFolder.environment
            });
            setEditingFolder(null);
            loadData();
        } catch (error) {
            console.error('Failed to update folder:', error);
        }
    };

    const handleDeleteFolder = async () => {
        if (!editingFolder) return;
        if (!confirm('Delete this folder? Servers inside will be uncategorized.')) return;

        try {
            await folderService.delete(editingFolder.id);
            if (selectedFolder === editingFolder.id) setSelectedFolder('all');
            setEditingFolder(null);
            loadData();
        } catch (error) {
            console.error('Failed to delete folder:', error);
        }
    }

    const openEditModal = (folder: Folder, e: React.MouseEvent) => {
        e.stopPropagation();
        setEditingFolder(folder);
        setEditFolderName(folder.name);
    };

    const handleDelete = async (id: number, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!confirm('Are you sure you want to delete this server?')) {
            return;
        }

        try {
            await serverService.delete(id);
            setServers(servers.filter(s => s.id !== id));
        } catch (error) {
            console.error('Failed to delete server:', error);
        }
    };

    return (
        <div className="flex h-full -m-8 animate-fade-in">
            {/* Main Content */}
            <div className="flex-1 p-8 overflow-y-auto transition-all duration-300">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-2">
                        <div>
                            <h1 className="text-2xl font-bold text-white">Servers</h1>
                            <p className="text-slate-400 text-sm mt-0.5">Manage your servers and services</p>
                        </div>
                        <button onClick={() => {
                            setEditingServerId(undefined);
                            setSidebarOpen(true);
                        }} className="btn-primary flex items-center gap-2 shadow-lg shadow-gray-500/20 hover:shadow-gray-500/40 transition-all">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Server
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Sidebar - Folders */}
                        <div className={`bg-slate-800/30 border border-slate-700/50 rounded-xl p-4 transition-all duration-300 ${folderSidebarCollapsed ? 'w-full lg:w-16' : 'w-full lg:w-64'} space-y-3`}>
                            <div className="flex items-center justify-between">
                                {!folderSidebarCollapsed && (
                                    <h2 className="text-sm font-semibold text-white">Folders</h2>
                                )}
                                <div className="flex items-center gap-2">
                                    {!folderSidebarCollapsed && (
                                        <button
                                            onClick={() => setShowCreateFolder(true)}
                                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-300 hover:bg-gray-500/10 transition-all"
                                            title="New Folder"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                                        </button>
                                    )}
                                    <button onClick={() => setFolderSidebarCollapsed(!folderSidebarCollapsed)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all" title={folderSidebarCollapsed ? 'Expand' : 'Collapse'}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={folderSidebarCollapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7m8 14l-7-7 7-7"} /></svg></button>
                                </div>
                            </div>
                            {showCreateFolder && !folderSidebarCollapsed && (
                                <form onSubmit={handleCreateFolder} className="flex gap-2 animate-slide-down">
                                    <input
                                        autoFocus
                                        type="text"
                                        value={newFolderName}
                                        onChange={e => setNewFolderName(e.target.value)}
                                        className="input py-1.5 px-3 text-sm flex-1"
                                        placeholder="Folder name"
                                    />
                                    <button type="submit" className="p-1.5 text-green-400 hover:bg-green-500/10 rounded-lg transition-all"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg></button>
                                    <button type="button" onClick={() => setShowCreateFolder(false)} className="p-1.5 text-slate-400 hover:bg-slate-700/50 rounded-lg transition-all"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                </form>
                            )}

                            <div className="space-y-0.5">
                                <button
                                    onClick={() => setSelectedFolder('all')}
                                    className={`w-full flex items-center ${folderSidebarCollapsed ? 'justify-center' : 'justify-between'} gap-2 px-2.5 py-2 rounded-lg text-sm transition-all duration-200 ${selectedFolder === 'all' ? 'bg-gray-600/20 text-gray-400 border border-gray-500/30' : 'text-slate-400 hover:bg-slate-700/50'}`}
                                    title={folderSidebarCollapsed ? 'All Servers' : undefined}
                                >
                                    <div className="flex items-center gap-2">
                                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                                        {!folderSidebarCollapsed && <span>All Servers</span>}
                                    </div>
                                    {!folderSidebarCollapsed && (
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${selectedFolder === 'all'
                                                ? 'bg-gray-500/30 text-gray-300'
                                                : 'bg-slate-700 text-slate-300'
                                            }`}>
                                            {servers.length}
                                        </span>
                                    )}
                                </button>

                                {folders.map(folder => (
                                    <button
                                        key={folder.id}
                                        onClick={() => setSelectedFolder(folder.id)}
                                        className={`w-full flex items-center ${folderSidebarCollapsed ? 'justify-center' : 'justify-between'} px-2.5 py-2 rounded-lg text-sm transition-all duration-200 group ${selectedFolder === folder.id ? 'bg-gray-600/20 text-gray-400 border border-gray-500/30' : 'text-slate-400 hover:bg-slate-700/50'}`}
                                        title={folderSidebarCollapsed ? folder.name : undefined}
                                    >
                                        <div className="flex items-center gap-2 overflow-hidden min-w-0">
                                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
                                            {!folderSidebarCollapsed && <span className="truncate">{folder.name}</span>}
                                        </div>
                                        {!folderSidebarCollapsed && (
                                            <div className="flex items-center gap-1.5 flex-shrink-0">
                                                {folder.server_count !== undefined && (
                                                    <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${selectedFolder === folder.id
                                                            ? 'bg-gray-500/30 text-gray-300'
                                                            : 'bg-slate-700 text-slate-300'
                                                        }`}>
                                                        {folder.server_count}
                                                    </span>
                                                )}
                                                <div
                                                    onClick={(e) => openEditModal(folder, e)}
                                                    className="opacity-0 group-hover:opacity-100 hover:text-white hover:bg-slate-600/50 rounded transition-all p-1"
                                                >
                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                                </div>
                                            </div>
                                        )}
                                    </button>
                                ))}

                                <button
                                    onClick={() => setSelectedFolder('uncategorized')}
                                    className={`w-full flex items-center ${folderSidebarCollapsed ? 'justify-center' : 'justify-between'} gap-2 px-2.5 py-2 rounded-lg text-sm transition-all duration-200 ${selectedFolder === 'uncategorized' ? 'bg-gray-600/20 text-gray-400 border border-gray-500/30' : 'text-slate-400 hover:bg-slate-700/50'}`}
                                    title={folderSidebarCollapsed ? 'Uncategorized' : undefined}
                                >
                                    <div className="flex items-center gap-2">
                                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        {!folderSidebarCollapsed && <span>Uncategorized</span>}
                                    </div>
                                    {!folderSidebarCollapsed && (
                                        <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${selectedFolder === 'uncategorized'
                                                ? 'bg-gray-500/30 text-gray-300'
                                                : 'bg-slate-700 text-slate-300'
                                            }`}>
                                            {servers.filter(s => !s.folder_id).length}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Edit Folder Modal */}
                        {editingFolder && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
                                <div className="bg-slate-800 rounded-xl border border-slate-700 w-full max-w-md p-6 shadow-2xl">
                                    <h3 className="text-xl font-bold text-white mb-4">Edit Folder</h3>
                                    <form onSubmit={handleUpdateFolder} className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-400 mb-1">Folder Name</label>
                                            <input
                                                autoFocus
                                                type="text"
                                                value={editFolderName}
                                                onChange={e => setEditFolderName(e.target.value)}
                                                className="input w-full"
                                                placeholder="Folder Name"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between pt-2">
                                            <button
                                                type="button"
                                                onClick={handleDeleteFolder}
                                                className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                Delete Folder
                                            </button>

                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingFolder(null)}
                                                    className="btn-secondary text-sm px-3"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    className="btn-primary text-sm px-3"
                                                >
                                                    Save Changes
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        )}

                        {/* Main Content Area */}
                        <div className="flex-1 space-y-4">
                            {/* Filters */}
                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="flex-1 relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search servers..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="input w-full pl-10 pr-10"
                                    />
                                    {search && (
                                        <button
                                            onClick={() => setSearch('')}
                                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                                <div className="flex gap-1.5 bg-slate-800/30 p-1 rounded-lg border border-slate-700/50">
                                    {environments.map((env) => (
                                        <button
                                            key={env}
                                            onClick={() => setFilter(env)}
                                            className={`px-3 py-1.5 rounded-md capitalize text-sm font-medium transition-all duration-200 ${filter === env
                                                ? 'bg-gray-600 text-white shadow-lg shadow-gray-500/30'
                                                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                                                }`}
                                        >
                                            {env}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Server List */}
                            {loading ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {[...Array(8)].map((_, i) => (
                                        <div key={i} className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-4 animate-pulse">
                                            <div className="h-4 bg-slate-700 rounded w-3/4 mb-3"></div>
                                            <div className="h-3 bg-slate-700/50 rounded w-1/2"></div>
                                        </div>
                                    ))}
                                </div>
                            ) : servers.length === 0 ? (
                                <div className="bg-slate-800/20 border border-slate-700/30 rounded-xl text-center py-16 animate-fade-in">
                                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800/50 flex items-center justify-center">
                                        <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-white mb-1">No servers found</h3>
                                    <p className="text-slate-400 text-sm mb-6">
                                        {search ? 'Try adjusting your search or filters' : 'Get started by adding your first server'}
                                    </p>
                                    {!search && (
                                        <button onClick={() => {
                                            setEditingServerId(undefined);
                                            setSidebarOpen(true);
                                        }} className="btn-primary shadow-lg shadow-gray-500/20">
                                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                            Add Your First Server
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 animate-fade-in">
                                    {servers.map((server) => (
                                        <div key={server.id} className="relative group">
                                            <ServerCard
                                                server={server}
                                                compact={true}
                                                onClick={() => {
                                                    setSelectedServerId(server.id);
                                                    setDetailSidebarOpen(true);
                                                }}
                                            />
                                            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        setEditingServerId(server.id);
                                                        setSidebarOpen(true);
                                                    }}
                                                    className="p-2 rounded-lg bg-gray-600/80 text-white hover:bg-gray-700"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={(e) => handleDelete(server.id, e)}
                                                    className="p-2 rounded-lg bg-red-600/80 text-white hover:bg-red-700"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Server Detail Sidebar */}
            {detailSidebarOpen && (
                <ServerDetailSidebar
                    isOpen={detailSidebarOpen}
                    onClose={() => setDetailSidebarOpen(false)}
                    serverId={selectedServerId}
                    onEdit={(id) => {
                        setDetailSidebarOpen(false);
                        setEditingServerId(id);
                        setSidebarOpen(true);
                    }}
                />
            )}

            {/* Server Form Sidebar */}
            <ServerFormSidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                serverId={editingServerId}
                onSuccess={loadData}
            />
        </div>
    );
}
