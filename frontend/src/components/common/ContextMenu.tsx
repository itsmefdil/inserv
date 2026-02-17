import { useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
    items: {
        label: string;
        onClick: () => void;
        icon?: React.ReactNode;
        type?: 'default' | 'danger';
    }[];
}

export default function ContextMenu({ x, y, onClose, items }: ContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    return createPortal(
        <div
            ref={menuRef}
            className="fixed z-[9999] bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 w-48 animate-fade-in"
            style={{ top: y, left: x }}
        >
            {items.map((item, index) => (
                <button
                    key={index}
                    onClick={() => { item.onClick(); onClose(); }}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-slate-700/50 transition-colors ${item.type === 'danger' ? 'text-red-400 hover:text-red-300' : 'text-slate-300 hover:text-white'
                        }`}
                >
                    {item.icon && <span className="w-4 h-4">{item.icon}</span>}
                    {item.label}
                </button>
            ))}
        </div>,
        document.body
    );
}
