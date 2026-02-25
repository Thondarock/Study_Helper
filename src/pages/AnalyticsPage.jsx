import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals, getLogs } from '../services/firestore';
import { getXP } from '../services/streakEngine';
import {
    Bar, Line, Doughnut
} from 'react-chartjs-2';
import {
    Chart as ChartJS, CategoryScale, LinearScale, BarElement,
    PointElement, LineElement, ArcElement, Tooltip, Legend, Filler
} from 'chart.js';
import { BarChart3, TrendingUp, Calendar, Zap, Target, Flame } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

export default function AnalyticsPage() {
    const { user, profile } = useAuth();
    const [goals, setGoals] = useState([]);
    const [logs, setLogs] = useState([]);
    const [range, setRange] = useState('week');

    useEffect(() => {
        if (!user) return;
        Promise.all([getGoals(user.uid), getLogs(user.uid)]).then(([g, l]) => {
            setGoals(g);
            setLogs(l);
        });
    }, [user]);

    const completed = goals.filter(g => g.status === 'Completed' && g.completedAt);

    // Build daily data for last 7 or 30 days
    const days = range === 'week' ? 7 : 30;
    const labels = [];
    const taskData = [];
    const xpData = [];

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const ds = d.toDateString();
        const short = d.toLocaleDateString('en', { weekday: 'short', day: 'numeric' });
        labels.push(short);

        const dayCompleted = completed.filter(g => new Date(g.completedAt).toDateString() === ds);
        taskData.push(dayCompleted.length);
        xpData.push(dayCompleted.reduce((sum, g) => sum + getXP(g.difficulty), 0));
    }

    // Category breakdown
    const categories = {};
    completed.forEach(g => {
        const cat = g.category || 'General';
        categories[cat] = (categories[cat] || 0) + 1;
    });
    const catLabels = Object.keys(categories);
    const catData = Object.values(categories);
    const catColors = ['#13c8ec', '#7c5dfa', '#22c55e', '#f97316', '#ef4444', '#ec4899', '#06b6d4', '#8b5cf6'];

    const chartOpts = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { display: false }, ticks: { font: { weight: 'bold', size: 10 } } },
            y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { font: { weight: 'bold', size: 10 } }, beginAtZero: true },
        },
    };

    const totalTasks = completed.length;
    const totalXP = completed.reduce((sum, g) => sum + getXP(g.difficulty), 0);
    const avgPerDay = days > 0 ? (totalTasks / days).toFixed(1) : 0;

    return (
        <div className="max-w-6xl mx-auto animate-fadeInUp">
            <div className="mb-10">
                <h1 className="text-5xl font-black tracking-tight text-slate-900 mb-2">📊 Analytics</h1>
                <p className="text-slate-500 text-lg font-semibold">Track your study performance over time.</p>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                    { label: 'Total Tasks', value: totalTasks, icon: Target, color: 'text-[#13c8ec]', bg: 'bg-cyan-50' },
                    { label: 'Total XP', value: totalXP, icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50' },
                    { label: 'Avg/Day', value: avgPerDay, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
                    { label: 'Streak', value: profile?.streak || 0, icon: Flame, color: 'text-orange-600', bg: 'bg-orange-50' },
                ].map((s, i) => (
                    <div key={i} className={`${s.bg} rounded-2xl p-5 animate-fadeInUp stagger-${i + 1}`}>
                        <s.icon size={20} className={s.color} />
                        <p className="text-xs font-bold text-slate-500 uppercase mt-2">{s.label}</p>
                        <h3 className="text-3xl font-black text-slate-900">{s.value}</h3>
                    </div>
                ))}
            </div>

            {/* Range Toggle */}
            <div className="flex items-center gap-3 mb-6">
                <Calendar size={16} className="text-slate-400" />
                <div className="bg-white p-1 rounded-full shadow-sm border border-slate-100 flex">
                    {['week', 'month'].map(r => (
                        <button
                            key={r}
                            onClick={() => setRange(r)}
                            className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${range === r ? 'bg-[#13c8ec] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            {r === 'week' ? 'Last 7 Days' : 'Last 30 Days'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Tasks Chart */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)]">
                    <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                        <BarChart3 size={18} className="text-[#13c8ec]" /> Tasks Completed
                    </h3>
                    <div className="h-64">
                        <Bar data={{
                            labels,
                            datasets: [{
                                data: taskData,
                                backgroundColor: 'rgba(19, 200, 236, 0.6)',
                                borderColor: '#13c8ec',
                                borderWidth: 2,
                                borderRadius: 8,
                            }]
                        }} options={chartOpts} />
                    </div>
                </div>

                {/* XP Chart */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)]">
                    <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                        <TrendingUp size={18} className="text-purple-600" /> XP Earned
                    </h3>
                    <div className="h-64">
                        <Line data={{
                            labels,
                            datasets: [{
                                data: xpData,
                                borderColor: '#7c5dfa',
                                backgroundColor: 'rgba(124, 93, 250, 0.1)',
                                borderWidth: 3,
                                fill: true,
                                tension: 0.4,
                                pointBackgroundColor: '#7c5dfa',
                                pointRadius: 4,
                            }]
                        }} options={chartOpts} />
                    </div>
                </div>
            </div>

            {/* Category Breakdown */}
            {catLabels.length > 0 && (
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] mb-8">
                    <h3 className="text-lg font-black text-slate-900 mb-4">📚 Category Breakdown</h3>
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        <div className="w-48 h-48">
                            <Doughnut data={{
                                labels: catLabels,
                                datasets: [{
                                    data: catData,
                                    backgroundColor: catColors.slice(0, catLabels.length),
                                    borderWidth: 0,
                                }]
                            }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {catLabels.map((c, i) => (
                                <div key={c} className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl">
                                    <div className="size-3 rounded-full" style={{ background: catColors[i % catColors.length] }} />
                                    <span className="text-sm font-bold text-slate-700">{c}</span>
                                    <span className="text-xs text-slate-500">{catData[i]}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="h-20" />
        </div>
    );
}
