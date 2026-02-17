import React, { useState, forwardRef, useImperativeHandle, useCallback, useMemo, useRef } from 'react';
import TerminalTab, { type TerminalTabRef } from './TerminalTab';

export interface TerminalWorkspaceRef {
    addTerminal: (serverId: number, credentialId: number, serverName: string, credentialLabel: string) => void;
}

interface TerminalWorkspaceProps {
    onRequestNewConnection?: () => void;
}

interface TabData {
    id: string;
    title: string;
    serverId: number;
    credentialId: number;
    group?: string;
}

type ViewMode = 'tabs' | 'grid';


const TerminalWorkspace = forwardRef<TerminalWorkspaceRef, TerminalWorkspaceProps>(({ onRequestNewConnection }, ref) => {
    const [tabs, setTabs] = useState<TabData[]>([]);
    const [activeTabId, setActiveTabId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('tabs');
    const [broadcastInput, setBroadcastInput] = useState('');

    // Store refs to all terminal instances
    const terminalRefs = useRef<Record<string, TerminalTabRef | null>>({});

    const addTerminal = useCallback((serverId: number, credentialId: number, serverName: string, credentialLabel: string) => {
        const id = `term-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const newTab: TabData = {
            id,
            title: `${serverName} (${credentialLabel})`,
            serverId,
            credentialId,
        };
        setTabs(prev => [...prev, newTab]);
        setActiveTabId(id);
    }, []);

    useImperativeHandle(ref, () => ({
        addTerminal
    }));

    const closeTab = useCallback((tabId: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setTabs(prev => {
            const newTabs = prev.filter(t => t.id !== tabId);
            if (activeTabId === tabId && newTabs.length > 0) {
                setActiveTabId(newTabs[newTabs.length - 1].id);
            } else if (newTabs.length === 0) {
                setActiveTabId(null);
            }
            // Clean up ref
            delete terminalRefs.current[tabId];
            return newTabs;
        });
    }, [activeTabId]);

    const handleBroadcast = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (!broadcastInput.trim()) return;

        const command = broadcastInput + '\n';
        // Send to all terminals
        Object.values(terminalRefs.current).forEach(termRef => {
            termRef?.sendCommand(command);
        });

        setBroadcastInput('');
    }, [broadcastInput]);

    // Trigger resize on all terminals when switching to grid mode
    React.useEffect(() => {
        if (viewMode === 'grid') {
            // Delay to let CSS grid settle
            const timer = setTimeout(() => {
                Object.values(terminalRefs.current).forEach(termRef => {
                    termRef?.triggerResize();
                });
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [viewMode]);

    // Calculate grid positions for each terminal
    const gridPositions = useMemo(() => {
        const count = tabs.length;
        if (count === 0) return {};

        // Determine columns based on count
        let cols = 1;
        if (count === 2) cols = 2;
        else if (count <= 4) cols = 2;
        else if (count <= 6) cols = 3;
        else if (count <= 9) cols = 3;
        else cols = 4;

        const totalRows = Math.ceil(count / cols);

        const positions: Record<string, { col: number; row: number; cols: number; rows: number }> = {};
        tabs.forEach((tab, index) => {
            positions[tab.id] = {
                col: (index % cols) + 1,
                row: Math.floor(index / cols) + 1,
                cols,
                rows: totalRows,
            };
        });
        return positions;
    }, [tabs]);

    const EmptyState = () => (
        <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center bg-slate-900">
            <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6 ring-1 ring-slate-700/50">
                <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Active Connections</h3>
            <p className="text-slate-400 max-w-sm mb-8">
                Connect to a server to start. Tabs appear here.
            </p>
            {onRequestNewConnection && (
                <button
                    onClick={onRequestNewConnection}
                    className="btn-primary flex items-center gap-2 group"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New SSH Connection
                </button>
            )}
        </div>
    );

    if (tabs.length === 0) {
        return <EmptyState />;
    }

    return (
        <div className="h-full w-full flex flex-col bg-slate-900">
            {/* Tab Bar */}
            <div className="flex items-center bg-slate-800 border-b border-slate-700 shrink-0">
                {/* View Mode Toggle */}
                <div className="flex items-center border-r border-slate-700">
                    <button
                        onClick={() => setViewMode('tabs')}
                        className={`p-2 transition-colors ${viewMode === 'tabs' ? 'text-gray-400 bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
                        title="Tab View"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 transition-colors ${viewMode === 'grid' ? 'text-gray-400 bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
                        title="Grid View (Split All)"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                        </svg>
                    </button>
                </div>

                {/* Tabs (only in tab mode) */}
                {viewMode === 'tabs' && (
                    <div className="flex min-w-0 overflow-x-auto">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTabId(tab.id)}
                                className={`
                                    group flex items-center gap-2 px-4 py-2 text-sm font-medium border-r border-slate-700
                                    transition-colors duration-150 whitespace-nowrap
                                    ${activeTabId === tab.id
                                        ? 'bg-slate-900 text-white border-t-2 border-t-gray-500'
                                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                                    }
                                `}
                            >
                                <span className="truncate max-w-[150px]">{tab.title}</span>
                                <span
                                    onClick={(e) => closeTab(tab.id, e)}
                                    className="ml-1 p-0.5 rounded hover:bg-slate-600 opacity-60 hover:opacity-100 transition-opacity"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </span>
                            </button>
                        ))}
                    </div>
                )}

                {/* Grid mode info */}
                {viewMode === 'grid' && (
                    <div className="px-3 py-2 text-sm text-slate-400">
                        Grid View • {tabs.length} terminal{tabs.length > 1 ? 's' : ''}
                    </div>
                )}

                {/* Spacer */}
                <div className="flex-1" />

                {/* Add new tab button */}
                {onRequestNewConnection && (
                    <button
                        onClick={onRequestNewConnection}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
                        title="New Connection"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                )}
            </div>

            {/* Terminal Content - CSS Grid based layout, terminals never remount */}
            <div
                className="flex-1 relative min-h-0 overflow-hidden"
                style={{
                    display: 'grid',
                    gridTemplateColumns: viewMode === 'grid' && tabs.length > 0
                        ? `repeat(${gridPositions[tabs[0]?.id]?.cols || 1}, minmax(0, 1fr))`
                        : '1fr',
                    gridTemplateRows: viewMode === 'grid' && tabs.length > 0
                        ? `repeat(${gridPositions[tabs[0]?.id]?.rows || 1}, minmax(0, 1fr))`
                        : '1fr',
                    gap: viewMode === 'grid' ? '4px' : '0',
                    padding: viewMode === 'grid' ? '4px' : '0',
                }}
            >
                {tabs.map(tab => {
                    const pos = gridPositions[tab.id];
                    const isActive = activeTabId === tab.id;
                    const isVisible = viewMode === 'grid' || isActive;

                    return (
                        <div
                            key={tab.id}
                            className={`
                                flex flex-col min-h-0 overflow-hidden transition-all duration-150
                                ${viewMode === 'grid' ? 'border border-slate-700 rounded' : ''}
                            `}
                            style={{
                                gridColumn: viewMode === 'grid' ? pos?.col : '1',
                                gridRow: viewMode === 'grid' ? pos?.row : '1',
                                visibility: isVisible ? 'visible' : 'hidden',
                                position: viewMode === 'tabs' && !isActive ? 'absolute' : 'relative',
                                inset: viewMode === 'tabs' && !isActive ? 0 : undefined,
                                zIndex: isActive ? 1 : 0,
                            }}
                        >
                            {/* Mini header (only in grid mode) */}
                            {viewMode === 'grid' && (
                                <div className="flex items-center justify-between px-2 py-1 bg-slate-800 border-b border-slate-700 text-xs shrink-0">
                                    <span className="text-slate-300 truncate">{tab.title}</span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => {
                                                setViewMode('tabs');
                                                setActiveTabId(tab.id);
                                            }}
                                            className="p-0.5 text-slate-400 hover:text-white transition-colors"
                                            title="Focus this terminal"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={(e) => closeTab(tab.id, e)}
                                            className="p-0.5 text-slate-400 hover:text-red-400 transition-colors"
                                            title="Close"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            )}
                            <div className="flex-1 min-h-0">
                                <TerminalTab
                                    ref={(el) => {
                                        terminalRefs.current[tab.id] = el;
                                    }}
                                    serverId={tab.serverId}
                                    credentialId={tab.credentialId}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Broadcast Input (only in grid mode) */}
            {viewMode === 'grid' && (
                <div className="shrink-0 border-t border-slate-700 bg-slate-800">
                    <form onSubmit={handleBroadcast} className="flex items-center gap-2 p-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                        </svg>
                        <input
                            type="text"
                            value={broadcastInput}
                            onChange={(e) => setBroadcastInput(e.target.value)}
                            placeholder="Broadcast command to all terminals..."
                            className="flex-1 bg-slate-900 text-white px-3 py-1.5 rounded border border-slate-600 focus:border-gray-500 focus:outline-none text-sm"
                        />
                        <button
                            type="submit"
                            className="px-3 py-1.5 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm font-medium transition-colors"
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
});

export default TerminalWorkspace;
