import { useMemo } from 'react';
import { Calendar, TrendingUp, Flame, Zap, Trophy, CheckCircle, BookOpen, Target, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { useDarkMode } from '../contexts/DarkModeContext';

export default function WeeklyDigest({ goals = [], profile }) {
    const { dark } = useDarkMode();

    const digest = useMemo(() => {
        const now = new Date();
        const thisWeekStart = new Date(now);
        thisWeekStart.setDate(now.getDate() - now.getDay());
        thisWeekStart.setHours(0, 0, 0, 0);

        const lastWeekStart = new Date(thisWeekStart);
        lastWeekStart.setDate(lastWeekStart.getDate() - 7);

        const thisWeek = goals.filter(g =>
            g.status === 'Completed' && g.completedAt && new Date(g.completedAt) >= thisWeekStart
        );
        const lastWeek = goals.filter(g =>
            g.status === 'Completed' && g.completedAt &&
            new Date(g.completedAt) >= lastWeekStart && new Date(g.completedAt) < thisWeekStart
        );

        // Daily breakdown for this week
        const daily = Array.from({ length: 7 }, (_, i) => {
            const day = new Date(thisWeekStart);
            day.setDate(day.getDate() + i);
            const dayStr = day.toISOString().slice(0, 10);
            return {
                label: day.toLocaleDateString('en', { weekday: 'short' }),
                count: thisWeek.filter(g => g.completedAt?.startsWith(dayStr)).length,
                isToday: day.toDateString() === now.toDateString(),
            };
        });

        const maxDaily = Math.max(...daily.map(d => d.count), 1);

        // Categories this week
        const catCounts = {};
        thisWeek.forEach(g => {
            const cat = g.category || 'General';
            catCounts[cat] = (catCounts[cat] || 0) + 1;
        });
        const topCategories = Object.entries(catCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const change = thisWeek.length - lastWeek.length;

        return { thisWeek, lastWeek, daily, maxDaily, topCategories, change };
    }, [goals]);

    const TrendIcon = digest.change > 0 ? ArrowUp : digest.change < 0 ? ArrowDown : Minus;
    const trendColor = digest.change > 0 ? 'text-green-600' : digest.change < 0 ? 'text-red-500' : 'text-slate-400';

    return (
        <div className={`rounded-2xl border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm overflow-hidden`}>
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-5 text-white">
                <div className="flex items-center gap-2 mb-1">
                    <Calendar size={18} />
                    <h3 className="text-sm font-bold uppercase tracking-widest opacity-80">Weekly Digest</h3>
                </div>
                <p className="text-2xl font-black">{digest.thisWeek.length} topics completed</p>
                <div className="flex items-center gap-1 mt-1">
                    <TrendIcon size={14} />
                    <span className="text-xs font-bold opacity-80">
                        {Math.abs(digest.change)} {digest.change >= 0 ? 'more' : 'fewer'} than last week
                    </span>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {/* Daily Activity Bar Chart */}
                <div>
                    <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <TrendingUp size={14} className="text-indigo-500" /> Daily Activity
                    </h4>
                    <div className="flex items-end gap-2 h-24">
                        {digest.daily.map((d, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                <span className="text-[10px] font-bold text-slate-500">{d.count || ''}</span>
                                <div
                                    className={`w-full rounded-t-lg transition-all ${d.isToday ? 'bg-gradient-to-t from-indigo-500 to-purple-500' : 'bg-slate-200'}`}
                                    style={{ height: `${Math.max(4, (d.count / digest.maxDaily) * 80)}px` }}
                                />
                                <span className={`text-[10px] font-bold ${d.isToday ? 'text-indigo-600' : 'text-slate-400'}`}>{d.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Top Categories */}
                {digest.topCategories.length > 0 && (
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                            <BookOpen size={14} className="text-purple-500" /> Top Categories
                        </h4>
                        <div className="flex flex-col gap-2">
                            {digest.topCategories.map(([cat, count]) => (
                                <div key={cat} className="flex items-center gap-3">
                                    <span className="text-sm font-medium text-slate-700 flex-1 truncate">{cat}</span>
                                    <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-purple-400 to-indigo-500 rounded-full"
                                            style={{ width: `${(count / digest.thisWeek.length) * 100}%` }}
                                        />
                                    </div>
                                    <span className="text-xs font-bold text-slate-500 w-6 text-right">{count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-3 bg-slate-50 rounded-xl">
                        <Zap size={16} className="mx-auto text-purple-500 mb-1" />
                        <p className="text-lg font-black text-slate-900">{profile?.totalXP || 0}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Total XP</p>
                    </div>
                    <div className="text-center p-3 bg-slate-50 rounded-xl">
                        <Flame size={16} className="mx-auto text-orange-500 mb-1" />
                        <p className="text-lg font-black text-slate-900">{profile?.streak || 0}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Streak</p>
                    </div>
                    <div className="text-center p-3 bg-slate-50 rounded-xl">
                        <Trophy size={16} className="mx-auto text-green-500 mb-1" />
                        <p className="text-lg font-black text-slate-900">{goals.filter(g => g.status === 'Completed').length}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">All Done</p>
                    </div>
                </div>

                {/* Empty state */}
                {digest.thisWeek.length === 0 && (
                    <p className="text-center text-sm text-slate-400 py-4">No completions this week yet. Get studying! 📚</p>
                )}
            </div>
        </div>
    );
}
