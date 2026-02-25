import { useState, useMemo } from 'react';
import { Trophy, Target, Flame, BookOpen, Zap, Clock, CheckCircle } from 'lucide-react';
import { useDarkMode } from '../contexts/DarkModeContext';

const CHALLENGE_TEMPLATES = [
    { id: 'complete5', icon: BookOpen, label: 'Topic Crusher', desc: 'Complete 5 topics this week', target: 5, type: 'weekly_completions', color: 'from-green-500 to-emerald-600', xpReward: 50 },
    { id: 'streak3', icon: Flame, label: 'Streak Starter', desc: 'Maintain a 3-day streak', target: 3, type: 'streak', color: 'from-orange-500 to-red-500', xpReward: 30 },
    { id: 'streak7', icon: Flame, label: 'Week Warrior', desc: 'Maintain a 7-day streak', target: 7, type: 'streak', color: 'from-red-500 to-pink-600', xpReward: 75 },
    { id: 'complete10', icon: Trophy, label: 'Grinder', desc: 'Complete 10 topics this week', target: 10, type: 'weekly_completions', color: 'from-purple-500 to-indigo-600', xpReward: 100 },
    { id: 'pomodoro3', icon: Clock, label: 'Focus Master', desc: 'Do 3 Pomodoro sessions today', target: 3, type: 'pomodoro_today', color: 'from-blue-500 to-cyan-500', xpReward: 40 },
    { id: 'xp200', icon: Zap, label: 'XP Hunter', desc: 'Earn 200 total XP', target: 200, type: 'total_xp', color: 'from-yellow-500 to-orange-500', xpReward: 50 },
];

function getChallengeProgress(challenge, profile, goals) {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    switch (challenge.type) {
        case 'weekly_completions': {
            const thisWeek = goals.filter(g =>
                g.status === 'Completed' && g.completedAt && new Date(g.completedAt) >= weekStart
            ).length;
            return Math.min(thisWeek, challenge.target);
        }
        case 'streak':
            return Math.min(profile?.streak || 0, challenge.target);
        case 'total_xp':
            return Math.min(profile?.totalXP || 0, challenge.target);
        case 'pomodoro_today':
            return 0; // Updated externally
        default:
            return 0;
    }
}

export default function ChallengesPanel({ profile, goals = [] }) {
    const { dark } = useDarkMode();

    const challenges = useMemo(() => {
        return CHALLENGE_TEMPLATES.map(c => {
            const progress = getChallengeProgress(c, profile, goals);
            const completed = progress >= c.target;
            return { ...c, progress, completed };
        });
    }, [profile, goals]);

    const active = challenges.filter(c => !c.completed);
    const done = challenges.filter(c => c.completed);

    return (
        <div>
            {active.length > 0 && (
                <div className="flex flex-col gap-3">
                    {active.slice(0, 4).map(c => (
                        <div key={c.id} className={`rounded-xl p-4 border ${dark ? 'bg-slate-800/50 border-slate-700' : 'bg-white border-slate-100'} shadow-sm`}>
                            <div className="flex items-center gap-3 mb-2">
                                <div className={`size-9 rounded-lg bg-gradient-to-br ${c.color} flex items-center justify-center text-white shadow-sm`}>
                                    <c.icon size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-sm text-slate-900">{c.label}</h4>
                                    <p className="text-xs text-slate-500">{c.desc}</p>
                                </div>
                                <span className="text-xs font-bold text-purple-600">+{c.xpReward} XP</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full bg-gradient-to-r ${c.color} rounded-full transition-all duration-700`}
                                        style={{ width: `${(c.progress / c.target) * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs font-bold text-slate-500">{c.progress}/{c.target}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {done.length > 0 && (
                <div className="mt-4">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">✅ Completed</p>
                    <div className="flex flex-wrap gap-2">
                        {done.map(c => (
                            <div key={c.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white bg-gradient-to-r ${c.color} shadow-sm`}>
                                <CheckCircle size={12} /> {c.label}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {active.length === 0 && done.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">Complete tasks to unlock challenges!</p>
            )}
        </div>
    );
}
