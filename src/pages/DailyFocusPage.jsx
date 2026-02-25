import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals, updateGoal, addLog, getLogs, assignDailyTasks, addGoal, scheduleReview, getDueReviews, markReviewed } from '../services/firestore';
import { updateProfile } from '../services/firestore';
import { calculateStreak, getXP, getBonusXP, getCelebration, getMotivation } from '../services/streakEngine';
import {
    Flame, Plus, Save, CheckCircle, Lightbulb, Sparkles, Zap, Trophy,
    ChevronRight, FileText, X, PartyPopper, BookOpen, Search, RotateCcw
} from 'lucide-react';
import AppreciationPopup from '../components/AppreciationPopup';
import PomodoroTimer from '../components/PomodoroTimer';

export default function DailyFocusPage() {
    const { user, profile, setProfile } = useAuth();
    const [allGoals, setAllGoals] = useState([]);
    const [dailyTasks, setDailyTasks] = useState([]);
    const [extraTasks, setExtraTasks] = useState([]);
    const [completedToday, setCompletedToday] = useState([]);
    const [journal, setJournal] = useState('');
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');
    const [activeNoteId, setActiveNoteId] = useState(null);
    const [completionNote, setCompletionNote] = useState('');
    const [celebration, setCelebration] = useState('');
    const [showAddExtra, setShowAddExtra] = useState(false);
    const [extraTitle, setExtraTitle] = useState('');
    const [showTopicPicker, setShowTopicPicker] = useState(false);
    const [topicSearch, setTopicSearch] = useState('');
    const [showPopup, setShowPopup] = useState(false);
    const [popupXP, setPopupXP] = useState(0);
    const [dueReviews, setDueReviews] = useState([]);

    const todayStr = new Date().toDateString();

    useEffect(() => {
        if (!user) return;
        loadData();
    }, [user]);

    const loadData = async () => {
        const [goals, logs] = await Promise.all([getGoals(user.uid), getLogs(user.uid)]);
        setAllGoals(goals);
        setDueReviews(getDueReviews(goals));

        // Find today's completed
        const todayCompleted = goals.filter(g => g.status === 'Completed' && g.completedAt && new Date(g.completedAt).toDateString() === todayStr);
        setCompletedToday(todayCompleted);

        // Assign daily tasks (next 2 pending in order)
        const assigned = await assignDailyTasks(user.uid, goals);
        setDailyTasks(assigned.filter(g => g.status !== 'Completed' && !g.isExtra));

        // Find extra tasks added today
        const extras = goals.filter(g => g.isExtra && g.assignedDate === todayStr && g.status !== 'Completed');
        setExtraTasks(extras);

        // Load today's journal
        const todayLog = logs.find(l => l.type === 'journal' && new Date(l.createdAt).toDateString() === todayStr);
        if (todayLog) setJournal(todayLog.content || '');
    };

    const handleStartComplete = (goalId) => {
        setActiveNoteId(goalId);
        setCompletionNote('');
    };

    const handleFinishComplete = async (goal) => {
        const xp = getXP(goal.difficulty);
        const update = {
            status: 'Completed',
            completedAt: new Date().toISOString(),
            completionNote: completionNote,
        };
        await updateGoal(user.uid, goal.id, update);

        const newCompletedCount = completedToday.length + 1;
        const bonusXP = getBonusXP(newCompletedCount);
        const totalXPGained = xp + bonusXP;

        // Update streak
        const { newStreak, lastActiveDate } = calculateStreak(profile?.lastActiveDate, profile?.streak, newCompletedCount);
        await updateProfile(user.uid, {
            streak: newStreak,
            lastActiveDate,
            totalTasksCompleted: (profile?.totalTasksCompleted || 0) + 1,
            totalXP: (profile?.totalXP || 0) + totalXPGained,
        });
        setProfile(prev => ({
            ...prev,
            streak: newStreak,
            lastActiveDate,
            totalTasksCompleted: (prev?.totalTasksCompleted || 0) + 1,
            totalXP: (prev?.totalXP || 0) + totalXPGained,
        }));

        // Celebration
        setCelebration(getCelebration(newCompletedCount) + ` +${totalXPGained} XP`);
        setTimeout(() => setCelebration(''), 4000);

        // Appreciation popup
        setPopupXP(totalXPGained);
        setShowPopup(true);

        // Schedule spaced repetition reviews
        await scheduleReview(user.uid, goal.id, now);

        setActiveNoteId(null);
        setCompletionNote('');
        await loadData();
    };

    const handleAddExtraTask = async () => {
        if (!extraTitle.trim()) return;
        await addGoal(user.uid, {
            title: extraTitle.trim(),
            category: 'Extra',
            note: '',
            difficulty: 'beginner',
            isExtra: true,
            assignedDate: todayStr,
            order: Date.now(),
        });
        setExtraTitle('');
        setShowAddExtra(false);
        await loadData();
    };

    const handlePickExistingTopic = async (goal) => {
        await updateGoal(user.uid, goal.id, { assignedDate: todayStr, isExtra: true });
        setShowTopicPicker(false);
        setTopicSearch('');
        await loadData();
    };

    const pickableTopics = allGoals.filter(g =>
        g.status === 'Pending' &&
        g.assignedDate !== todayStr &&
        (!topicSearch || g.title.toLowerCase().includes(topicSearch.toLowerCase()) || (g.category || '').toLowerCase().includes(topicSearch.toLowerCase()))
    );

    const handleSaveJournal = async () => {
        setSaving(true);
        await addLog(user.uid, { type: 'journal', content: journal });
        setSaving(false);
        setSavedMsg('Saved!');
        setTimeout(() => setSavedMsg(''), 3000);
    };

    const pendingGoals = allGoals.filter(g => g.status === 'Pending');
    const upcoming = pendingGoals.filter(g => g.assignedDate !== todayStr).slice(0, 5);
    const allDailyActive = [...dailyTasks, ...extraTasks];

    const today = new Date();
    const dateStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

    const handlePomodoroComplete = async (sessions) => {
        const xp = 15;
        await updateProfile(user.uid, {
            totalXP: (profile?.totalXP || 0) + xp,
        });
        setProfile(prev => ({ ...prev, totalXP: (prev?.totalXP || 0) + xp }));
        setPopupXP(xp);
        setShowPopup(true);
    };

    const handleMarkReviewed = async (goalId) => {
        await markReviewed(user.uid, goalId);
        await loadData();
    };

    return (
        <div className="max-w-5xl mx-auto">
            {/* Celebration Toast */}
            {celebration && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-bounce">
                    <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-2xl shadow-2xl font-bold text-lg flex items-center gap-3">
                        <PartyPopper size={24} />
                        {celebration}
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <p className="text-[#13c8ec] font-bold text-sm uppercase tracking-wider mb-1">{dateStr}</p>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Today's Focus</h1>
                    <p className="text-slate-500 mt-1">Complete at least 1 task to keep your streak 🔥</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-600 rounded-full font-bold text-sm">
                        <Flame size={18} /> {profile?.streak || 0} Day Streak
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-600 rounded-full font-bold text-sm">
                        <Zap size={18} /> {profile?.totalXP || 0} XP
                    </div>
                </div>
            </div>

            {/* Pomodoro Timer */}
            <div className="mb-8 animate-fadeInUp">
                <PomodoroTimer onComplete={handlePomodoroComplete} />
            </div>

            {/* Progress Bar */}
            <div className="bg-white rounded-2xl p-6 shadow-[var(--shadow-soft)] mb-8">
                <div className="flex justify-between items-center mb-3">
                    <span className="text-sm font-bold text-slate-700">Daily Progress</span>
                    <span className="text-2xl font-black text-slate-900">
                        {completedToday.length}<span className="text-slate-300">/{allDailyActive.length + completedToday.length}</span>
                    </span>
                </div>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${completedToday.length >= 2 ? 'bg-gradient-to-r from-green-400 to-emerald-500' :
                            completedToday.length >= 1 ? 'bg-gradient-to-r from-[#13c8ec] to-blue-400' :
                                'bg-slate-300'
                            }`}
                        style={{ width: `${(allDailyActive.length + completedToday.length) > 0 ? (completedToday.length / (allDailyActive.length + completedToday.length)) * 100 : 0}%` }}
                    />
                </div>
                <div className="flex justify-between mt-2 text-xs font-bold">
                    <span className={completedToday.length >= 1 ? 'text-green-600' : 'text-slate-400'}>1 task = streak safe ✅</span>
                    <span className={completedToday.length >= 2 ? 'text-purple-600' : 'text-slate-400'}>2 tasks = perfect day 🏆</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Tasks */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    {/* Active Tasks */}
                    <div>
                        <h2 className="text-xl font-black text-slate-900 mb-4">📋 Daily Tasks</h2>
                        {dailyTasks.length === 0 && extraTasks.length === 0 && completedToday.length === 0 && (
                            <div className="text-center py-12 bg-white rounded-2xl shadow-sm text-slate-400">
                                <Sparkles size={40} className="mx-auto mb-3 opacity-50" />
                                <p className="font-medium">No tasks assigned. Upload a syllabus first!</p>
                            </div>
                        )}
                        <div className="flex flex-col gap-3">
                            {dailyTasks.map(goal => {
                                const isNoting = activeNoteId === goal.id;
                                const xp = getXP(goal.difficulty);

                                return (
                                    <div key={goal.id} className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
                                        <div className="flex items-center gap-4 px-5 py-4">
                                            <button
                                                onClick={() => handleStartComplete(goal.id)}
                                                className="gamified-checkbox shrink-0"
                                                title="Complete task"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-slate-900">{goal.title}</h4>
                                                <p className="text-xs text-slate-500 mt-0.5">{goal.category || 'General'} • {goal.isExtra ? '⚡ Extra' : 'Daily'}</p>
                                            </div>
                                            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">+{xp} XP</span>
                                        </div>

                                        {/* Completion Note Input */}
                                        {isNoting && (
                                            <div className="px-5 pb-4 border-t border-slate-50 pt-3">
                                                <p className="text-xs font-bold text-slate-600 mb-2 flex items-center gap-1">
                                                    <FileText size={12} /> Write what you learned (optional)
                                                </p>
                                                <textarea
                                                    value={completionNote}
                                                    onChange={(e) => setCompletionNote(e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none text-sm resize-none focus:border-[#13c8ec]"
                                                    rows={2}
                                                    placeholder="e.g., Learned about closures in JavaScript..."
                                                    autoFocus
                                                />
                                                <div className="flex justify-end gap-2 mt-2">
                                                    <button onClick={() => setActiveNoteId(null)} className="px-4 py-1.5 text-sm font-bold text-slate-500 hover:text-slate-700">Cancel</button>
                                                    <button
                                                        onClick={() => handleFinishComplete(goal)}
                                                        className="px-5 py-1.5 bg-green-500 text-white text-sm font-bold rounded-full shadow-sm hover:-translate-y-0.5 transition-all flex items-center gap-1.5"
                                                    >
                                                        <CheckCircle size={14} /> Complete & Earn +{xp} XP
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ===== Extra Tasks Section ===== */}
                    {extraTasks.length > 0 && (
                        <div>
                            <h2 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                                ⚡ Extra Tasks
                                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{extraTasks.length}</span>
                            </h2>
                            <div className="flex flex-col gap-3">
                                {extraTasks.map(goal => {
                                    const isNoting = activeNoteId === goal.id;
                                    const xp = getXP(goal.difficulty);
                                    return (
                                        <div key={goal.id} className="bg-white rounded-xl border border-cyan-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
                                            <div className="flex items-center gap-4 px-5 py-4">
                                                <button
                                                    onClick={() => handleStartComplete(goal.id)}
                                                    className="gamified-checkbox shrink-0"
                                                    title="Complete task"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-bold text-slate-900">{goal.title}</h4>
                                                    <p className="text-xs text-slate-500 mt-0.5">{goal.category || 'General'} • ⚡ Extra</p>
                                                </div>
                                                <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">+{xp} XP</span>
                                            </div>
                                            {isNoting && (
                                                <div className="px-5 py-4 bg-slate-50/80 border-t border-slate-100">
                                                    <textarea
                                                        value={completionNote}
                                                        onChange={(e) => setCompletionNote(e.target.value)}
                                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#13c8ec] outline-none text-sm resize-none"
                                                        rows={2}
                                                        placeholder="What did you learn? (optional)"
                                                        autoFocus
                                                    />
                                                    <div className="flex justify-end gap-2 mt-3">
                                                        <button onClick={() => setActiveNoteId(null)} className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700">
                                                            <X size={14} className="inline mr-1" /> Cancel
                                                        </button>
                                                        <button
                                                            onClick={() => handleFinishComplete(goal)}
                                                            className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-bold rounded-full shadow-md flex items-center gap-1.5"
                                                        >
                                                            <CheckCircle size={14} /> Complete & Earn +{xp} XP
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button
                            onClick={() => { setShowTopicPicker(!showTopicPicker); setShowAddExtra(false); }}
                            className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all ${showTopicPicker ? 'bg-[#13c8ec] text-white shadow-md' : 'bg-white border-2 border-dashed border-slate-200 text-slate-500 hover:border-[#13c8ec]/50 hover:text-[#13c8ec]'}`}
                        >
                            <BookOpen size={16} /> Pick from Syllabus
                        </button>
                        <button
                            onClick={() => { setShowAddExtra(!showAddExtra); setShowTopicPicker(false); }}
                            className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all ${showAddExtra ? 'bg-[#13c8ec] text-white shadow-md' : 'bg-white border-2 border-dashed border-slate-200 text-slate-500 hover:border-[#13c8ec]/50 hover:text-[#13c8ec]'}`}
                        >
                            <Plus size={16} /> Custom Task
                        </button>
                    </div>

                    {/* Topic Picker from existing syllabus */}
                    {showTopicPicker && (
                        <div className="bg-white rounded-xl border border-slate-100 shadow-md overflow-hidden">
                            <div className="p-3 border-b border-slate-50">
                                <div className="relative">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={topicSearch}
                                        onChange={(e) => setTopicSearch(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 outline-none text-sm focus:border-[#13c8ec]"
                                        placeholder="Search your topics..."
                                        autoFocus
                                    />
                                </div>
                            </div>
                            <div className="max-h-60 overflow-y-auto">
                                {pickableTopics.length === 0 && (
                                    <p className="text-center py-6 text-sm text-slate-400">No pending topics available</p>
                                )}
                                {pickableTopics.slice(0, 15).map(g => (
                                    <button
                                        key={g.id}
                                        onClick={() => handlePickExistingTopic(g)}
                                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#13c8ec]/5 text-left transition-colors border-b border-slate-50 last:border-0"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-slate-900 truncate">{g.title}</p>
                                            <p className="text-xs text-slate-500">{g.category || 'General'}</p>
                                        </div>
                                        <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">+{getXP(g.difficulty)} XP</span>
                                        <Plus size={14} className="text-[#13c8ec] shrink-0" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Custom task form */}
                    {showAddExtra && (
                        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3">
                            <input
                                value={extraTitle}
                                onChange={(e) => setExtraTitle(e.target.value)}
                                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 outline-none text-sm font-medium focus:border-[#13c8ec]"
                                placeholder="Custom task title..."
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleAddExtraTask()}
                            />
                            <button onClick={handleAddExtraTask} className="px-4 py-2 bg-[#13c8ec] text-white text-sm font-bold rounded-full">Add</button>
                            <button onClick={() => setShowAddExtra(false)} className="p-2 text-slate-400 hover:text-slate-600"><X size={16} /></button>
                        </div>
                    )}

                    {/* Completed Today */}
                    {completedToday.length > 0 && (
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <Trophy size={20} className="text-green-500" /> Completed Today
                                <span className="text-sm font-medium text-slate-400">({completedToday.length})</span>
                            </h2>
                            <div className="flex flex-col gap-2">
                                {completedToday.map(goal => (
                                    <div key={goal.id} className="flex items-center gap-4 px-5 py-3 bg-green-50 rounded-xl border border-green-100">
                                        <CheckCircle size={20} className="text-green-500 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-green-800 line-through opacity-70">{goal.title}</h4>
                                            {goal.completionNote && (
                                                <p className="text-xs text-green-600 mt-0.5 truncate">📝 {goal.completionNote}</p>
                                            )}
                                        </div>
                                        <span className="text-xs font-bold text-green-600">+{getXP(goal.difficulty)} XP</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column: Sidebar */}
                <div className="flex flex-col gap-6">
                    {/* Journal */}
                    <div className="bg-white rounded-2xl shadow-[var(--shadow-soft)] flex flex-col overflow-hidden border border-slate-100">
                        <div className="p-5 border-b border-slate-50">
                            <h3 className="font-bold text-slate-900">📓 Daily Journal</h3>
                        </div>
                        <textarea
                            className="flex-1 w-full p-5 bg-transparent border-0 focus:ring-0 text-slate-700 resize-none text-sm leading-relaxed placeholder-slate-400 font-medium outline-none min-h-[120px]"
                            placeholder="What did you learn today?"
                            value={journal}
                            onChange={(e) => setJournal(e.target.value)}
                        />
                        <div className="p-4 bg-white flex items-center justify-between border-t border-slate-50">
                            <span className="text-xs text-green-500 font-medium">{savedMsg}</span>
                            <button
                                onClick={handleSaveJournal}
                                disabled={saving}
                                className="bg-[#13c8ec] text-white px-5 py-2 rounded-full font-bold text-xs shadow-md hover:-translate-y-0.5 transition-all flex items-center gap-1.5"
                            >
                                <Save size={12} /> {saving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>

                    {/* Upcoming Tasks Preview */}
                    {upcoming.length > 0 && (
                        <div className="bg-white rounded-2xl p-5 shadow-[var(--shadow-soft)] border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                                <ChevronRight size={16} className="text-[#13c8ec]" /> Upcoming Topics
                            </h3>
                            <div className="flex flex-col gap-2">
                                {upcoming.map((g, i) => (
                                    <div key={g.id} className="flex items-center gap-3 text-sm">
                                        <span className="text-xs font-bold text-slate-400 w-5">{i + 1}.</span>
                                        <span className="text-slate-700 font-medium truncate">{g.title}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Motivation */}
                    <div className="p-5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl text-white shadow-lg">
                        <div className="flex items-start gap-3">
                            <Lightbulb size={20} className="shrink-0 mt-0.5" />
                            <p className="font-medium text-sm text-white/90 italic">{getMotivation()}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-20" />

            {/* Spaced Repetition Reviews */}
            {dueReviews.length > 0 && (
                <div className="mb-8 animate-fadeInUp">
                    <h3 className="text-2xl font-black text-slate-900 mb-4 flex items-center gap-2">
                        <RotateCcw size={20} className="text-indigo-600" /> Due for Review
                    </h3>
                    <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100">
                        <p className="text-xs text-indigo-600 font-bold mb-3">Spaced repetition: review these completed topics to strengthen retention</p>
                        {dueReviews.map(goal => (
                            <div key={goal.id} className="flex items-center gap-3 p-3 bg-white rounded-xl mb-2 border border-indigo-50">
                                <BookOpen size={16} className="text-indigo-500 shrink-0" />
                                <div className="flex-1">
                                    <span className="font-bold text-sm text-slate-900">{goal.title}</span>
                                    <span className="text-xs text-slate-500 ml-2">{goal.category || 'General'}</span>
                                </div>
                                <button
                                    onClick={() => handleMarkReviewed(goal.id)}
                                    className="px-4 py-1.5 bg-indigo-500 text-white text-xs font-bold rounded-full hover:bg-indigo-600 transition-colors"
                                >
                                    ✅ Reviewed
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Appreciation Popup */}
            <AppreciationPopup
                show={showPopup}
                onClose={() => setShowPopup(false)}
                xpEarned={popupXP}
                streakDays={profile?.streak || 0}
            />
        </div>
    );
}
