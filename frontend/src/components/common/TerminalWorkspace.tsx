import React, { useState, forwardRef, useImperativeHandle, useCallback, useMemo, useRef, useEffect } from 'react';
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

interface ThemeSettings {
    fontSize: number;
    opacity: number;
    colorScheme: 'default' | 'dark' | 'light' | 'ocean';
}

const TerminalWorkspace = forwardRef<TerminalWorkspaceRef, TerminalWorkspaceProps>(({ onRequestNewConnection }, ref) => {
    const [tabs, setTabs] = useState<TabData[]>([]);
    const [activeTabId, setActiveTabId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('tabs');
    const [broadcastInput, setBroadcastInput] = useState('');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showQuickActions, setShowQuickActions] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [headerCollapsed, setHeaderCollapsed] = useState(false);
    const [themeSettings, setThemeSettings] = useState<ThemeSettings>({
        fontSize: 14,
        opacity: 100,
        colorScheme: 'default'
    });

    // Store refs to all terminal instances
    const terminalRefs = useRef<Record<string, TerminalTabRef | null>>({});

    const addTerminal = useCallback((serverId: number, credentialId: number, serverName: string, credentialLabel: string) => {
        const id = `term-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const newTab: TabData = {
            id,
            title: `${serverName} (${credentialLabel})`,
            serverId,
            credentialId,
            group: serverName,
        };
        setTabs(prev => [...prev, newTab]);
        setActiveTabId(id);
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ctrl/Cmd + T: New connection
            if ((e.ctrlKey || e.metaKey) && e.key === 't') {
                e.preventDefault();
                onRequestNewConnection?.();
            }
            // Ctrl/Cmd + W: Close active tab
            if ((e.ctrlKey || e.metaKey) && e.key === 'w' && activeTabId) {
                e.preventDefault();
                closeTab(activeTabId);
            }
            // Ctrl/Cmd + Tab: Next tab
            if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
                e.preventDefault();
                const currentIndex = tabs.findIndex(t => t.id === activeTabId);
                const nextIndex = (currentIndex + 1) % tabs.length;
                if (tabs[nextIndex]) setActiveTabId(tabs[nextIndex].id);
            }
            // Ctrl/Cmd + Shift + Tab: Previous tab
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Tab') {
                e.preventDefault();
                const currentIndex = tabs.findIndex(t => t.id === activeTabId);
                const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
                if (tabs[prevIndex]) setActiveTabId(tabs[prevIndex].id);
            }
            // Ctrl/Cmd + G: Toggle grid view
            if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
                e.preventDefault();
                setViewMode(prev => prev === 'tabs' ? 'grid' : 'tabs');
            }
            // Ctrl/Cmd + Shift + F: Toggle fullscreen
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') {
                e.preventDefault();
                setIsFullscreen(prev => !prev);
            }
            // F11: Toggle fullscreen
            if (e.key === 'F11') {
                e.preventDefault();
                setIsFullscreen(prev => !prev);
            }
            // Escape: Exit fullscreen
            if (e.key === 'Escape' && isFullscreen) {
                setIsFullscreen(false);
            }
            // Ctrl/Cmd + K: Clear terminal
            if ((e.ctrlKey || e.metaKey) && e.key === 'k' && activeTabId) {
                e.preventDefault();
                terminalRefs.current[activeTabId]?.sendCommand('clear\n');
            }
            // Number keys (1-9) to switch tabs
            if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
                e.preventDefault();
                const index = parseInt(e.key) - 1;
                if (tabs[index]) setActiveTabId(tabs[index].id);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [tabs, activeTabId, onRequestNewConnection, isFullscreen]);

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
    useEffect(() => {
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

    // Quick actions
    const handleClearTerminal = useCallback(() => {
        if (activeTabId) {
            terminalRefs.current[activeTabId]?.sendCommand('clear\n');
        }
    }, [activeTabId]);

    const handleCopyMode = useCallback(() => {
        // Terminal will handle copy automatically with selection
        setShowQuickActions(false);
    }, []);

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

    // Group terminals by server
    const groupedTabs = useMemo(() => {
        const groups: Record<string, TabData[]> = {};
        tabs.forEach(tab => {
            const group = tab.group || 'Other';
            if (!groups[group]) groups[group] = [];
            groups[group].push(tab);
        });
        return groups;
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
        <div className={`h-full w-full flex flex-col bg-slate-900 transition-all duration-300 ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
            {/* Tab Bar */}
            <div className={`flex items-center bg-slate-800 border-b border-slate-700 shrink-0 transition-all duration-200 ${headerCollapsed ? 'h-8' : ''}`}>
                {/* Collapse Toggle */}
                <button
                    onClick={() => setHeaderCollapsed(!headerCollapsed)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors border-r border-slate-700"
                    title={headerCollapsed ? 'Expand Header' : 'Collapse Header'}
                >
                    <svg className={`w-3 h-3 transition-transform ${headerCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                </button>

                {!headerCollapsed && (
                    <>
                        {/* View Mode Toggle */}
                        <div className="flex items-center border-r border-slate-700">
                            <button
                                onClick={() => setViewMode('tabs')}
                                className={`p-2 transition-colors ${viewMode === 'tabs' ? 'text-gray-400 bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
                                title="Tab View (Ctrl+G)"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 transition-colors ${viewMode === 'grid' ? 'text-gray-400 bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
                                title="Grid View (Ctrl+G)"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                                </svg>
                            </button>
                        </div>

                        {/* Tabs (only in tab mode) */}
                        {viewMode === 'tabs' && (
                            <div className="flex min-w-0 overflow-x-auto scrollbar-thin">
                                {Object.entries(groupedTabs).map(([groupName, groupTabs]) => (
                                    <React.Fragment key={groupName}>
                                        {Object.keys(groupedTabs).length > 1 && (
                                            <div className="flex items-center px-2 py-2 text-xs font-semibold text-slate-500 bg-slate-800/50 border-r border-slate-700">
                                                {groupName}
                                            </div>
                                        )}
                                        {groupTabs.map((tab, index) => (
                                            <button
                                                key={tab.id}
                                                onClick={() => setActiveTabId(tab.id)}
                                                className={`
                                                    group flex items-center gap-2 px-4 py-2 text-sm font-medium border-r border-slate-700
                                                    transition-all duration-150 whitespace-nowrap
                                                    ${activeTabId === tab.id
                                                        ? 'bg-slate-900 text-white border-t-2 border-t-gray-500'
                                                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                                                    }
                                                `}
                                            >
                                                <span className="text-xs text-slate-500 font-mono">{index + 1}</span>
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
                                    </React.Fragment>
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

                        {/* Quick Actions */}
                        <div className="relative">
                            <button
                                onClick={() => setShowQuickActions(!showQuickActions)}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
                                title="Quick Actions"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </button>
                            {showQuickActions && (
                                <div className="absolute top-full right-0 mt-1 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 animate-fade-in">
                                    <button
                                        onClick={handleClearTerminal}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors rounded-t-lg"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                        Clear Terminal (Ctrl+K)
                                    </button>
                                    <button
                                        onClick={handleCopyMode}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        Copy Mode
                                    </button>
                                    <div className="border-t border-slate-700 my-1" />
                                    <button
                                        onClick={() => { setShowQuickActions(false); setShowSettings(true); }}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors rounded-b-lg"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        Settings
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Fullscreen Toggle */}
                        <button
                            onClick={() => setIsFullscreen(!isFullscreen)}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors border-l border-slate-700"
                            title="Fullscreen (F11)"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {isFullscreen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                )}
                            </svg>
                        </button>

                        {/* Add new tab button */}
                        {onRequestNewConnection && (
                            <button
                                onClick={onRequestNewConnection}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors border-l border-slate-700"
                                title="New Connection (Ctrl+T)"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                            </button>
                        )}
                    </>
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
                    backgroundColor: `rgba(15, 23, 42, ${themeSettings.opacity / 100})`,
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
                                flex flex-col min-h-0 overflow-hidden transition-all duration-200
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
            {viewMode === 'grid' && !headerCollapsed && (
                <div className="shrink-0 border-t border-slate-700 bg-slate-800/80 backdrop-blur-sm">
                    <form onSubmit={handleBroadcast} className="flex items-center gap-2 p-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                        </svg>
                        <input
                            type="text"
                            value={broadcastInput}
                            onChange={(e) => setBroadcastInput(e.target.value)}
                            placeholder="Broadcast command to all terminals..."
                            className="flex-1 bg-slate-900/50 text-white px-3 py-1.5 rounded border border-slate-600 focus:border-gray-500 focus:outline-none text-sm transition-colors"
                        />
                        <button
                            type="submit"
                            className="px-3 py-1.5 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm font-medium transition-all hover:scale-105"
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}

            {/* Settings Panel */}
            {showSettings && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in" onClick={() => setShowSettings(false)}>
                    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-semibold text-white">Terminal Settings</h3>
                            <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Font Size */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Font Size: {themeSettings.fontSize}px
                                </label>
                                <input
                                    type="range"
                                    min="10"
                                    max="20"
                                    value={themeSettings.fontSize}
                                    onChange={(e) => setThemeSettings(prev => ({ ...prev, fontSize: parseInt(e.target.value) }))}
                                    className="w-full accent-gray-500"
                                />
                            </div>

                            {/* Opacity */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Background Opacity: {themeSettings.opacity}%
                                </label>
                                <input
                                    type="range"
                                    min="50"
                                    max="100"
                                    value={themeSettings.opacity}
                                    onChange={(e) => setThemeSettings(prev => ({ ...prev, opacity: parseInt(e.target.value) }))}
                                    className="w-full accent-gray-500"
                                />
                            </div>

                            {/* Color Scheme */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Color Scheme
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {['default', 'dark', 'light', 'ocean'].map(scheme => (
                                        <button
                                            key={scheme}
                                            onClick={() => setThemeSettings(prev => ({ ...prev, colorScheme: scheme as any }))}
                                            className={`px-4 py-2 rounded text-sm font-medium transition-all ${themeSettings.colorScheme === scheme
                                                    ? 'bg-gray-600 text-white scale-105'
                                                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                                }`}
                                        >
                                            {scheme.charAt(0).toUpperCase() + scheme.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Keyboard Shortcuts Info */}
                            <div className="border-t border-slate-700 pt-4">
                                <h4 className="text-sm font-semibold text-white mb-3">Keyboard Shortcuts</h4>
                                <div className="space-y-2 text-xs text-slate-400">
                                    <div className="flex justify-between">
                                        <span>New Connection</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+T</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Close Tab</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+W</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Toggle Grid</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+G</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Fullscreen</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">F11</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Clear Terminal</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+K</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Switch Tab</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+1-9</kbd>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Next Tab</span>
                                        <kbd className="px-2 py-0.5 bg-slate-700 rounded font-mono">Ctrl+Tab</kbd>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default TerminalWorkspace;
