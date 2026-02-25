import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getAllProfiles, resetMyStats } from '../services/firestore';
import { Flame, Globe, Users, GraduationCap, Crown, Zap, RotateCcw } from 'lucide-react';
import { getEarnedBadges } from '../components/BadgeGrid';

export default function LeaderboardPage() {
    const { user, setProfile } = useAuth();
    const [profiles, setProfiles] = useState([]);
    const [sortBy, setSortBy] = useState('xp');
    const [confirmReset, setConfirmReset] = useState(false);
    const [resetting, setResetting] = useState(false);

    useEffect(() => {
        loadProfiles();
    }, []);

    const loadProfiles = async () => {
        const all = await getAllProfiles();
        setProfiles(all);
    };

    const handleReset = async () => {
        if (!confirmReset) {
            setConfirmReset(true);
            return;
        }
        setResetting(true);
        await resetMyStats(user.uid);
        setProfile(prev => ({ ...prev, streak: 0, totalXP: 0, totalTasksCompleted: 0, lastActiveDate: null }));
        setConfirmReset(false);
        setResetting(false);
        await loadProfiles();
    };

    // Sort by XP (primary) then by streak (secondary)
    const sorted = [...profiles].sort((a, b) => {
        if (sortBy === 'xp') {
            const xpDiff = (b.totalXP || 0) - (a.totalXP || 0);
            return xpDiff !== 0 ? xpDiff : (b.streak || 0) - (a.streak || 0);
        }
        const streakDiff = (b.streak || 0) - (a.streak || 0);
        return streakDiff !== 0 ? streakDiff : (b.totalXP || 0) - (a.totalXP || 0);
    });

    return (
        <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2 text-slate-900">Leaderboard</h1>
                    <p className="text-slate-500 font-medium text-lg">Compete, learn, and rise to the top.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleReset}
                        className={`px-4 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1.5 ${confirmReset ? 'bg-red-500 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200'}`}
                    >
                        <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} />
                        {confirmReset ? 'Click again to confirm' : 'Reset My Stats'}
                    </button>
                    <div className="bg-white p-1.5 rounded-full shadow-lg border border-slate-100 flex">
                        <button
                            onClick={() => setSortBy('xp')}
                            className={`px-5 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1.5 ${sortBy === 'xp' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Zap size={14} /> By XP
                        </button>
                        <button
                            onClick={() => setSortBy('streak')}
                            className={`px-5 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1.5 ${sortBy === 'streak' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Flame size={14} /> By Streak
                        </button>
                    </div>
                </div>
            </div>

            {/* Leaderboard Table */}
            <div className="bg-white rounded-[2rem] shadow-[var(--shadow-antigravity)] overflow-hidden border border-slate-100 mb-20">
                {/* Header */}
                <div className="grid grid-cols-12 gap-4 px-6 py-5 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <div className="col-span-1 text-center">Rank</div>
                    <div className="col-span-5">Student</div>
                    <div className="col-span-2 text-center">Tasks</div>
                    <div className="col-span-2 text-center">XP</div>
                    <div className="col-span-2 text-center">Streak</div>
                </div>

                {sorted.length === 0 && (
                    <div className="py-16 text-center text-slate-400">
                        <Users size={48} className="mx-auto mb-4 opacity-50" />
                        <p className="font-medium">No users yet. Be the first!</p>
                    </div>
                )}

                {sorted.map((p, idx) => {
                    const rank = idx + 1;
                    const isMe = p.uid === user?.uid;
                    const isTop3 = rank <= 3;
                    const rankBg = ['bg-yellow-100 text-yellow-600', 'bg-slate-100 text-slate-600', 'bg-orange-100 text-orange-700'];

                    return (
                        <div
                            key={p.uid || idx}
                            className={`grid grid-cols-12 gap-4 px-6 py-4 items-center border-b border-slate-50 transition-colors ${isMe ? 'bg-[#13c8ec]/5 border-l-4 border-l-[#13c8ec]' : 'hover:bg-slate-50'
                                }`}
                        >
                            <div className="col-span-1 flex justify-center">
                                {isTop3 ? (
                                    <div className={`w-8 h-8 flex items-center justify-center ${rankBg[rank - 1]} rounded-full font-bold text-sm`}>
                                        {rank === 1 ? <Crown size={14} /> : rank}
                                    </div>
                                ) : (
                                    <span className="font-bold text-sm text-slate-400">{rank}</span>
                                )}
                            </div>

                            <div className="col-span-5 flex items-center gap-3">
                                {p.photoURL ? (
                                    <img src={p.photoURL} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#13c8ec] to-blue-500 flex items-center justify-center text-white font-bold">
                                        {p.username?.[0]?.toUpperCase() || '?'}
                                    </div>
                                )}
                                <div>
                                    <span className="font-bold text-slate-900">{isMe ? 'You' : p.username || p.displayName || 'Anonymous'}</span>
                                    {isMe && <span className="block text-[10px] text-[#13c8ec] font-bold uppercase">That's you!</span>}
                                    {/* Badge icons */}
                                    {(() => {
                                        const badges = getEarnedBadges(p);
                                        return badges.length > 0 ? (
                                            <div className="flex items-center gap-1 mt-1 flex-wrap">
                                                {badges.map(b => (
                                                    <div
                                                        key={b.id}
                                                        title={b.label + ' — ' + b.desc}
                                                        className={`size-5 rounded-md flex items-center justify-center text-white bg-gradient-to-br ${b.color}`}
                                                    >
                                                        <b.icon size={10} />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : null;
                                    })()}
                                </div>
                            </div>

                            <div className="col-span-2 text-center font-bold text-slate-700">{p.totalTasksCompleted || 0}</div>

                            <div className="col-span-2 text-center">
                                <span className="font-bold text-purple-600 flex items-center justify-center gap-0.5">
                                    <Zap size={12} /> {p.totalXP || 0}
                                </span>
                            </div>

                            <div className="col-span-2 flex justify-center">
                                <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold ${(p.streak || 0) > 0 ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'text-slate-400'
                                    }`}>
                                    <Flame size={14} className={(p.streak || 0) > 0 ? 'text-orange-500' : 'text-slate-300'} />
                                    {p.streak || 0}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
