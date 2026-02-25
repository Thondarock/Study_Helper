import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals } from '../services/firestore';
import { useDarkMode } from '../contexts/DarkModeContext';
import { Map, ZoomIn, ZoomOut, Maximize2, CheckCircle, Clock, BookOpen } from 'lucide-react';

const CATEGORY_COLORS = [
    '#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444',
    '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#3b82f6',
];

export default function KnowledgeMapPage() {
    const { user } = useAuth();
    const { dark } = useDarkMode();
    const [goals, setGoals] = useState([]);
    const [zoom, setZoom] = useState(1);
    const [selectedCat, setSelectedCat] = useState(null);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!user) return;
        getGoals(user.uid).then(setGoals);
    }, [user]);

    const categories = useMemo(() => {
        const cats = {};
        goals.forEach(g => {
            const cat = g.category || 'General';
            if (!cats[cat]) cats[cat] = { name: cat, topics: [], completed: 0, total: 0 };
            cats[cat].topics.push(g);
            cats[cat].total++;
            if (g.status === 'Completed') cats[cat].completed++;
        });
        return Object.values(cats);
    }, [goals]);

    const totalCompleted = goals.filter(g => g.status === 'Completed').length;
    const totalTopics = goals.length;
    const overallProgress = totalTopics > 0 ? Math.round((totalCompleted / totalTopics) * 100) : 0;

    // Layout: center node + category nodes around it
    const centerX = 400;
    const centerY = 300;
    const radius = 200 * zoom;

    return (
        <div className="animate-fadeInUp max-w-6xl mx-auto">
            <header className="mb-8 flex items-center justify-between">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
                        <Map size={32} className="text-indigo-500" /> Knowledge Map
                    </h2>
                    <p className="text-slate-500 font-medium">Visual overview of your learning journey across all categories.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="size-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50"><ZoomOut size={16} /></button>
                    <span className="text-xs font-bold text-slate-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
                    <button onClick={() => setZoom(z => Math.min(1.5, z + 0.1))} className="size-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50"><ZoomIn size={16} /></button>
                    <button onClick={() => setZoom(1)} className="size-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50"><Maximize2 size={16} /></button>
                </div>
            </header>

            {/* Overall progress bar */}
            <div className={`rounded-2xl p-5 mb-8 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm`}>
                <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-900">Overall Mastery</span>
                    <span className="text-sm font-black text-indigo-600">{overallProgress}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
                </div>
                <p className="text-xs text-slate-500 mt-2 font-medium">{totalCompleted} of {totalTopics} topics completed across {categories.length} categories</p>
            </div>

            {/* Interactive Map */}
            <div ref={containerRef} className={`rounded-2xl border overflow-hidden relative ${dark ? 'bg-slate-900 border-slate-700' : 'bg-gradient-to-br from-slate-50 to-white border-slate-100'}`} style={{ height: '600px' }}>
                <svg width="100%" height="100%" viewBox="0 0 800 600">
                    {/* Connection lines */}
                    {categories.map((cat, i) => {
                        const angle = (2 * Math.PI * i) / categories.length - Math.PI / 2;
                        const x = centerX + radius * Math.cos(angle);
                        const y = centerY + radius * Math.sin(angle);
                        return (
                            <line
                                key={`line-${i}`}
                                x1={centerX} y1={centerY}
                                x2={x} y2={y}
                                stroke={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                                strokeWidth="2"
                                strokeDasharray="6 4"
                                opacity="0.3"
                            />
                        );
                    })}

                    {/* Center node */}
                    <g>
                        <circle cx={centerX} cy={centerY} r={50 * zoom} fill="url(#centerGrad)" className="drop-shadow-lg" />
                        <text x={centerX} y={centerY - 8} textAnchor="middle" fill="white" fontSize={12 * zoom} fontWeight="900">YOUR</text>
                        <text x={centerX} y={centerY + 10} textAnchor="middle" fill="white" fontSize={12 * zoom} fontWeight="900">KNOWLEDGE</text>
                        <text x={centerX} y={centerY + 28} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize={10 * zoom} fontWeight="700">{overallProgress}%</text>
                    </g>

                    {/* Category nodes */}
                    {categories.map((cat, i) => {
                        const angle = (2 * Math.PI * i) / categories.length - Math.PI / 2;
                        const x = centerX + radius * Math.cos(angle);
                        const y = centerY + radius * Math.sin(angle);
                        const progress = cat.total > 0 ? cat.completed / cat.total : 0;
                        const nodeRadius = (25 + progress * 20) * zoom;
                        const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
                        const isSelected = selectedCat === cat.name;

                        return (
                            <g key={cat.name} onClick={() => setSelectedCat(isSelected ? null : cat.name)} className="cursor-pointer">
                                {/* Outer progress ring */}
                                <circle cx={x} cy={y} r={nodeRadius + 4} fill="none" stroke={color} strokeWidth="3" opacity="0.2" />
                                <circle
                                    cx={x} cy={y} r={nodeRadius + 4}
                                    fill="none" stroke={color} strokeWidth="3"
                                    strokeDasharray={`${progress * 2 * Math.PI * (nodeRadius + 4)} ${2 * Math.PI * (nodeRadius + 4)}`}
                                    strokeLinecap="round"
                                    transform={`rotate(-90 ${x} ${y})`}
                                />
                                {/* Node */}
                                <circle cx={x} cy={y} r={nodeRadius} fill={color} opacity={isSelected ? 1 : 0.85} className="transition-all duration-300 hover:opacity-100" />
                                {/* Label */}
                                <text x={x} y={y - 4} textAnchor="middle" fill="white" fontSize={Math.max(8, 10 * zoom)} fontWeight="800">
                                    {cat.name.length > 12 ? cat.name.slice(0, 12) + '…' : cat.name}
                                </text>
                                <text x={x} y={y + 10} textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize={Math.max(7, 9 * zoom)} fontWeight="600">
                                    {cat.completed}/{cat.total}
                                </text>
                            </g>
                        );
                    })}

                    <defs>
                        <radialGradient id="centerGrad" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#818cf8" />
                            <stop offset="100%" stopColor="#6366f1" />
                        </radialGradient>
                    </defs>
                </svg>
            </div>

            {/* Selected Category Detail */}
            {selectedCat && (() => {
                const cat = categories.find(c => c.name === selectedCat);
                if (!cat) return null;
                return (
                    <div className={`mt-6 rounded-2xl p-6 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm animate-fadeInUp`}>
                        <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                            <BookOpen size={18} /> {cat.name}
                            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{cat.completed}/{cat.total} done</span>
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {cat.topics.map(t => (
                                <div key={t.id} className={`flex items-center gap-3 p-3 rounded-xl ${t.status === 'Completed' ? 'bg-green-50' : 'bg-slate-50'}`}>
                                    {t.status === 'Completed'
                                        ? <CheckCircle size={16} className="text-green-500 shrink-0" />
                                        : <Clock size={16} className="text-slate-400 shrink-0" />
                                    }
                                    <span className={`text-sm font-medium ${t.status === 'Completed' ? 'text-green-700 line-through' : 'text-slate-700'}`}>{t.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })()}

            <div className="h-20" />
        </div>
    );
}
