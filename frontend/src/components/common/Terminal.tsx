import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import 'xterm/css/xterm.css';

interface TerminalProps {
    serverId: number;
    credentialId: number;
    onClose: () => void;
}

export default function Terminal({ serverId, credentialId, onClose }: TerminalProps) {
    const terminalRef = useRef<HTMLDivElement>(null);
    const xtermRef = useRef<XTerm | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
    const [error, setError] = useState<string>('');

    useEffect(() => {
        if (!terminalRef.current) return;

        // Initialize xterm
        const term = new XTerm({
            cursorBlink: true,
            fontSize: 14,
            fontFamily: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
            theme: {
                background: '#0f172a',
                foreground: '#e2e8f0',
                cursor: '#6366f1',
                cursorAccent: '#0f172a',
                selectionBackground: '#334155',
                black: '#1e293b',
                red: '#ef4444',
                green: '#22c55e',
                yellow: '#eab308',
                blue: '#3b82f6',
                magenta: '#a855f7',
                cyan: '#06b6d4',
                white: '#f1f5f9',
                brightBlack: '#475569',
                brightRed: '#f87171',
                brightGreen: '#4ade80',
                brightYellow: '#facc15',
                brightBlue: '#60a5fa',
                brightMagenta: '#c084fc',
                brightCyan: '#22d3ee',
                brightWhite: '#ffffff',
            },
        });

        const fitAddon = new FitAddon();
        const webLinksAddon = new WebLinksAddon();

        term.loadAddon(fitAddon);
        term.loadAddon(webLinksAddon);
        term.open(terminalRef.current);
        fitAddon.fit();

        xtermRef.current = term;
        fitAddonRef.current = fitAddon;

        term.writeln('\x1b[1;34m┌─────────────────────────────────────┐\x1b[0m');
        term.writeln('\x1b[1;34m│\x1b[0m   \x1b[1;32mInserv SSH Terminal\x1b[0m              \x1b[1;34m│\x1b[0m');
        term.writeln('\x1b[1;34m└─────────────────────────────────────┘\x1b[0m');
        term.writeln('');
        term.writeln('\x1b[33mConnecting to server...\x1b[0m');

        // Connect WebSocket
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.hostname}:8080/api/terminal/ssh?server_id=${serverId}&credential_id=${credentialId}`;

        const token = localStorage.getItem('token');
        const ws = new WebSocket(`${wsUrl}&token=${token}`);
        wsRef.current = ws;

        ws.onopen = () => {
            setStatus('connected');
            term.writeln('\x1b[32mConnected!\x1b[0m');
            term.writeln('');
        };

        ws.onmessage = (event) => {
            term.write(event.data);
        };

        ws.onerror = () => {
            setStatus('error');
            setError('Connection failed');
            term.writeln('\x1b[31mConnection error. Please check server credentials.\x1b[0m');
        };

        ws.onclose = (event) => {
            setStatus('disconnected');
            term.writeln('');
            term.writeln(`\x1b[33mConnection closed${event.reason ? ': ' + event.reason : ''}\x1b[0m`);
        };

        // Handle terminal input
        term.onData((data) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(data);
            }
        });

        // Handle resize
        const handleResize = () => {
            if (fitAddonRef.current) {
                fitAddonRef.current.fit();
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({
                        type: 'resize',
                        cols: term.cols,
                        rows: term.rows,
                    }));
                }
            }
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            ws.close();
            term.dispose();
        };
    }, [serverId, credentialId]);

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="w-full max-w-5xl h-[80vh] flex flex-col rounded-2xl overflow-hidden border border-slate-700">
                {/* Terminal Header */}
                <div className="bg-slate-800 px-4 py-3 flex items-center justify-between border-b border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="flex gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500" />
                            <div className="w-3 h-3 rounded-full bg-yellow-500" />
                            <div className="w-3 h-3 rounded-full bg-green-500" />
                        </div>
                        <span className="text-slate-300 text-sm font-medium">SSH Terminal</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${status === 'connected' ? 'bg-green-500/20 text-green-400' :
                                status === 'connecting' ? 'bg-yellow-500/20 text-yellow-400' :
                                    status === 'error' ? 'bg-red-500/20 text-red-400' :
                                        'bg-slate-500/20 text-slate-400'
                            }`}>
                            {status}
                        </span>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-white transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Terminal Body */}
                <div
                    ref={terminalRef}
                    className="flex-1 bg-slate-900 p-2"
                    style={{ minHeight: 0 }}
                />

                {error && (
                    <div className="bg-red-500/10 border-t border-red-500/30 px-4 py-2 text-red-400 text-sm">
                        {error}
                    </div>
                )}
            </div>
        </div>
    );
}
