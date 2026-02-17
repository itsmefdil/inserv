import { useState, useEffect, useRef } from 'react';
import { serverService } from '../services/servers';
import type { Server, ServerCredential } from '../types';
import TerminalWorkspace from '../components/common/TerminalWorkspace';
import type { TerminalWorkspaceRef } from '../components/common/TerminalWorkspace';

export default function SSHPage() {
    const [servers, setServers] = useState<Server[]>([]);
    const [showServerPicker, setShowServerPicker] = useState(false);
    const [selectedServer, setSelectedServer] = useState<Server | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const workspaceRef = useRef<TerminalWorkspaceRef>(null);

    useEffect(() => {
        loadServers();
    }, []);

    const loadServers = async () => {
        try {
            const data = await serverService.list();
            setServers(data);
        } catch (error) {
            console.error('Failed to load servers:', error);
        }
    };

    const openNewTab = (server: Server, credential: ServerCredential) => {
        if (workspaceRef.current) {
            workspaceRef.current.addTerminal(server.id, credential.id, server.name, credential.label);
            setShowServerPicker(false);
            setSelectedServer(null);
            setSearchQuery('');
        }
    };

    // Filter servers based on search query
    const filteredServers = servers.filter(server => 
        server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (server.ip_address && server.ip_address.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (server.hostname && server.hostname.toLowerCase().includes(searchQuery.toLowerCase())) ||
        server.environment.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // ... (Keep duplicateTab if relevant, usually handled inside workspace now) ...

    return (
        <div className="h-[calc(100vh-4rem)] flex flex-col animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <div>
                    <h1 className="text-3xl font-bold text-white">SSH Terminal</h1>
                    <p className="text-slate-400 mt-1">Connect to your servers via SSH</p>
                </div>
                <button
                    onClick={() => setShowServerPicker(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Connection
                </button>
            </div>

            {/* Terminal Workspace */}
            <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                <TerminalWorkspace
                    ref={workspaceRef}
                    onRequestNewConnection={() => setShowServerPicker(true)}
                />
            </div>

            {/* Server Picker Modal */}
            {showServerPicker && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col animate-slide-up">
                        {/* Header */}
                        <div className="px-6 py-5 border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-gray-600/20 flex items-center justify-center">
                                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-white">
                                            {selectedServer ? 'Select SSH Credential' : 'Connect to Server'}
                                        </h2>
                                        <p className="text-sm text-slate-400 mt-0.5">
                                            {selectedServer ? `Connecting to ${selectedServer.name}` : `Choose a server to connect via SSH`}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { 
                                        setShowServerPicker(false); 
                                        setSelectedServer(null);
                                        setSearchQuery('');
                                    }}
                                    className="text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg p-2 transition-all"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            {/* Search Bar (only for server list) */}
                            {!selectedServer && (
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search servers by name, IP, hostname, or environment..."
                                        className="w-full pl-12 pr-4 py-3 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all"
                                        autoFocus
                                    />
                                    {searchQuery && (
                                        <button
                                            onClick={() => setSearchQuery('')}
                                            className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {!selectedServer ? (
                                // Server List
                                <>
                                    {filteredServers.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-16">
                                            <div className="w-20 h-20 rounded-full bg-slate-700/50 flex items-center justify-center mb-4">
                                                <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <p className="text-slate-400 text-lg font-medium">
                                                {searchQuery ? 'No servers found' : 'No servers available'}
                                            </p>
                                            <p className="text-slate-500 text-sm mt-1">
                                                {searchQuery ? 'Try a different search term' : 'Add servers to get started'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {filteredServers.map((server) => (
                                                <button
                                                    key={server.id}
                                                    onClick={() => setSelectedServer(server)}
                                                    className="group relative overflow-hidden bg-slate-900/50 border border-slate-700 rounded-xl p-5 text-left hover:border-gray-500/50 hover:bg-slate-900 transition-all duration-200 hover:shadow-lg hover:shadow-gray-500/10 hover:scale-[1.02]"
                                                >
                                                    {/* Gradient Overlay */}
                                                    <div className="absolute inset-0 bg-gradient-to-br from-gray-500/0 to-gray-600/0 group-hover:from-gray-500/5 group-hover:to-gray-600/5 transition-all duration-200" />
                                                    
                                                    <div className="relative">
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className={`w-3 h-3 rounded-full ${server.environment === 'production' ? 'bg-red-500 animate-pulse' : server.environment === 'staging' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                                                                <h3 className="text-lg font-semibold text-white group-hover:text-gray-300 transition-colors">
                                                                    {server.name}
                                                                </h3>
                                                            </div>
                                                            <span className={`badge badge-${server.environment} text-xs px-2.5 py-1`}>
                                                                {server.environment}
                                                            </span>
                                                        </div>
                                                        
                                                        <div className="space-y-2">
                                                            <div className="flex items-center gap-2 text-slate-400">
                                                                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                                                </svg>
                                                                <span className="text-sm font-mono">{server.ip_address || server.hostname}</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-slate-400">
                                                                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                                </svg>
                                                                <span className="text-sm">Port {server.port}</span>
                                                                {server.credentials && server.credentials.length > 0 && (
                                                                    <>
                                                                        <span className="text-slate-600">•</span>
                                                                        <span className="text-sm">{server.credentials.length} credential{server.credentials.length > 1 ? 's' : ''}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Hover Arrow */}
                                                        <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-2 transition-all">
                                                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                            </svg>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                // Credential List
                                <>
                                    <button
                                        onClick={() => setSelectedServer(null)}
                                        className="inline-flex items-center gap-2 text-slate-400 hover:text-white hover:bg-slate-700/50 px-4 py-2 rounded-lg transition-all mb-6"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                        </svg>
                                        Back to servers
                                    </button>

                                    <div className="bg-gradient-to-r from-gray-500/10 to-gray-600/10 border border-gray-500/30 rounded-xl p-4 mb-6">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-lg bg-gray-600/20 flex items-center justify-center">
                                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                                                </svg>
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-300/70">Connecting to:</p>
                                                <p className="text-xl font-semibold text-white">{selectedServer.name}</p>
                                                <p className="text-sm text-slate-400 mt-0.5">
                                                    {selectedServer.ip_address || selectedServer.hostname}:{selectedServer.port}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {!selectedServer.credentials || selectedServer.credentials.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-12">
                                            <div className="w-16 h-16 rounded-full bg-slate-700/50 flex items-center justify-center mb-4">
                                                <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                                </svg>
                                            </div>
                                            <p className="text-slate-400 text-lg">No credentials available</p>
                                            <p className="text-slate-500 text-sm mt-1">Add SSH credentials to this server first</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-3">
                                            {selectedServer.credentials.map((cred) => (
                                                <button
                                                    key={cred.id}
                                                    onClick={() => openNewTab(selectedServer, cred)}
                                                    className="group relative overflow-hidden bg-slate-900/50 border border-slate-700 rounded-xl p-5 text-left hover:border-green-500/50 hover:bg-slate-900 transition-all duration-200 hover:shadow-lg hover:shadow-green-500/10 hover:scale-[1.01]"
                                                >
                                                    <div className="absolute inset-0 bg-gradient-to-br from-green-500/0 to-emerald-500/0 group-hover:from-green-500/5 group-hover:to-emerald-500/5 transition-all duration-200" />
                                                    
                                                    <div className="relative flex items-center justify-between">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                                                                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                                                </svg>
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <p className="text-lg font-semibold text-white group-hover:text-green-300 transition-colors">
                                                                        {cred.label}
                                                                    </p>
                                                                    {cred.is_default && (
                                                                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-600/20 text-gray-400 rounded-md border border-gray-500/30">
                                                                            Default
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-slate-400 text-sm font-mono">@{cred.username}</p>
                                                            </div>
                                                        </div>
                                                        
                                                        <div className="flex items-center gap-2">
                                                            <div className="opacity-0 group-hover:opacity-100 transition-all">
                                                                <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                                                </svg>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
}
