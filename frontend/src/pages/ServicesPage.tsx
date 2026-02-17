import { useState, useEffect } from 'react';
import { serverService } from '../services/servers';
import { folderService } from '../services/folders';
import type { Server, Service, Folder, Environment } from '../types';

interface ExtendedService extends Service {
    server: Server;
}

type GroupedServices = {
    [key in Environment]?: {
        [folderId: string]: {
            folder: Folder | null; // null for Uncategorized
            services: ExtendedService[];
        }
    }
};

export default function ServicesPage() {
    const [loading, setLoading] = useState(true);
    const [activeEnv, setActiveEnv] = useState<Environment | 'all'>('all');
    const [groupedData, setGroupedData] = useState<GroupedServices>({});
    const [searchQuery, setSearchQuery] = useState('');
    
    // Stats for tabs
    const [stats, setStats] = useState({
        all: 0,
        dev: 0,
        staging: 0,
        production: 0
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [serversData, foldersData] = await Promise.all([
                serverService.list(),
                folderService.list()
            ]);

            processData(serversData, foldersData);
        } catch (error) {
            console.error('Failed to load services data:', error);
        } finally {
            setLoading(false);
        }
    };

    const processData = (servers: Server[], folders: Folder[]) => {
        const folderMap = new Map(folders.map(f => [f.id, f]));
        const result: GroupedServices = {};
        const newStats = { all: 0, dev: 0, staging: 0, production: 0 };

        servers.forEach(server => {
            if (!server.services || server.services.length === 0) return;

            const env = server.environment;
            if (!result[env]) {
                result[env] = {};
            }

            // Group by folder, handle null folderId as 'uncategorized'
            const folderId = server.folder_id ? server.folder_id.toString() : 'uncategorized';
            
            if (!result[env]![folderId]) {
                result[env]![folderId] = {
                    folder: server.folder_id ? folderMap.get(server.folder_id) || null : null,
                    services: []
                };
            }

            server.services.forEach(service => {
                result[env]![folderId].services.push({
                    ...service,
                    server: server
                });
                
                // Update stats
                newStats.all++;
                newStats[env]++;
            });
        });

        setGroupedData(result);
        setStats(newStats);
    };

    const renderServiceCard = (service: ExtendedService) => (
        <div key={service.id} className="card hover:border-gray-500/50 transition-colors p-4 group">
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${service.status === 'running' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : service.status === 'stopped' ? 'bg-slate-500' : 'bg-amber-500'}`}></div>
                    <div>
                        <h3 className="font-semibold text-white group-hover:text-gray-400 transition-colors">{service.name}</h3>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" /></svg>
                            {service.server.name}
                        </div>
                    </div>
                </div>
                <div className="px-2 py-1 rounded text-xs font-mono bg-slate-800 border border-slate-700 text-slate-400">
                    {service.protocol?.toUpperCase() || 'TCP'} {service.port && `:${service.port}`}
                </div>
            </div>
            
            {(service.url || service.description || (service.port && (service.server.ip_address || service.server.hostname))) && (
                <div className="space-y-2 mt-3 pt-3 border-t border-slate-700/30">
                     {(() => {
                        const displayUrl = service.url || (service.port && (service.server.ip_address || service.server.hostname)
                            ? `http://${service.server.ip_address || service.server.hostname}:${service.port}`
                            : null);
                        return displayUrl && (
                            <a href={displayUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-400 hover:text-gray-300 flex items-center gap-1 truncate mb-1">
                                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                {displayUrl}
                            </a>
                        );
                     })()}
                     {service.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {service.description}
                        </p>
                     )}
                </div>
            )}
        </div>
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-500"></div>
            </div>
        );
    }

    const environments: Environment[] = ['dev', 'staging', 'production'];
    const filteredEnvs = activeEnv === 'all' ? environments : [activeEnv];

    return (
        <div className="space-y-8 animate-fade-in p-2">
            {/* Header & Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-2">Services Directory</h1>
                    <p className="text-slate-400 text-sm">Monitor all services across your infrastructure</p>
                </div>

                <div className="flex items-center gap-4">
                    {/* Search Input */}
                    <div className="relative">
                        <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search services..."
                            className="bg-slate-800/50 border border-slate-700/50 text-slate-200 text-sm rounded-lg pl-10 pr-4 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-gray-500/50 focus:border-gray-500/50 placeholder:text-slate-500"
                        />
                    </div>

                    <div className="flex p-1 bg-slate-800/50 rounded-lg border border-slate-700/50 backdrop-blur-sm">
                        <button
                        onClick={() => setActiveEnv('all')}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeEnv === 'all' ? 'bg-gray-600 text-white shadow-lg shadow-gray-500/20' : 'text-slate-400 hover:text-white'}`}
                    >
                        All <span className="ml-1.5 opacity-70 text-xs bg-black/20 px-1.5 py-0.5 rounded-full">{stats.all}</span>
                    </button>
                    {environments.map(env => (
                        <button
                            key={env}
                            onClick={() => setActiveEnv(env)}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize ${activeEnv === env 
                                ? env === 'dev' ? 'bg-emerald-600 text-white' : env === 'staging' ? 'bg-amber-600 text-white' : 'bg-red-600 text-white'
                                : 'text-slate-400 hover:text-white'}`}
                        >
                            {env} <span className="ml-1.5 opacity-70 text-xs bg-black/20 px-1.5 py-0.5 rounded-full">{stats[env]}</span>
                        </button>
                    ))}
                </div>
                </div>
            </div>

            {/* Content Area */}
            <div className="space-y-10">
                {filteredEnvs.map(env => {
                    const envGroups = groupedData[env];
                    if (!envGroups || Object.keys(envGroups).length === 0) return null;

                    return (
                        <div key={env} className="space-y-6">
                            {/* Environment Header */}
                            <div className="flex items-center gap-4">
                                <h2 className={`text-lg font-bold uppercase tracking-wider ${
                                    env === 'dev' ? 'text-emerald-400' : env === 'staging' ? 'text-amber-400' : 'text-red-400'
                                }`}>
                                    {env} Environment
                                </h2>
                                <div className={`h-px flex-1 ${
                                    env === 'dev' ? 'bg-emerald-500/20' : env === 'staging' ? 'bg-amber-500/20' : 'bg-red-500/20'
                                }`}></div>
                            </div>

                            {/* Render Folders */}
                            {Object.entries(envGroups).map(([folderId, group]) => {
                                const filteredServices = group.services.filter(s => 
                                    searchQuery === '' ||
                                    (s.name && s.name.toLowerCase().includes(searchQuery.toLowerCase())) || 
                                    (s.server?.name && s.server.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                                    (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
                                    (s.url && s.url.toLowerCase().includes(searchQuery.toLowerCase()))
                                );

                                if (filteredServices.length === 0) return null;

                                return (
                                <div key={folderId} className="pl-0 md:pl-4 border-l-2 border-slate-800 ml-2">
                                    <div className="mb-4 flex items-center gap-3">
                                        {group.folder ? (
                                             <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50 w-fit">
                                                <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: group.folder.color || '#6366f1' }}></div>
                                                <span className="text-sm font-medium text-slate-200">{group.folder.name}</span>
                                                <span className="text-xs text-slate-500 ml-1">({filteredServices.length})</span>
                                             </div>
                                        ) : (
                                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/30 border border-slate-700/30 border-dashed w-fit">
                                                <span className="text-sm font-medium text-slate-400 italic">Uncategorized</span>
                                                <span className="text-xs text-slate-500 ml-1">({filteredServices.length})</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {filteredServices.map(service => renderServiceCard(service))}
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    );
                })}
                
                {((activeEnv === 'all' && stats.all === 0) || (activeEnv !== 'all' && stats[activeEnv] === 0)) && (
                     <div className="text-center py-20 opacity-50">
                        <div className="bg-slate-800/50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                        </div>
                        <h3 className="text-lg font-medium text-slate-300">No services found</h3>
                        <p className="text-slate-500 mt-1">
                            {activeEnv === 'all' 
                                ? 'Add services to your servers to see them here.' 
                                : `No services found in ${activeEnv} environment.`}
                        </p>
                     </div>
                )}
            </div>
        </div>
    );
}
