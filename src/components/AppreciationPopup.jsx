import { useEffect, useState } from 'react';
import { Sparkles, Star, Trophy, Rocket, Heart } from 'lucide-react';

const MESSAGES = [
    { icon: '🚀', title: "You're Unstoppable!", subtitle: 'Keep this energy going!' },
    { icon: '⭐', title: 'Star Performance!', subtitle: 'Your dedication is paying off.' },
    { icon: '🔥', title: "On Fire!", subtitle: "Nothing can stop you now!" },
    { icon: '💎', title: 'Pure Brilliance!', subtitle: 'You just leveled up!' },
    { icon: '🏆', title: 'Champion Mindset!', subtitle: 'Winners never quit.' },
    { icon: '🎯', title: 'Bullseye!', subtitle: 'Laser-focused and crushing it.' },
    { icon: '💪', title: 'Beast Mode!', subtitle: 'Your future self thanks you.' },
    { icon: '🌟', title: 'Shine Bright!', subtitle: 'The world needs your talent.' },
];

export default function AppreciationPopup({ show, onClose, xpEarned = 0, streakDays = 0 }) {
    const [visible, setVisible] = useState(false);
    const [msg, setMsg] = useState(MESSAGES[0]);

    useEffect(() => {
        if (show) {
            setMsg(MESSAGES[Math.floor(Math.random() * MESSAGES.length)]);
            setVisible(true);
            const timer = setTimeout(() => {
                setVisible(false);
                setTimeout(onClose, 300);
            }, 3500);
            return () => clearTimeout(timer);
        } else {
            setVisible(false);
        }
    }, [show]);

    if (!show && !visible) return null;

    return (
        <>
            <div className="appreciation-overlay" onClick={onClose} />
            <div className={`appreciation-popup transition-all duration-300 ${visible ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}>
                <div className="bg-white rounded-3xl shadow-2xl p-10 text-center max-w-sm mx-auto border border-slate-100 relative overflow-hidden">
                    {/* Gradient background glow */}
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-50 via-pink-50 to-white pointer-events-none" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-60 h-60 bg-gradient-to-b from-[#13c8ec]/20 to-transparent rounded-full blur-3xl pointer-events-none" />

                    <div className="relative z-10">
                        {/* Emoji */}
                        <div className="text-7xl mb-4 animate-bounce">{msg.icon}</div>

                        {/* Title */}
                        <h2 className="text-3xl font-black text-slate-900 mb-2">{msg.title}</h2>
                        <p className="text-slate-500 font-medium text-lg">{msg.subtitle}</p>

                        {/* XP Badge */}
                        {xpEarned > 0 && (
                            <div className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-full font-bold text-lg shadow-lg animate-pulse-glow">
                                <Sparkles size={20} /> +{xpEarned} XP Earned!
                            </div>
                        )}

                        {/* Streak Badge */}
                        {streakDays > 0 && (
                            <div className="mt-3 inline-flex items-center gap-2 px-5 py-2 bg-orange-100 text-orange-600 rounded-full font-bold text-sm">
                                🔥 {streakDays} Day Streak!
                            </div>
                        )}

                        {/* Close hint */}
                        <p className="mt-6 text-xs text-slate-400">Auto-closing...</p>
                    </div>
                </div>
            </div>
        </>
    );
}
