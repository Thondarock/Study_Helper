import { useRef, useState } from 'react';
import { Download, Sparkles, Flame, Trophy, Zap, Award } from 'lucide-react';
import { useDarkMode } from '../contexts/DarkModeContext';
import { getAvatarLevel } from './StudyAvatar';
import { getEarnedBadges } from './BadgeGrid';

export default function ShareCard({ profile, goals = [], quizResults = [] }) {
    const cardRef = useRef(null);
    const [generating, setGenerating] = useState(false);
    const { dark } = useDarkMode();

    const totalXP = profile?.totalXP || 0;
    const streak = profile?.streak || 0;
    const completed = goals.filter(g => g.status === 'Completed').length;
    const level = getAvatarLevel(totalXP);
    const username = profile?.username || 'Student';
    const photoURL = profile?.photoURL || null;
    const earnedBadges = getEarnedBadges(
        { ...profile, totalTasksCompleted: completed, totalXP },
        goals
    );
    const bestQuiz = quizResults.length > 0 ? Math.max(...quizResults.map(q => q.percent)) : 0;

    const handleDownload = async () => {
        if (!cardRef.current) return;
        setGenerating(true);
        try {
            const { default: html2canvas } = await import('html2canvas');
            const canvas = await html2canvas(cardRef.current, {
                scale: 2,
                backgroundColor: '#4c1d95',
                useCORS: true,
                allowTaint: true,
                logging: false,
                removeContainer: true,
            });
            const link = document.createElement('a');
            link.download = `studyfloat-${username}-stats.png`;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (e) {
            console.error('Share card generation failed:', e);
            // Fallback: try without CORS
            try {
                const { default: html2canvas } = await import('html2canvas');
                const canvas = await html2canvas(cardRef.current, {
                    scale: 2,
                    backgroundColor: '#4c1d95',
                    useCORS: false,
                    logging: false,
                });
                const a = document.createElement('a');
                a.download = `studyfloat-${username}-stats.png`;
                a.href = canvas.toDataURL('image/png');
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } catch (e2) {
                alert('Download failed. Try right-clicking the card and saving as image.');
            }
        } finally {
            setGenerating(false);
        }
    };

    // Use inline styles for html2canvas compatibility
    const cardBg = {
        background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 40%, #06b6d4 100%)',
        borderRadius: '16px',
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
        maxWidth: '420px',
        margin: '0 auto',
    };

    const orbStyle1 = {
        position: 'absolute', top: '-40px', right: '-30px',
        width: '180px', height: '180px',
        background: 'rgba(244, 114, 182, 0.2)',
        borderRadius: '50%', filter: 'blur(40px)',
    };

    const orbStyle2 = {
        position: 'absolute', bottom: '-30px', left: '-20px',
        width: '160px', height: '160px',
        background: 'rgba(103, 232, 249, 0.25)',
        borderRadius: '50%', filter: 'blur(40px)',
    };

    const glassBox = {
        background: 'rgba(255,255,255,0.12)',
        borderRadius: '12px',
        padding: '12px',
        textAlign: 'center',
    };

    const badgePill = {
        background: 'rgba(255,255,255,0.15)',
        borderRadius: '8px',
        padding: '4px 8px',
        fontSize: '10px',
        fontWeight: '700',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        color: 'white',
    };

    return (
        <div>
            {/* The Card — using inline styles for html2canvas */}
            <div ref={cardRef} style={cardBg}>
                <div style={orbStyle1} />
                <div style={orbStyle2} />

                <div style={{ position: 'relative', zIndex: 10, padding: '24px', color: 'white' }}>
                    {/* Top row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Sparkles size={12} color="white" />
                            </div>
                            <span style={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '3px', opacity: 0.8 }}>StudyFloat</span>
                        </div>
                        <div style={{ ...badgePill, background: 'rgba(255,255,255,0.15)' }}>
                            <span style={{ fontSize: '14px' }}>{level.emoji}</span>
                            <span style={{ fontSize: '10px' }}>{level.name}</span>
                        </div>
                    </div>

                    {/* Profile */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                        {photoURL ? (
                            <img
                                src={photoURL}
                                alt=""
                                style={{ width: '60px', height: '60px', borderRadius: '14px', objectFit: 'cover', border: '3px solid rgba(255,255,255,0.3)' }}
                                crossOrigin="anonymous"
                            />
                        ) : (
                            <div style={{
                                width: '60px', height: '60px', borderRadius: '14px',
                                background: 'linear-gradient(135deg, rgba(255,255,255,0.3), rgba(255,255,255,0.1))',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '24px', fontWeight: '900', border: '3px solid rgba(255,255,255,0.2)',
                            }}>
                                {username[0]?.toUpperCase() || '?'}
                            </div>
                        )}
                        <div>
                            <h2 style={{ fontSize: '22px', fontWeight: '900', lineHeight: 1.2, margin: 0 }}>{username}</h2>
                            <p style={{ fontSize: '11px', fontWeight: '700', opacity: 0.6, margin: '4px 0 0' }}>Level {Math.floor(totalXP / 100) + 1}</p>
                        </div>
                    </div>

                    {/* Stats */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                        <div style={glassBox}>
                            <Zap size={14} color="#fde047" style={{ margin: '0 auto 4px' }} />
                            <p style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>{totalXP}</p>
                            <p style={{ fontSize: '9px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.6, margin: 0 }}>XP</p>
                        </div>
                        <div style={glassBox}>
                            <Flame size={14} color="#fdba74" style={{ margin: '0 auto 4px' }} />
                            <p style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>{streak}</p>
                            <p style={{ fontSize: '9px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.6, margin: 0 }}>Streak</p>
                        </div>
                        <div style={glassBox}>
                            <Trophy size={14} color="#6ee7b7" style={{ margin: '0 auto 4px' }} />
                            <p style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>{completed}</p>
                            <p style={{ fontSize: '9px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.6, margin: 0 }}>Done</p>
                        </div>
                    </div>

                    {/* Badges */}
                    {earnedBadges.length > 0 && (
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                                <Award size={10} color="white" style={{ opacity: 0.6 }} />
                                <span style={{ fontSize: '9px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', opacity: 0.6 }}>Badges Earned</span>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {earnedBadges.slice(0, 6).map(b => (
                                    <span key={b.id} style={badgePill}>
                                        {b.label}
                                    </span>
                                ))}
                                {earnedBadges.length > 6 && (
                                    <span style={{ ...badgePill, opacity: 0.7 }}>
                                        +{earnedBadges.length - 6} more
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Quiz Master */}
                    {bestQuiz >= 90 && (
                        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', ...badgePill, background: 'rgba(255,255,255,0.15)', padding: '6px 12px' }}>
                            <span style={{ fontSize: '14px' }}>🧠</span>
                            <span style={{ fontSize: '10px', fontWeight: '700' }}>Quiz Master • Best: {bestQuiz}%</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Download Button */}
            <div className="flex justify-center mt-4">
                <button
                    onClick={handleDownload}
                    disabled={generating}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-sm shadow-lg hover:scale-105 transition-all disabled:opacity-50"
                >
                    <Download size={16} />
                    {generating ? 'Generating...' : 'Download as PNG'}
                </button>
            </div>
        </div>
    );
}
