import type { Server, Environment } from '../../types';

interface ServerCardProps {
    server: Server;
    compact?: boolean;
    onClick?: () => void;
}

const environmentColors: Record<Environment, { bg: string; text: string; border: string }> = {
    dev: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
    staging: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
    production: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
};

export default function ServerCard({ server, compact = false, onClick }: ServerCardProps) {
    const envStyle = environmentColors[server.environment];

    if (compact) {
        return (
            <div
                onClick={onClick}
                className="block glass-light rounded-lg p-3 transition-all duration-200 hover:bg-slate-700/50 hover:scale-[1.02] cursor-pointer"
            >
                {/* Header */}
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                    <h3 className="text-sm font-semibold text-white truncate flex-1">{server.name}</h3>
                </div>

                {/* Environment Badge */}
                <div className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${envStyle.bg} ${envStyle.text} ${envStyle.border} border mb-2`}>
                    {server.environment}
                </div>

                {/* Connection Info */}
                <div className="space-y-1 text-xs text-slate-400">
                    {server.hostname && (
                        <p className="truncate">
                            <span className="text-slate-500">Host:</span> {server.hostname}
                        </p>
                    )}
                    {server.ip_address && (
                        <p className="truncate">
                            <span className="text-slate-500">IP:</span> {server.ip_address}:{server.port}
                        </p>
                    )}
                </div>

                {/* Stats */}
                {(server.credentials?.length || server.services?.length) && (
                    <div className="flex items-center gap-3 mt-2 pt-2 border-t border-slate-700/50 text-xs text-slate-500">
                        {server.credentials && server.credentials.length > 0 && (
                            <span>{server.credentials.length} cred</span>
                        )}
                        {server.services && server.services.length > 0 && (
                            <span>{server.services.length} svc</span>
                        )}
                    </div>
                )}
            </div>
        );
    }

    // Full card
    return (
        <div
            onClick={onClick}
            className="block glass-light rounded-xl p-4 transition-all duration-300 hover:bg-slate-700/50 card-hover cursor-pointer"
        >
            <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                        <div className="status-dot-active" />
                        <h3 className="text-lg font-semibold text-white truncate">{server.name}</h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${envStyle.bg} ${envStyle.text} ${envStyle.border} border`}>
                            {server.environment}
                        </span>
                    </div>

                    <div className="mt-2 space-y-1">
                        {server.hostname && (
                            <p className="text-slate-400 text-sm">
                                <span className="text-slate-500">Host:</span> {server.hostname}
                            </p>
                        )}
                        {server.ip_address && (
                            <p className="text-slate-400 text-sm">
                                <span className="text-slate-500">IP:</span> {server.ip_address}:{server.port}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-4 text-slate-400">
                    {server.services && server.services.length > 0 && (
                        <div className="text-sm">
                            <span className="text-white font-medium">{server.services.length}</span> services
                        </div>
                    )}
                    {server.credentials && server.credentials.length > 0 && (
                        <div className="text-sm">
                            <span className="text-white font-medium">{server.credentials.length}</span> credentials
                        </div>
                    )}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </div>
            </div>
        </div>
    );
}
