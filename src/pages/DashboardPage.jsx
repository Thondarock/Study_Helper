import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals, getLogs, updateProfile, getQuizResults } from '../services/firestore';
import { calculateStreak, getStreakDays, getXP } from '../services/streakEngine';
import { generateCoachInsights, getAIConfig } from '../services/aiService';
import {
    CheckSquare, CalendarDays, Flame, TrendingUp, Sparkles,
    Clock, CheckCircle, FileEdit, HelpCircle, Loader2, Trophy, Zap, Award, Brain, Target
} from 'lucide-react';
import BadgeGrid, { getEarnedBadges } from '../components/BadgeGrid';
import PDFReportButton from '../components/PDFReportButton';
import { useDarkMode } from '../contexts/DarkModeContext';
import StudyHeatmap from '../components/StudyHeatmap';
import StudyAvatar from '../components/StudyAvatar';
import ChallengesPanel from '../components/ChallengesPanel';
import ShareCard from '../components/ShareCard';
import WeeklyDigest from '../components/WeeklyDigest';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

function QuizChart({ quizResults }) {
    const last10 = [...quizResults].reverse().slice(0, 10).reverse();
    const data = {
        labels: last10.map(q => q.topic?.slice(0, 15) || 'Quiz'),
        datasets: [{
            data: last10.map(q => q.percent),
            backgroundColor: last10.map(q =>
                q.percent >= 80 ? 'rgba(34,197,94,0.7)' :
                    q.percent >= 50 ? 'rgba(249,115,22,0.7)' :
                        'rgba(239,68,68,0.7)'
            ),
            borderRadius: 8,
            barThickness: 28,
        }],
    };
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `${ctx.raw}%` } } },
        scales: {
            y: { min: 0, max: 100, ticks: { callback: v => v + '%', font: { weight: 'bold', size: 10 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
            x: { ticks: { font: { weight: 'bold', size: 9 }, maxRotation: 45 }, grid: { display: false } },
        },
    };
    return <Bar data={data} options={options} />;
}

export default function DashboardPage() {
    const { user, profile, setProfile } = useAuth();
    const { dark } = useDarkMode();
    const [goals, setGoals] = useState([]);
    const [logs, setLogs] = useState([]);
    const [aiInsight, setAiInsight] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState('');
    const [quizResults, setQuizResults] = useState([]);

    useEffect(() => {
        if (!user) return;
        loadData();
        handleStreak();
    }, [user]);

    const loadData = async () => {
        const [g, l, qr] = await Promise.all([getGoals(user.uid), getLogs(user.uid), getQuizResults(user.uid).catch(() => [])]);
        setGoals(g);
        setLogs(l);
        setQuizResults(qr);
    };

    const handleStreak = async () => {
        if (!profile) return;
        const todayCompleted = goals.filter(g => g.status === 'Completed' && g.completedAt && new Date(g.completedAt).toDateString() === new Date().toDateString()).length;
        const { newStreak, lastActiveDate } = calculateStreak(profile.lastActiveDate, profile.streak, todayCompleted);
        if (newStreak !== profile.streak || lastActiveDate !== profile.lastActiveDate) {
            await updateProfile(user.uid, { streak: newStreak, lastActiveDate });
            setProfile(prev => ({ ...prev, streak: newStreak, lastActiveDate }));
        }
    };

    const completedGoals = goals.filter(g => g.status === 'Completed');
    const pendingGoals = goals.filter(g => g.status === 'Pending');
    const todayCompleted = completedGoals.filter(g => g.completedAt && new Date(g.completedAt).toDateString() === new Date().toDateString());
    const totalXP = profile?.totalXP || completedGoals.reduce((sum, g) => sum + getXP(g.difficulty), 0);
    const streakDays = getStreakDays(profile?.streak || 0);

    const handleGenerateInsights = async () => {
        const config = getAIConfig();
        if (!config.activeProvider) {
            setAiError('No AI provider configured. Go to AI Settings to set up your API key.');
            return;
        }
        setAiLoading(true);
        setAiError('');
        try {
            const latestLog = logs[0]?.content || '';
            const result = await generateCoachInsights(completedGoals, latestLog, pendingGoals);
            setAiInsight(result);
        } catch (err) {
            setAiError(err.message);
        } finally {
            setAiLoading(false);
        }
    };

    // Simple markdown renderer for AI output
    const renderMarkdown = (text) => {
        return text.split('\n').map((line, i) => {
            // Headers
            if (line.startsWith('## ')) {
                return <h2 key={i} className="text-lg font-extrabold text-purple-700 mt-4 mb-2">{line.replace('## ', '')}</h2>;
            }
            // Bullet points
            if (line.startsWith('- ')) {
                const content = line.slice(2)
                    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.+?)\*/g, '<em class="text-indigo-600">$1</em>');
                return <li key={i} className="ml-4 mb-1 text-sm text-slate-700" dangerouslySetInnerHTML={{ __html: content }} />;
            }
            // Regular text with bold/italic
            if (line.trim()) {
                const content = line
                    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.+?)\*/g, '<em class="text-indigo-600">$1</em>');
                return <p key={i} className="text-sm text-slate-700 mb-1.5 leading-relaxed" dangerouslySetInnerHTML={{ __html: content }} />;
            }
            return <br key={i} />;
        });
    };

    return (
        <div className="animate-fadeInUp">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10 animate-fadeInUp">
                <div className="flex items-center gap-5">
                    <StudyAvatar profile={{ ...profile, totalXP }} size="md" />
                    <div>
                        <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-2">
                            Welcome back, <span className="gradient-text bg-gradient-to-r from-[#13c8ec] via-blue-500 to-purple-500">{profile?.username || 'Student'}!</span>
                        </h2>
                        <p className="text-slate-500 font-semibold text-xl">Ready to defy gravity today? 🚀</p>
                    </div>
                </div>
            </header>

            {/* Stats Grid — 4 cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
                {/* Pending Tasks */}
                <div className="antigravity-hover bg-white rounded-2xl p-6 relative overflow-hidden group shadow-[var(--shadow-soft)] animate-fadeInUp stagger-1">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <CheckSquare size={64} className="text-[#13c8ec]" />
                    </div>
                    <div className="flex flex-col gap-3 relative z-10">
                        <div className="size-12 rounded-xl gradient-primary flex items-center justify-center text-white shadow-md">
                            <CheckSquare size={20} />
                        </div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Pending Tasks</p>
                        <h3 className="text-4xl font-black text-slate-900">{pendingGoals.length}</h3>
                    </div>
                </div>

                {/* Completed Tasks */}
                <div className="antigravity-hover bg-white rounded-2xl p-6 relative overflow-hidden group shadow-[var(--shadow-soft)] animate-fadeInUp stagger-2">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Trophy size={64} className="text-green-500" />
                    </div>
                    <div className="flex flex-col gap-3 relative z-10">
                        <div className="size-12 rounded-xl gradient-success flex items-center justify-center text-white shadow-md">
                            <Trophy size={20} />
                        </div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Completed</p>
                        <h3 className="text-4xl font-black text-slate-900">{completedGoals.length}</h3>
                    </div>
                </div>

                {/* Today */}
                <div className="antigravity-hover bg-white rounded-2xl p-6 relative overflow-hidden group shadow-[var(--shadow-soft)] animate-fadeInUp stagger-3">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <CalendarDays size={64} className="text-purple-500" />
                    </div>
                    <div className="flex flex-col gap-3 relative z-10">
                        <div className="size-12 rounded-xl gradient-accent flex items-center justify-center text-white shadow-md">
                            <CalendarDays size={20} />
                        </div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Done Today</p>
                        <h3 className="text-4xl font-black text-slate-900">{todayCompleted.length}</h3>
                        {todayCompleted.length >= 2 && (
                            <span className="text-xs text-green-500 font-bold flex items-center gap-1"><TrendingUp size={12} /> Perfect day! 🏆</span>
                        )}
                    </div>
                </div>

                {/* Streak & XP */}
                <div className="antigravity-hover bg-white rounded-2xl p-6 relative overflow-hidden group shadow-[var(--shadow-soft)] animate-fadeInUp stagger-4">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Flame size={64} className="text-orange-500" />
                    </div>
                    <div className="flex flex-col gap-3 relative z-10">
                        <div className="size-12 rounded-xl gradient-fire flex items-center justify-center text-white shadow-md">
                            <Flame size={20} />
                        </div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Streak</p>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-4xl font-black text-slate-900">{profile?.streak || 0}</h3>
                            <span className="text-sm font-bold text-purple-600 flex items-center gap-0.5"><Zap size={14} />{totalXP} XP</span>
                        </div>
                        <div className="flex gap-1">
                            {streakDays.map((d, i) => (
                                <div key={i} className={`size-7 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold shadow-sm ${d.active ? 'bg-gradient-to-br from-green-400 to-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                    {d.label}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Earned Badges — Top Section */}
            {(() => {
                const earned = getEarnedBadges({ ...profile, totalTasksCompleted: completedGoals.length, totalXP });
                return earned.length > 0 ? (
                    <div className="mb-10 animate-fadeInUp">
                        <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                            <Award size={20} className="text-yellow-500" /> Your Badges
                            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">{earned.length} earned</span>
                        </h3>
                        <div className="flex flex-wrap gap-3">
                            {earned.map(b => (
                                <div
                                    key={b.id}
                                    title={b.label + ' — ' + b.desc}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-white bg-gradient-to-br ${b.color} shadow-md hover:scale-105 transition-transform cursor-default`}
                                >
                                    <b.icon size={16} />
                                    <span className="text-sm font-bold">{b.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : null;
            })()}

            {/* AI Coach Panel */}
            <div className="antigravity-hover rounded-2xl p-[1px] bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 mb-10 shadow-[var(--shadow-glow)]">
                <div className={`backdrop-blur-2xl rounded-[1.2rem] p-8 md:p-10 relative overflow-hidden ${dark ? 'bg-slate-900/95' : 'bg-white/95'}`}>
                    <div className="absolute top-0 right-0 -mt-20 -mr-20 size-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 -mb-20 -ml-20 size-64 bg-[#13c8ec]/20 rounded-full blur-3xl pointer-events-none" />

                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-4">
                            <Sparkles size={20} className="text-purple-600 animate-pulse" />
                            <h3 className="text-sm font-bold uppercase tracking-widest gradient-text bg-gradient-to-r from-purple-600 to-pink-600">AI Astral Coach</h3>
                        </div>

                        {aiInsight ? (
                            <div className="ai-output">
                                {renderMarkdown(aiInsight)}
                            </div>
                        ) : aiError ? (
                            <p className="text-red-500 font-medium text-sm">{aiError}</p>
                        ) : (
                            <div>
                                <h2 className={`text-2xl font-extrabold mb-3 ${dark ? 'text-white' : 'text-slate-900'}`}>Get personalized study insights powered by AI.</h2>
                                <p className={`text-sm mb-4 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>Analyzes your completed tasks, journal, and pending goals for a tailored action plan.</p>
                                <div className="flex flex-wrap gap-3">
                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${dark ? 'bg-purple-500/20 text-purple-300' : 'bg-purple-50 text-purple-700'}`}><Brain size={12} /> Smart Analysis</div>
                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${dark ? 'bg-cyan-500/20 text-cyan-300' : 'bg-cyan-50 text-cyan-700'}`}><Target size={12} /> Action Plan</div>
                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${dark ? 'bg-orange-500/20 text-orange-300' : 'bg-orange-50 text-orange-700'}`}><TrendingUp size={12} /> Growth Tips</div>
                                </div>
                            </div>
                        )}

                        <button
                            onClick={handleGenerateInsights}
                            disabled={aiLoading}
                            className="mt-5 h-12 px-7 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold shadow-lg hover:shadow-purple-500/40 hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            {aiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                            {aiLoading ? 'Generating...' : 'Generate Insights'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Daily Summary — Today's Completions with Notes */}
            {todayCompleted.length > 0 && (
                <div className="mb-10">
                    <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                        📋 Today's Summary
                    </h3>
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-[var(--shadow-soft)] overflow-hidden">
                        {todayCompleted.map((goal, i) => (
                            <div key={goal.id} className={`flex items-start gap-4 p-5 ${i > 0 ? 'border-t border-slate-50' : ''}`}>
                                <CheckCircle size={20} className="text-green-500 shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900">{goal.title}</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">{goal.category} • +{getXP(goal.difficulty)} XP</p>
                                    {goal.completionNote && (
                                        <p className="mt-2 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">📝 {goal.completionNote}</p>
                                    )}
                                </div>
                                <span className="text-xs text-slate-400 font-medium shrink-0">
                                    {new Date(goal.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Activity */}
            <div className="mb-10">
                <h3 className="text-xl font-black text-slate-900 mb-4">Recent Activity</h3>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-[var(--shadow-soft)] overflow-hidden">
                    {goals.length === 0 && (
                        <div className="text-center py-12 text-slate-400">
                            <HelpCircle size={48} className="mx-auto mb-4 opacity-50" />
                            <p className="font-medium">No activity yet. Upload a syllabus to get started!</p>
                        </div>
                    )}
                    {goals.slice(0, 8).map((goal, i) => (
                        <div key={goal.id} className={`group flex items-center gap-3 p-4 hover:bg-slate-50 transition-all ${i > 0 ? 'border-t border-slate-50' : ''}`}>
                            <div className={`size-10 rounded-full flex items-center justify-center shrink-0 ${goal.status === 'Completed' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
                                {goal.status === 'Completed' ? <CheckCircle size={18} /> : <FileEdit size={18} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-sm text-slate-900 truncate">{goal.title}</h4>
                                <p className="text-xs text-slate-500">{goal.category || 'General'}</p>
                            </div>
                            <span className="text-xs font-bold text-purple-600">+{getXP(goal.difficulty)} XP</span>
                            <span className="text-xs text-slate-400 hidden md:block">
                                {goal.completedAt ? new Date(goal.completedAt).toLocaleDateString() : 'Pending'}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Study Heatmap */}
            <div className="mb-10 animate-fadeInUp">
                <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">📈 Study Heatmap</h3>
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] overflow-x-auto">
                    <StudyHeatmap goals={goals} compact={false} />
                </div>
            </div>

            {/* Challenges & Quests */}
            <div className="mb-10 animate-fadeInUp">
                <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">🏆 Challenges & Quests</h3>
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)]">
                    <ChallengesPanel profile={{ ...profile, totalXP }} goals={goals} />
                </div>
            </div>

            {/* Weekly Digest */}
            <div className="mb-10 animate-fadeInUp">
                <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">📊 Weekly Digest</h3>
                <WeeklyDigest goals={goals} profile={{ ...profile, totalXP }} />
            </div>

            {/* Quiz Performance */}
            {quizResults.length > 0 && (
                <div className="mb-10 animate-fadeInUp">
                    <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">🧠 Quiz Performance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className={`rounded-2xl p-5 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm text-center`}>
                            <p className="text-3xl font-black text-orange-600">{Math.max(...quizResults.map(q => q.percent))}%</p>
                            <p className="text-xs font-bold text-slate-500 mt-1">Best Score</p>
                        </div>
                        <div className={`rounded-2xl p-5 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm text-center`}>
                            <p className="text-3xl font-black text-indigo-600">{Math.round(quizResults.reduce((a, q) => a + q.percent, 0) / quizResults.length)}%</p>
                            <p className="text-xs font-bold text-slate-500 mt-1">Average Score</p>
                        </div>
                        <div className={`rounded-2xl p-5 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm text-center`}>
                            <p className="text-3xl font-black text-green-600">{quizResults.length}</p>
                            <p className="text-xs font-bold text-slate-500 mt-1">Quizzes Taken</p>
                        </div>
                    </div>

                    {/* Quiz Score Chart */}
                    <div className={`rounded-2xl p-5 border mb-4 ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm`}>
                        <p className="text-xs font-bold text-slate-400 uppercase mb-3">Score History</p>
                        <div style={{ height: '200px' }}>
                            <QuizChart quizResults={quizResults} />
                        </div>
                    </div>

                    {/* Recent Quizzes List */}
                    <div className={`rounded-2xl p-5 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm`}>
                        <p className="text-xs font-bold text-slate-400 uppercase mb-3">Recent Quizzes</p>
                        <div className="flex flex-col gap-2">
                            {quizResults.slice(0, 5).map((q, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                    <div>
                                        <p className="font-bold text-sm text-slate-900">{q.topic}</p>
                                        <p className="text-xs text-slate-500">{q.category} • {new Date(q.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">+{q.xpEarned || 0} XP</span>
                                        <span className={`text-sm font-black ${q.percent >= 80 ? 'text-green-600' : q.percent >= 50 ? 'text-orange-600' : 'text-red-500'}`}>
                                            {q.percent}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* All Badges + Share + PDF — Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
                {/* Full Badge Grid */}
                <div className="lg:col-span-2 animate-fadeInUp">
                    <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">🏅 All Badges</h3>
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] h-full">
                        <BadgeGrid profile={profile} goals={goals} showAll={true} />
                    </div>
                </div>

                {/* Share Card + PDF */}
                <div className="flex flex-col gap-6 animate-fadeInUp">
                    <div>
                        <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">📱 Share Card</h3>
                        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)]">
                            <ShareCard profile={{ ...profile, totalXP, username: profile?.username }} goals={goals} quizResults={quizResults} />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">📄 Report</h3>
                        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] flex flex-col items-center justify-center text-center gap-4">
                            <div className="size-16 rounded-2xl gradient-accent flex items-center justify-center text-white shadow-md">
                                <FileEdit size={28} />
                            </div>
                            <p className="font-bold text-slate-900">Download PDF</p>
                            <p className="text-sm text-slate-500">Stats, badges, tasks</p>
                            <PDFReportButton />
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-20" />
        </div>
    );
}
