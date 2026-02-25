import { useMemo } from 'react';
import { useDarkMode } from '../contexts/DarkModeContext';

export default function StudyHeatmap({ goals = [], compact = false }) {
    const { dark } = useDarkMode();

    const heatmapData = useMemo(() => {
        const today = new Date();
        const days = compact ? 120 : 365;
        const map = {};

        // Count completions per day
        goals.forEach(g => {
            if (g.status === 'Completed' && g.completedAt) {
                const dateKey = new Date(g.completedAt).toISOString().slice(0, 10);
                map[dateKey] = (map[dateKey] || 0) + 1;
            }
        });

        // Build day array
        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toISOString().slice(0, 10);
            result.push({
                date: key,
                count: map[key] || 0,
                day: d.getDay(),
                month: d.getMonth(),
                label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            });
        }
        return result;
    }, [goals, compact]);

    const getColor = (count) => {
        if (count === 0) return dark ? 'bg-slate-800' : 'bg-slate-100';
        if (count === 1) return 'bg-green-300';
        if (count === 2) return 'bg-green-400';
        if (count === 3) return 'bg-green-500';
        return 'bg-green-600';
    };

    // Group into weeks (columns)
    const weeks = [];
    let currentWeek = [];
    // Pad start to align with day of week
    const firstDay = heatmapData[0]?.day || 0;
    for (let i = 0; i < firstDay; i++) {
        currentWeek.push(null);
    }
    heatmapData.forEach((d) => {
        currentWeek.push(d);
        if (d.day === 6) {
            weeks.push(currentWeek);
            currentWeek = [];
        }
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);

    // Get month labels
    const monthLabels = [];
    let lastMonth = -1;
    weeks.forEach((week, wi) => {
        const validDay = week.find(d => d !== null);
        if (validDay && validDay.month !== lastMonth) {
            lastMonth = validDay.month;
            monthLabels.push({ index: wi, label: new Date(validDay.date).toLocaleDateString('en-US', { month: 'short' }) });
        }
    });

    const totalThisYear = heatmapData.reduce((s, d) => s + d.count, 0);
    const longestStreak = (() => {
        let max = 0, cur = 0;
        heatmapData.forEach(d => {
            if (d.count > 0) { cur++; max = Math.max(max, cur); }
            else cur = 0;
        });
        return max;
    })();

    const cellSize = compact ? 10 : 12;
    const gap = 2;

    return (
        <div>
            {!compact && (
                <div className="flex items-center gap-6 mb-4">
                    <div>
                        <span className="text-2xl font-black text-slate-900">{totalThisYear}</span>
                        <span className="text-sm text-slate-500 ml-1.5 font-medium">tasks completed</span>
                    </div>
                    <div>
                        <span className="text-2xl font-black text-slate-900">{longestStreak}</span>
                        <span className="text-sm text-slate-500 ml-1.5 font-medium">longest streak</span>
                    </div>
                </div>
            )}

            {/* Month labels */}
            <div className="relative" style={{ paddingLeft: compact ? 0 : 28 }}>
                {!compact && (
                    <div className="flex mb-1" style={{ gap }}>
                        {monthLabels.map(m => (
                            <span
                                key={m.index}
                                className="text-[10px] font-bold text-slate-400"
                                style={{ position: 'absolute', left: 28 + m.index * (cellSize + gap) }}
                            >
                                {m.label}
                            </span>
                        ))}
                    </div>
                )}

                <div className={`flex ${compact ? '' : 'mt-5'}`} style={{ gap }}>
                    {/* Day labels */}
                    {!compact && (
                        <div className="flex flex-col justify-between shrink-0 mr-1" style={{ gap, width: 20 }}>
                            {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((l, i) => (
                                <span key={i} className="text-[9px] font-bold text-slate-400" style={{ height: cellSize, lineHeight: `${cellSize}px` }}>{l}</span>
                            ))}
                        </div>
                    )}

                    {/* Grid */}
                    <div className="flex overflow-x-auto" style={{ gap }}>
                        {weeks.map((week, wi) => (
                            <div key={wi} className="flex flex-col" style={{ gap }}>
                                {week.map((day, di) => (
                                    day ? (
                                        <div
                                            key={di}
                                            title={`${day.label}: ${day.count} task${day.count !== 1 ? 's' : ''}`}
                                            className={`rounded-sm ${getColor(day.count)} hover:ring-1 hover:ring-slate-400 transition-all cursor-default`}
                                            style={{ width: cellSize, height: cellSize }}
                                        />
                                    ) : (
                                        <div key={di} style={{ width: cellSize, height: cellSize }} />
                                    )
                                ))}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Legend */}
                {!compact && (
                    <div className="flex items-center justify-end gap-1.5 mt-3">
                        <span className="text-[10px] text-slate-400 font-medium mr-1">Less</span>
                        {[0, 1, 2, 3, 4].map(n => (
                            <div key={n} className={`rounded-sm ${getColor(n)}`} style={{ width: cellSize, height: cellSize }} />
                        ))}
                        <span className="text-[10px] text-slate-400 font-medium ml-1">More</span>
                    </div>
                )}
            </div>
        </div>
    );
}
