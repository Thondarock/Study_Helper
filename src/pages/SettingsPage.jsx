import { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals, deleteGoal, resetMyStats, updateProfile, checkUsernameAvailable } from '../services/firestore';
import {
    Settings, Trash2, RotateCcw, AlertTriangle, CheckCircle, Shield,
    Download, Bell, BellRing, Camera, User, Edit3, Save, X, Shuffle, Upload
} from 'lucide-react';
import {
    requestNotificationPermission, getNotificationStatus,
    startStudyReminders, stopStudyReminders, sendStreakWarning
} from '../services/notificationService';

const RANDOM_AVATARS = [
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Luna',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Max',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Chloe',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Oscar',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Bella',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Milo',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Leo',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Ruby',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Ivy',
];

export default function SettingsPage() {
    const { user, profile, setProfile } = useAuth();
    const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [message, setMessage] = useState('');
    const [notifEnabled, setNotifEnabled] = useState(getNotificationStatus() === 'granted');
    const [reminderOn, setReminderOn] = useState(false);

    // Profile edit state
    const [editingUsername, setEditingUsername] = useState(false);
    const [newUsername, setNewUsername] = useState(profile?.username || '');
    const [usernameError, setUsernameError] = useState('');
    const [savingUsername, setSavingUsername] = useState(false);

    const [editingName, setEditingName] = useState(false);
    const [newDisplayName, setNewDisplayName] = useState(profile?.displayName || '');
    const [savingName, setSavingName] = useState(false);

    const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
    const [showAvatarPicker, setShowAvatarPicker] = useState(false);
    const fileInputRef = useRef(null);

    const showMessage = (msg) => {
        setMessage(msg);
        setTimeout(() => setMessage(''), 4000);
    };

    const handleDeleteAllTopics = async () => {
        if (!confirmDeleteAll) { setConfirmDeleteAll(true); return; }
        setDeleting(true);
        const goals = await getGoals(user.uid);
        await Promise.all(goals.map(g => deleteGoal(user.uid, g.id)));
        setDeleting(false);
        setConfirmDeleteAll(false);
        showMessage('✅ All topics deleted!');
    };

    const handleResetStats = async () => {
        if (!confirmReset) { setConfirmReset(true); return; }
        setResetting(true);
        await resetMyStats(user.uid);
        setProfile(prev => ({ ...prev, streak: 0, totalXP: 0, totalTasksCompleted: 0, lastActiveDate: null }));
        setResetting(false);
        setConfirmReset(false);
        showMessage('✅ All stats reset to zero!');
    };

    const handleExportData = async () => {
        const goals = await getGoals(user.uid);
        const csv = 'title,category,note,difficulty,status\n' +
            goals.map(g => `"${g.title}","${g.category || ''}","${g.note || ''}","${g.difficulty || 'beginner'}","${g.status || 'Pending'}"`).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'study_helper_topics.csv';
        a.click();
        URL.revokeObjectURL(url);
        showMessage('✅ CSV exported!');
    };

    const handleSaveUsername = async () => {
        if (!newUsername.trim() || newUsername.trim().length < 3) {
            setUsernameError('Username must be at least 3 characters');
            return;
        }
        if (!/^[a-zA-Z0-9_]+$/.test(newUsername.trim())) {
            setUsernameError('Only letters, numbers, and underscores');
            return;
        }
        setSavingUsername(true);
        setUsernameError('');
        const available = await checkUsernameAvailable(newUsername.trim(), user.uid);
        if (!available) {
            setUsernameError('Username already taken!');
            setSavingUsername(false);
            return;
        }
        await updateProfile(user.uid, { username: newUsername.trim() });
        setProfile(prev => ({ ...prev, username: newUsername.trim() }));
        setEditingUsername(false);
        setSavingUsername(false);
        showMessage('✅ Username updated!');
    };

    const handleSaveDisplayName = async () => {
        if (!newDisplayName.trim()) return;
        setSavingName(true);
        await updateProfile(user.uid, { displayName: newDisplayName.trim() });
        setProfile(prev => ({ ...prev, displayName: newDisplayName.trim() }));
        setEditingName(false);
        setSavingName(false);
        showMessage('✅ Display name updated!');
    };

    const handlePhotoURLChange = async (url) => {
        setPhotoURL(url);
        await updateProfile(user.uid, { photoURL: url });
        setProfile(prev => ({ ...prev, photoURL: url }));
        setShowAvatarPicker(false);
        showMessage('✅ Profile picture updated!');
    };

    const handleCustomPhotoURL = async () => {
        const url = prompt('Enter image URL for your profile picture:');
        if (url && url.startsWith('http')) {
            await handlePhotoURLChange(url);
        }
    };

    const handleRandomAvatar = async () => {
        const seed = Math.random().toString(36).slice(2, 8);
        const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
        await handlePhotoURLChange(url);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showMessage('❌ Please select an image file');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            showMessage('❌ Image must be under 2MB');
            return;
        }
        const reader = new FileReader();
        reader.onload = async (ev) => {
            const dataUrl = ev.target.result;
            await handlePhotoURLChange(dataUrl);
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="max-w-3xl mx-auto animate-fadeInUp">
            {/* Toast */}
            {message && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-scaleIn">
                    <div className="bg-green-500 text-white px-8 py-3 rounded-2xl shadow-2xl font-bold text-sm flex items-center gap-2">
                        <CheckCircle size={18} /> {message}
                    </div>
                </div>
            )}

            <div className="mb-10">
                <h1 className="text-5xl font-black tracking-tight text-slate-900 mb-2">⚙️ Settings</h1>
                <p className="text-slate-500 text-lg font-medium">Manage your profile, data, and preferences.</p>
            </div>

            <div className="flex flex-col gap-6">
                {/* Profile Picture */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp">
                    <div className="flex items-start gap-4">
                        <div className="relative group">
                            {(profile?.photoURL || user?.photoURL) ? (
                                <img
                                    src={profile?.photoURL || user?.photoURL}
                                    alt="Avatar"
                                    className="size-20 rounded-2xl object-cover border-2 border-slate-100 shadow-sm"
                                />
                            ) : (
                                <div className="size-20 rounded-2xl bg-gradient-to-br from-[#13c8ec] to-blue-500 flex items-center justify-center text-white text-3xl font-black">
                                    {profile?.username?.[0]?.toUpperCase() || 'U'}
                                </div>
                            )}
                            <button
                                onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                                className="absolute -bottom-2 -right-2 size-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                            >
                                <Camera size={14} />
                            </button>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Profile Picture</h3>
                            <p className="text-sm text-slate-500 mt-1">Choose an avatar or enter a custom image URL.</p>
                            <div className="flex flex-wrap gap-2 mt-3">
                                <button
                                    onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                                    className="px-4 py-2 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-all"
                                >
                                    🎨 Pick Avatar
                                </button>
                                <button
                                    onClick={handleRandomAvatar}
                                    className="px-4 py-2 rounded-full text-xs font-bold bg-purple-100 text-purple-700 hover:bg-purple-200 transition-all flex items-center gap-1"
                                >
                                    <Shuffle size={12} /> Random Avatar
                                </button>
                                <button
                                    onClick={handleCustomPhotoURL}
                                    className="px-4 py-2 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all"
                                >
                                    🔗 Custom URL
                                </button>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 rounded-full text-xs font-bold bg-green-100 text-green-700 hover:bg-green-200 transition-all flex items-center gap-1"
                                >
                                    <Upload size={12} /> Upload Photo
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Avatar Picker Grid */}
                    {showAvatarPicker && (
                        <div className="mt-5 pt-5 border-t border-slate-100">
                            <p className="text-xs font-bold text-slate-500 uppercase mb-3">Choose an Avatar</p>
                            <div className="grid grid-cols-6 gap-3">
                                {RANDOM_AVATARS.map((url, i) => (
                                    <button
                                        key={i}
                                        onClick={() => handlePhotoURLChange(url)}
                                        className={`size-14 rounded-xl overflow-hidden border-2 transition-all hover:scale-110 ${profile?.photoURL === url ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-100'}`}
                                    >
                                        <img src={url} alt={`Avatar ${i + 1}`} className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Username & Display Name */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-1">
                    <div className="flex items-start gap-4 mb-5">
                        <div className="size-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <User size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Profile Info</h3>
                            <p className="text-sm text-slate-500 mt-1">Update your username and display name. Usernames must be unique.</p>
                        </div>
                    </div>

                    {/* Username */}
                    <div className="mb-4 p-4 bg-slate-50 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-slate-400 uppercase">Username (unique)</span>
                            {!editingUsername ? (
                                <button onClick={() => { setEditingUsername(true); setNewUsername(profile?.username || ''); }} className="text-indigo-500 hover:text-indigo-700 transition-colors">
                                    <Edit3 size={14} />
                                </button>
                            ) : (
                                <div className="flex gap-1">
                                    <button onClick={handleSaveUsername} disabled={savingUsername} className="text-green-500 hover:text-green-700"><Save size={14} /></button>
                                    <button onClick={() => { setEditingUsername(false); setUsernameError(''); }} className="text-red-400 hover:text-red-600"><X size={14} /></button>
                                </div>
                            )}
                        </div>
                        {editingUsername ? (
                            <div>
                                <input
                                    value={newUsername}
                                    onChange={e => { setNewUsername(e.target.value); setUsernameError(''); }}
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none text-sm font-bold focus:border-indigo-400"
                                    placeholder="Enter unique username..."
                                    maxLength={20}
                                />
                                {usernameError && <p className="text-xs text-red-500 font-bold mt-1">{usernameError}</p>}
                                <p className="text-[10px] text-slate-400 mt-1">Letters, numbers, underscores only. Min 3 characters.</p>
                            </div>
                        ) : (
                            <p className="font-bold text-slate-900">@{profile?.username || 'not set'}</p>
                        )}
                    </div>

                    {/* Display Name */}
                    <div className="p-4 bg-slate-50 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-slate-400 uppercase">Display Name</span>
                            {!editingName ? (
                                <button onClick={() => { setEditingName(true); setNewDisplayName(profile?.displayName || ''); }} className="text-indigo-500 hover:text-indigo-700 transition-colors">
                                    <Edit3 size={14} />
                                </button>
                            ) : (
                                <div className="flex gap-1">
                                    <button onClick={handleSaveDisplayName} disabled={savingName} className="text-green-500 hover:text-green-700"><Save size={14} /></button>
                                    <button onClick={() => setEditingName(false)} className="text-red-400 hover:text-red-600"><X size={14} /></button>
                                </div>
                            )}
                        </div>
                        {editingName ? (
                            <input
                                value={newDisplayName}
                                onChange={e => setNewDisplayName(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none text-sm font-bold focus:border-indigo-400"
                                placeholder="Your display name..."
                                maxLength={30}
                            />
                        ) : (
                            <p className="font-bold text-slate-900">{profile?.displayName || user?.displayName || 'Not set'}</p>
                        )}
                    </div>
                </div>

                {/* Export Data */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-2">
                    <div className="flex items-start gap-4">
                        <div className="size-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                            <Download size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Export Topics</h3>
                            <p className="text-sm text-slate-500 mt-1">Download all your topics as a CSV file for backup.</p>
                        </div>
                        <button
                            onClick={handleExportData}
                            className="px-6 py-2.5 bg-blue-500 text-white text-sm font-bold rounded-full shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all"
                        >
                            Export CSV
                        </button>
                    </div>
                </div>

                {/* Browser Notifications */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-3">
                    <div className="flex items-start gap-4">
                        <div className="size-12 rounded-xl bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                            <Bell size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Browser Notifications</h3>
                            <p className="text-sm text-slate-500 mt-1">Get reminders for study sessions, streak warnings, and Pomodoro alerts.</p>
                            <div className="mt-4 flex flex-wrap gap-3">
                                <button
                                    onClick={async () => {
                                        const result = await requestNotificationPermission();
                                        setNotifEnabled(result === 'granted');
                                        showMessage(result === 'granted' ? '✅ Notifications enabled!' : '❌ Notifications denied');
                                    }}
                                    className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${notifEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-900 text-white hover:bg-slate-800'
                                        }`}
                                >
                                    <BellRing size={14} className="inline mr-1" />
                                    {notifEnabled ? 'Enabled ✓' : 'Enable Notifications'}
                                </button>
                                {notifEnabled && (
                                    <>
                                        <button
                                            onClick={() => {
                                                if (reminderOn) {
                                                    stopStudyReminders();
                                                    setReminderOn(false);
                                                    showMessage('Study reminders stopped');
                                                } else {
                                                    startStudyReminders(60);
                                                    setReminderOn(true);
                                                    showMessage('📖 Reminders every 60 min!');
                                                }
                                            }}
                                            className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${reminderOn ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                                                }`}
                                        >
                                            {reminderOn ? '🔕 Stop Reminders' : '⏰ Study Reminders (1h)'}
                                        </button>
                                        <button
                                            onClick={() => sendStreakWarning(profile?.streak || 0)}
                                            className="px-5 py-2 rounded-full text-sm font-bold bg-purple-100 text-purple-700 hover:bg-purple-200 transition-all"
                                        >
                                            🔥 Test Streak Alert
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Delete All Topics */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-4">
                    <div className="flex items-start gap-4">
                        <div className="size-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                            <Trash2 size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Delete All Topics</h3>
                            <p className="text-sm text-slate-500 mt-1">Remove every topic from your syllabus. This cannot be undone.</p>
                        </div>
                        <button
                            onClick={handleDeleteAllTopics}
                            className={`px-6 py-2.5 text-sm font-bold rounded-full shadow-md transition-all hover:-translate-y-0.5 ${confirmDeleteAll
                                ? 'bg-red-600 text-white hover:bg-red-700'
                                : 'bg-white text-red-600 border-2 border-red-200 hover:bg-red-50'
                                }`}
                        >
                            {deleting ? 'Deleting...' : confirmDeleteAll ? '⚠️ Confirm Delete All' : 'Delete All'}
                        </button>
                    </div>
                    {confirmDeleteAll && (
                        <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-sm text-red-700 animate-scaleIn">
                            <AlertTriangle size={16} />
                            <span>Click again to permanently delete all {profile?.totalTasksCompleted || 0}+ topics.</span>
                            <button onClick={() => setConfirmDeleteAll(false)} className="ml-auto text-red-500 font-bold hover:text-red-700">Cancel</button>
                        </div>
                    )}
                </div>

                {/* Reset Stats */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-5">
                    <div className="flex items-start gap-4">
                        <div className="size-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                            <RotateCcw size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Reset My Stats</h3>
                            <p className="text-sm text-slate-500 mt-1">Reset streak, XP, and completed task count to zero. Topics remain.</p>
                        </div>
                        <button
                            onClick={handleResetStats}
                            className={`px-6 py-2.5 text-sm font-bold rounded-full shadow-md transition-all hover:-translate-y-0.5 ${confirmReset
                                ? 'bg-orange-600 text-white hover:bg-orange-700'
                                : 'bg-white text-orange-600 border-2 border-orange-200 hover:bg-orange-50'
                                }`}
                        >
                            {resetting ? 'Resetting...' : confirmReset ? '⚠️ Confirm Reset' : 'Reset Stats'}
                        </button>
                    </div>
                    {confirmReset && (
                        <div className="mt-4 p-3 bg-orange-50 border border-orange-100 rounded-xl flex items-center gap-2 text-sm text-orange-700 animate-scaleIn">
                            <AlertTriangle size={16} />
                            <span>This will reset your streak to 0, XP to 0, and task count to 0.</span>
                            <button onClick={() => setConfirmReset(false)} className="ml-auto text-orange-500 font-bold hover:text-orange-700">Cancel</button>
                        </div>
                    )}
                </div>

                {/* Account Info */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] antigravity-card animate-fadeInUp stagger-6">
                    <div className="flex items-start gap-4">
                        <div className="size-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                            <Shield size={22} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-slate-900">Account</h3>
                            <p className="text-sm text-slate-500 mt-1">Your data is securely stored in Firebase. API keys are only saved locally.</p>
                            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                                <div className="bg-slate-50 rounded-xl px-4 py-3">
                                    <p className="text-xs font-bold text-slate-400 uppercase">Username</p>
                                    <p className="font-bold text-slate-900">@{profile?.username || 'N/A'}</p>
                                </div>
                                <div className="bg-slate-50 rounded-xl px-4 py-3">
                                    <p className="text-xs font-bold text-slate-400 uppercase">Email</p>
                                    <p className="font-bold text-slate-900 truncate">{user?.email || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-20" />
        </div>
    );
}
