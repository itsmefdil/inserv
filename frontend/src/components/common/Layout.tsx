import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { authService } from '../../services/auth';
import SSHPage from '../../pages/SSHPage';

const navItems = [
    { path: '/', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { path: '/servers', label: 'Servers', icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01' },
    { path: '/services', label: 'Services', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
    { path: '/ssh', label: 'SSH Terminal', icon: 'M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
];

export default function Layout() {
    const location = useLocation();
    const [sidebarMinimized, setSidebarMinimized] = useState(false);

    const handleLogout = () => {
        authService.logout();
    };

    return (
        <div className="min-h-screen flex">
            {/* Sidebar */}
            <aside
                className={`
                    glass border-r border-slate-700/50 flex flex-col
                    transition-all duration-300 ease-in-out
                    ${sidebarMinimized ? 'w-14 p-2' : 'w-56 p-3'}
                `}
            >
                {/* Logo & Toggle */}
                <div className={`flex items-center mb-4 ${sidebarMinimized ? 'justify-center' : 'justify-between'}`}>
                    <Link to="/" className="flex items-center gap-2">
                        <img src="/logo.svg" alt="Inserv" className={`rounded ${sidebarMinimized ? 'w-8 h-8' : 'w-7 h-7'}`} />
                        {!sidebarMinimized && (
                            <span className="text-lg font-bold ">InServ</span>
                        )}
                    </Link>
                    {!sidebarMinimized && (
                        <button
                            onClick={() => setSidebarMinimized(!sidebarMinimized)}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors"
                            title="Collapse sidebar"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                            </svg>
                        </button>
                    )}
                </div>

                {/* Expand button when minimized */}
                {sidebarMinimized && (
                    <button
                        onClick={() => setSidebarMinimized(false)}
                        className="w-full p-1.5 mb-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors flex justify-center"
                        title="Expand sidebar"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                    </button>
                )}

                <nav className="flex-1 space-y-1">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`
                                flex items-center gap-3 rounded-lg transition-colors duration-200 border
                                ${sidebarMinimized ? 'justify-center px-2 py-2' : 'px-3 py-2.5'}
                                ${location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))
                                    ? 'bg-slate-700/50 text-white border-slate-600'
                                    : 'text-slate-400 hover:bg-slate-700/50 hover:text-white border-transparent'
                                }
                            `}
                            title={sidebarMinimized ? item.label : undefined}
                        >
                            <svg className={`shrink-0 ${sidebarMinimized ? 'w-4 h-4' : 'w-5 h-5'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                            </svg>
                            {!sidebarMinimized && <span className="text-sm">{item.label}</span>}
                        </Link>
                    ))}
                </nav>

                <button
                    onClick={handleLogout}
                    className={`
                        flex items-center gap-3 rounded-lg text-slate-400 border border-transparent
                        hover:bg-red-600/20 hover:text-red-400 transition-colors duration-200
                        ${sidebarMinimized ? 'justify-center px-2 py-2' : 'px-3 py-2.5'}
                    `}
                    title={sidebarMinimized ? 'Logout' : undefined}
                >
                    <svg className={`shrink-0 ${sidebarMinimized ? 'w-4 h-4' : 'w-5 h-5'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    {!sidebarMinimized && <span className="text-sm">Logout</span>}
                </button>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-6 overflow-y-auto overflow-x-hidden">
                <div className={location.pathname === '/ssh' ? 'hidden' : 'block'}>
                    <Outlet />
                </div>
                {/* Persistent SSH Page - always mounted but hidden when not active */}
                <div className={`h-full ${location.pathname === '/ssh' ? 'block' : 'hidden'}`}>
                    <SSHPage />
                </div>
            </main>
        </div>
    );
}
