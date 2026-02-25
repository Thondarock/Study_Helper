import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDarkMode } from '../contexts/DarkModeContext';
import {
    LayoutDashboard, Target, Trophy, BookOpen, Settings, Sparkles,
    Menu, X, LogOut, GraduationCap, BarChart3, Users, Moon, Sun, Brain, Swords, Map, HelpCircle
} from 'lucide-react';

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/focus', icon: Target, label: 'Daily Focus' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
    { to: '/syllabus', icon: BookOpen, label: 'My Syllabus' },
    { to: '/groups', icon: Users, label: 'Study Groups' },
    { to: '/flashcards', icon: Brain, label: 'Flashcards' },
    { to: '/quiz', icon: HelpCircle, label: 'AI Quiz' },
    { to: '/knowledge-map', icon: Map, label: 'Knowledge Map' },
    { to: '/ai-settings', icon: Sparkles, label: 'AI Engine' },
    { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function AppLayout() {
    const { user, profile, logout } = useAuth();
    const { dark, toggle } = useDarkMode();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className={`flex h-screen w-full overflow-hidden ${dark ? 'bg-[#0a0f1a]' : 'bg-[#f0f5ff]'}`}>
            {/* Mobile overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`
                fixed lg:static z-40 h-full w-80 p-6 ${dark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-100'} border-r
                flex flex-col shadow-[var(--shadow-soft)]
                transition-transform duration-300 lg:translate-x-0
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                {/* Logo */}
                <div className="flex items-center gap-4 px-2 mb-8">
                    <div className="relative flex items-center justify-center size-12 bg-gradient-to-br from-[#13c8ec] to-blue-500 rounded-2xl shadow-[var(--shadow-float)] text-white">
                        <GraduationCap size={28} />
                    </div>
                    <div className="flex flex-col">
                        <h1 className={`text-xl font-black tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>StudyFloat</h1>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">AI Tracker</p>
                    </div>
                    <button className="ml-auto lg:hidden text-slate-400" onClick={() => setSidebarOpen(false)}>
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 flex flex-col gap-1.5 overflow-y-auto pr-1 scrollbar-thin">
                    {navItems.map(item => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            onClick={() => setSidebarOpen(false)}
                            className={({ isActive }) => `
                                flex items-center gap-4 px-6 py-3.5 rounded-2xl transition-all duration-300 group shrink-0
                                ${isActive
                                    ? 'bg-gradient-to-r from-[#13c8ec] to-[#38bdf8] text-white shadow-[0_4px_15px_rgba(19,200,236,0.4)]'
                                    : `${dark ? 'text-slate-300 hover:bg-slate-800 hover:text-[#13c8ec]' : 'text-slate-900 hover:bg-slate-50 hover:text-[#13c8ec]'}`
                                }
                            `}
                        >
                            <item.icon size={18} className="group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-extrabold tracking-wide">{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* Dark Mode Toggle */}
                <button
                    onClick={toggle}
                    className={`flex items-center gap-3 px-6 py-3 rounded-2xl mb-3 transition-all font-bold text-sm shrink-0 ${dark ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                    {dark ? <Sun size={16} /> : <Moon size={16} />}
                    {dark ? 'Light Mode' : 'Dark Mode'}
                </button>

                {/* User Profile */}
                <div className={`mt-auto pt-4 border-t shrink-0 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center gap-3 p-3 rounded-2xl">
                        <div className="relative">
                            {(profile?.photoURL || user?.photoURL) ? (
                                <img src={profile?.photoURL || user?.photoURL} alt="Avatar" className="size-10 rounded-full object-cover border-2 border-white shadow-sm" />
                            ) : (
                                <div className="size-10 rounded-full bg-gradient-to-br from-[#13c8ec] to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                                    {profile?.username?.[0]?.toUpperCase() || 'U'}
                                </div>
                            )}
                            <div className="absolute bottom-0 right-0 size-3 bg-green-400 border-2 border-white rounded-full" />
                        </div>
                        <div className="flex flex-col">
                            <span className={`text-sm font-black ${dark ? 'text-white' : 'text-slate-900'}`}>{profile?.username || user?.displayName || 'User'}</span>
                            <span className="text-xs text-slate-500 font-bold">{profile?.streak || 0} day streak • {profile?.totalXP || 0} XP</span>
                        </div>
                        <button onClick={logout} className="ml-auto text-slate-400 hover:text-red-500 transition-colors" title="Logout">
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className={`flex-1 h-full overflow-y-auto overflow-x-hidden relative scroll-smooth ${dark ? 'bg-[#0a0f1a]' : ''}`}>
                {/* Decorative gradient */}
                <div className={`fixed top-0 left-0 w-full h-96 ${dark ? 'bg-gradient-to-b from-[#111827] to-transparent' : 'bg-gradient-to-b from-white to-transparent'} pointer-events-none z-0`} />

                <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 lg:px-12 lg:py-10">
                    {/* Mobile Header */}
                    <div className="lg:hidden flex justify-between items-center mb-8">
                        <div className="flex items-center gap-3">
                            <div className="size-10 bg-gradient-to-br from-[#13c8ec] to-blue-500 rounded-xl flex items-center justify-center text-white shadow-[var(--shadow-float)]">
                                <GraduationCap size={20} />
                            </div>
                            <span className={`font-black text-lg ${dark ? 'text-white' : 'text-slate-900'}`}>StudyFloat</span>
                        </div>
                        <button className="p-2 text-slate-600" onClick={() => setSidebarOpen(true)}>
                            <Menu size={24} />
                        </button>
                    </div>

                    <Outlet />
                </div>
            </main>
        </div>
    );
}
