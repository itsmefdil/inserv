import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import 'xterm/css/xterm.css';

interface TerminalTabProps {
    serverId: number;
    credentialId: number;
}

export interface TerminalTabRef {
    sendCommand: (command: string) => void;
    triggerResize: () => void;
}

const TerminalTab = forwardRef<TerminalTabRef, TerminalTabProps>(({ serverId, credentialId }, ref) => {
    const terminalRef = useRef<HTMLDivElement>(null);
    const xtermRef = useRef<XTerm | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');

    // Safe fit that checks all conditions
    const safeFit = useCallback(() => {
        const term = xtermRef.current;
        const fitAddon = fitAddonRef.current;
        const container = terminalRef.current;

        if (!term || !fitAddon || !container) return;
        if (!term.element) return;
        if (container.clientWidth === 0 || container.clientHeight === 0) return;
        if (container.offsetParent === null) return;

        try {
            fitAddon.fit();
        } catch {
            // Silently ignore
        }
    }, []);

    // Expose sendCommand and triggerResize methods to parent
    useImperativeHandle(ref, () => ({
        sendCommand: (command: string) => {
            const ws = wsRef.current;
            if (ws && ws.readyState === WebSocket.OPEN) {
                ws.send(command);
            }
        },
        triggerResize: () => {
            safeFit();
            // Send resize to server after fit
            const term = xtermRef.current;
            const ws = wsRef.current;
            if (ws?.readyState === WebSocket.OPEN && term) {
                setTimeout(() => {
                    try {
                        ws.send(JSON.stringify({
                            type: 'resize',
                            cols: term.cols,
                            rows: term.rows,
                        }));
                    } catch {
                        // Ignore
                    }
                }, 50);
            }
        }
    }));

    useEffect(() => {
        if (!terminalRef.current) return;

        const container = terminalRef.current;
        let isCleanedUp = false;
        let ws: WebSocket | null = null;
        let term: XTerm | null = null;
        let fitAddon: FitAddon | null = null;
        let fitTimer: ReturnType<typeof setTimeout>;
        let resizeObserver: ResizeObserver | null = null;
        let hasInitialResize = false;

        // Initialize xterm
        term = new XTerm({
            cursorBlink: true,
            fontSize: 14,
            fontFamily: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
            scrollback: 1000,
            tabStopWidth: 8,
            allowProposedApi: true,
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

        fitAddon = new FitAddon();
        const webLinksAddon = new WebLinksAddon();

        term.loadAddon(fitAddon);
        term.loadAddon(webLinksAddon);

        xtermRef.current = term;
        fitAddonRef.current = fitAddon;

        term.open(container);
        term.writeln('\x1b[33mConnecting to server...\x1b[0m');

        // Local safeFit for this effect
        const doFit = () => {
            if (isCleanedUp || !term || !fitAddon || !container) return;
            if (!term.element) return;
            if (container.clientWidth === 0 || container.clientHeight === 0) return;
            if (container.offsetParent === null) return;
            try {
                fitAddon.fit();
            } catch {
                // Silently ignore
            }
        };

        // Custom key event handler for Ctrl+Shift+C/V
        term.attachCustomKeyEventHandler((arg) => {
            if (arg.ctrlKey && arg.shiftKey && arg.type === 'keydown') {
                // Ignore repeated keydown events (holding the key)
                if (arg.repeat) return false;

                if (arg.code === 'KeyC') {
                    // Prevent default browser behavior (Inspect Element)
                    arg.preventDefault();
                    arg.stopPropagation();

                    const selection = term?.getSelection();
                    if (selection) {
                        navigator.clipboard.writeText(selection);
                        return false;
                    }
                    return false; // Block processing even if no selection
                }

                if (arg.code === 'KeyV') {
                    // Prevent default browser paste (e.g. Paste as Plain Text)
                    arg.preventDefault();
                    arg.stopPropagation();

                    navigator.clipboard.readText().then(text => {
                        if (term && text) {
                            term.paste(text);
                        }
                    });
                    return false;
                }
            }
            return true;
        });

        // Delayed fit after DOM settles
        fitTimer = setTimeout(doFit, 150);

        // Connect WebSocket
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/api/terminal/ssh?server_id=${serverId}&credential_id=${credentialId}`;
        const token = localStorage.getItem('token');
        ws = new WebSocket(`${wsUrl}&token=${token}`);
        wsRef.current = ws;

        ws.onopen = () => {
            if (isCleanedUp) return;
            setStatus('connected');
            term?.writeln('\x1b[32m✓ Connected\x1b[0m');
            setTimeout(() => {
                doFit();
                // Send initial size to server only once
                if (ws?.readyState === WebSocket.OPEN && term && !hasInitialResize) {
                    hasInitialResize = true;
                    try {
                        ws.send(JSON.stringify({
                            type: 'resize',
                            cols: term.cols,
                            rows: term.rows,
                        }));
                    } catch {
                        // Ignore
                    }
                }
            }, 150);
        };

        ws.onmessage = (event) => {
            if (isCleanedUp) return;
            term?.write(event.data);
        };

        ws.onerror = () => {
            if (isCleanedUp) return;
            setStatus('error');
            term?.writeln('\r\n\x1b[31mConnection error. Please check server credentials.\x1b[0m');
        };

        ws.onclose = (event) => {
            if (isCleanedUp) return;
            setStatus('disconnected');
            if (event.code !== 1000 && event.code !== 1001) {
                term?.writeln(`\r\n\x1b[33mConnection closed${event.reason ? ': ' + event.reason : ''}\x1b[0m`);
            }
        };

        // Handle terminal input
        const dataDisposable = term.onData((data) => {
            if (ws?.readyState === WebSocket.OPEN) {
                ws.send(data);
            }
        });

        // Handle resize with debounce
        let resizeTimeout: ReturnType<typeof setTimeout>;
        let lastCols = 0;
        let lastRows = 0;
        const handleResize = () => {
            if (isCleanedUp) return;
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                doFit();
                // Send resize after fit completes, only if size actually changed
                setTimeout(() => {
                    if (ws?.readyState === WebSocket.OPEN && term) {
                        if (term.cols !== lastCols || term.rows !== lastRows) {
                            lastCols = term.cols;
                            lastRows = term.rows;
                            try {
                                ws.send(JSON.stringify({
                                    type: 'resize',
                                    cols: term.cols,
                                    rows: term.rows,
                                }));
                            } catch {
                                // Ignore
                            }
                        }
                    }
                }, 50);
            }, 100);
        };

        window.addEventListener('resize', handleResize);

        // Observe container resize
        resizeObserver = new ResizeObserver(() => {
            if (!isCleanedUp) {
                requestAnimationFrame(doFit);
            }
        });
        resizeObserver.observe(container);

        return () => {
            isCleanedUp = true;
            clearTimeout(fitTimer);
            window.removeEventListener('resize', handleResize);
            resizeObserver?.disconnect();
            dataDisposable?.dispose();

            // Close WebSocket silently
            if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
                ws.onclose = null; // Prevent close handler from running
                ws.onerror = null;
                ws.close(1000);
            }

            // Dispose terminal
            if (term) {
                try {
                    term.dispose();
                } catch {
                    // Ignore disposal errors
                }
            }

            xtermRef.current = null;
            fitAddonRef.current = null;
            wsRef.current = null;
        };
    }, [serverId, credentialId, safeFit]);

    return (
        <div className="h-full flex flex-col bg-slate-900">
            {/* Status bar */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 border-b border-slate-700/50 text-xs">
                <span className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-green-500' :
                    status === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                        status === 'error' ? 'bg-red-500' : 'bg-slate-500'
                    }`} />
                <span className="text-slate-400">
                    {status === 'connected' ? 'Connected' :
                        status === 'connecting' ? 'Connecting...' :
                            status === 'error' ? 'Error' : 'Disconnected'}
                </span>
            </div>

            {/* Terminal */}
            <div
                ref={terminalRef}
                className="flex-1 p-1"
                style={{ minHeight: 0 }}
            />
        </div>
    );
});

export default TerminalTab;
