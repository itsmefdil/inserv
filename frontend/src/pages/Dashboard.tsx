import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { serverService } from '../services/servers';
import type { DashboardStats, Server } from '../types';
import StatCard from '../components/dashboard/StatCard';
import ServerCard from '../components/server/ServerCard';
import EnvironmentChart from '../components/dashboard/EnvironmentChart';
import ServerStatusChart from '../components/dashboard/ServerStatusChart';

export default function Dashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [allServers, setAllServers] = useState<Server[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [statsData, serversData] = await Promise.all([
                serverService.getStats(),
                serverService.list()
            ]);
            setStats(statsData);
            setAllServers(serversData);
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-slate-400">Loading dashboard...</div>
            </div>
        );
    }

    const activeServers = allServers.filter(s => s.status === 'active').length;
    const inactiveServers = allServers.length - activeServers;

    return (
        <div className="space-y-8 animate-fade-in pb-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                    <p className="text-slate-400 mt-1">Overview of your infrastructure</p>
                </div>
                <Link to="/servers/new" className="btn-primary flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Server
                </Link>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Servers"
                    value={stats?.total_servers || 0}
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                        </svg>
                    }
                    color="indigo"
                />
                <StatCard
                    title="Active Servers"
                    value={activeServers}
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    }
                    color="green"
                />
                <StatCard
                    title="Inactive Servers"
                    value={inactiveServers}
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    }
                    color="slate"
                />
                <StatCard
                    title="Total Services"
                    value={stats?.total_services || 0}
                    icon={
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                    }
                    color="purple"
                />
            </div>

            {/* Visual Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card h-full min-h-[350px]">
                    <h2 className="text-xl font-semibold text-white mb-6">Environment Distribution</h2>
                    <EnvironmentChart data={stats?.by_environment || { dev: 0, staging: 0, production: 0 }} />
                </div>
                <div className="card h-full min-h-[350px]">
                    <h2 className="text-xl font-semibold text-white mb-6">Server Status Status</h2>
                    <ServerStatusChart activeCount={activeServers} inactiveCount={inactiveServers} />
                </div>
            </div>

            {/* Recent Servers */}
            <div className="card">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-white">Recent Servers</h2>
                    <Link to="/servers" className="text-gray-400 hover:text-gray-300 text-sm flex items-center gap-1">
                        View all <span aria-hidden="true">&rarr;</span>
                    </Link>
                </div>

                {stats?.recent_servers && stats.recent_servers.length > 0 ? (
                    <div className="grid gap-4">
                        {stats.recent_servers.map((server) => (
                            <ServerCard key={server.id} server={server} compact />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 border-2 border-dashed border-slate-700/50 rounded-xl">
                        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-500">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                            </svg>
                        </div>
                        <h3 className="text-white font-medium mb-1">No servers found</h3>
                        <p className="text-slate-400 mb-6">Add your first server to get started monitoring your infrastructure.</p>
                        <Link to="/servers/new" className="btn-primary inline-flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Server
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
