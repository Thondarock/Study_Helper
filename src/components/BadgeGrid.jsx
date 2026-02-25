import { Flame, Zap, BookOpen, CheckCircle, Target, Crown, Star, Trophy, Rocket } from 'lucide-react';

const BADGES = [
    { id: 'first_topic', label: 'First Topic', desc: 'Upload your first topic', icon: BookOpen, color: 'from-cyan-400 to-blue-500', check: (p, g) => g.length > 0 },
    { id: 'five_complete', label: '5 Completed', desc: 'Complete 5 tasks', icon: CheckCircle, color: 'from-green-400 to-emerald-500', check: (p) => (p?.totalTasksCompleted || 0) >= 5 },
    { id: 'ten_complete', label: '10 Completed', desc: 'Complete 10 tasks', icon: Target, color: 'from-blue-400 to-indigo-500', check: (p) => (p?.totalTasksCompleted || 0) >= 10 },
    { id: 'twenty_five', label: '25 Completed', desc: 'Complete 25 tasks', icon: Trophy, color: 'from-purple-400 to-violet-500', check: (p) => (p?.totalTasksCompleted || 0) >= 25 },
    { id: 'fifty_complete', label: '50 Completed', desc: 'Half century!', icon: Crown, color: 'from-yellow-400 to-orange-500', check: (p) => (p?.totalTasksCompleted || 0) >= 50 },
    { id: 'streak_3', label: '3-Day Streak', desc: 'Maintain a 3-day streak', icon: Flame, color: 'from-orange-400 to-red-500', check: (p) => (p?.streak || 0) >= 3 },
    { id: 'streak_7', label: '7-Day Streak', desc: 'A full week of studying!', icon: Flame, color: 'from-red-500 to-pink-500', check: (p) => (p?.streak || 0) >= 7 },
    { id: 'streak_30', label: '30-Day Streak', desc: 'Legendary dedication!', icon: Star, color: 'from-amber-400 to-yellow-600', check: (p) => (p?.streak || 0) >= 30 },
    { id: 'xp_100', label: '100 XP Club', desc: 'Earn 100 XP', icon: Zap, color: 'from-indigo-400 to-purple-500', check: (p) => (p?.totalXP || 0) >= 100 },
    { id: 'xp_500', label: '500 XP Pro', desc: 'Earn 500 XP', icon: Zap, color: 'from-purple-500 to-pink-500', check: (p) => (p?.totalXP || 0) >= 500 },
    { id: 'xp_1000', label: '1000 XP Legend', desc: 'Earn 1000 XP', icon: Rocket, color: 'from-pink-500 to-red-600', check: (p) => (p?.totalXP || 0) >= 1000 },
];

export function getEarnedBadges(profile, goals = []) {
    return BADGES.filter(b => b.check(profile, goals));
}

export function getAllBadges() {
    return BADGES;
}

export default function BadgeGrid({ profile, goals = [], showAll = false }) {
    const earned = getEarnedBadges(profile, goals);
    const badges = showAll ? BADGES : earned;

    if (badges.length === 0) {
        return (
            <p className="text-sm text-slate-400 text-center py-4">
                Complete tasks to earn your first badge! 🏅
            </p>
        );
    }

    return (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {badges.map(badge => {
                const isEarned = earned.some(e => e.id === badge.id);
                return (
                    <div
                        key={badge.id}
                        className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${isEarned
                                ? 'bg-white border-slate-100 shadow-[var(--shadow-soft)] antigravity-card'
                                : 'bg-slate-50 border-slate-100 opacity-40 grayscale'
                            }`}
                        title={badge.desc}
                    >
                        <div className={`size-12 rounded-xl flex items-center justify-center text-white shadow-md ${isEarned ? `bg-gradient-to-br ${badge.color}` : 'bg-slate-300'}`}>
                            <badge.icon size={22} />
                        </div>
                        <span className="text-xs font-bold text-slate-900 text-center leading-tight">{badge.label}</span>
                    </div>
                );
            })}
        </div>
    );
}
