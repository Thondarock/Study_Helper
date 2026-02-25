import { useMemo } from 'react';

const LEVELS = [
    { min: 0, emoji: '🥚', name: 'Egg', desc: 'Just getting started!' },
    { min: 50, emoji: '🐣', name: 'Hatchling', desc: 'Breaking out of your shell!' },
    { min: 150, emoji: '🐥', name: 'Chick', desc: 'Learning to fly!' },
    { min: 300, emoji: '🐦', name: 'Songbird', desc: 'Finding your rhythm!' },
    { min: 500, emoji: '🦅', name: 'Eagle', desc: 'Soaring high!' },
    { min: 1000, emoji: '🐉', name: 'Dragon', desc: 'Legendary scholar!' },
    { min: 2000, emoji: '⭐', name: 'Star', desc: 'Cosmic intellect!' },
];

const MOODS = {
    happy: { emoji: '😊', label: 'Happy' },
    neutral: { emoji: '😐', label: 'Neutral' },
    sad: { emoji: '😢', label: 'Sad' },
    fire: { emoji: '🔥', label: 'On Fire' },
};

export function getAvatarLevel(xp) {
    let level = LEVELS[0];
    for (const l of LEVELS) {
        if (xp >= l.min) level = l;
    }
    const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
    const progress = nextLevel ? (xp - level.min) / (nextLevel.min - level.min) : 1;
    return { ...level, nextLevel, progress: Math.min(progress, 1), xp };
}

export function getAvatarMood(profile) {
    if (!profile) return MOODS.neutral;
    const streak = profile.streak || 0;
    if (streak >= 5) return MOODS.fire;
    if (streak >= 1) return MOODS.happy;
    if (profile.lastActiveDate && new Date(profile.lastActiveDate).toDateString() !== new Date().toDateString()) return MOODS.sad;
    return MOODS.neutral;
}

export default function StudyAvatar({ profile, size = 'md' }) {
    const xp = profile?.totalXP || 0;
    const level = useMemo(() => getAvatarLevel(xp), [xp]);
    const mood = useMemo(() => getAvatarMood(profile), [profile]);

    const sizes = {
        sm: { avatar: 'text-3xl', container: 'size-14', bar: 'h-1' },
        md: { avatar: 'text-5xl', container: 'size-20', bar: 'h-1.5' },
        lg: { avatar: 'text-7xl', container: 'size-28', bar: 'h-2' },
    };
    const s = sizes[size] || sizes.md;

    return (
        <div className="flex flex-col items-center gap-2">
            <div className={`${s.container} rounded-2xl bg-gradient-to-br from-purple-100 to-cyan-100 flex items-center justify-center relative group`}>
                <span className={`${s.avatar} group-hover:scale-110 transition-transform`}>{level.emoji}</span>
                <span className="absolute -top-1 -right-1 text-sm">{mood.emoji}</span>
            </div>
            {size !== 'sm' && (
                <>
                    <p className="font-black text-sm text-slate-900">{level.name}</p>
                    <div className="w-full max-w-[100px]">
                        <div className={`w-full ${s.bar} bg-slate-200 rounded-full overflow-hidden`}>
                            <div
                                className={`${s.bar} bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full transition-all duration-1000`}
                                style={{ width: `${level.progress * 100}%` }}
                            />
                        </div>
                        {level.nextLevel && (
                            <p className="text-[10px] text-slate-400 text-center mt-0.5 font-medium">
                                {level.nextLevel.min - xp} XP to {level.nextLevel.name}
                            </p>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
