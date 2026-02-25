import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { GraduationCap, Sparkles } from 'lucide-react';

export default function LoginPage() {
    const { loginWithGoogle, needsUsername, saveUsername } = useAuth();
    const [username, setUsername] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSaveUsername = async () => {
        if (!username.trim()) return;
        setSaving(true);
        await saveUsername(username.trim());
        setSaving(false);
    };

    if (needsUsername) {
        return (
            <div className="min-h-screen bg-[#f6f8f8] flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    <div className="antigravity-hover bg-white rounded-3xl p-10 shadow-[var(--shadow-antigravity)] text-center">
                        <div className="size-20 bg-gradient-to-br from-[#13c8ec] to-blue-500 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-[var(--shadow-float)]">
                            <Sparkles size={36} />
                        </div>
                        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Welcome aboard!</h2>
                        <p className="text-slate-500 mb-8">Choose a username to get started on your study journey.</p>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter your username"
                            className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-slate-900 font-medium mb-4 transition-all"
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveUsername()}
                        />
                        <button
                            onClick={handleSaveUsername}
                            disabled={!username.trim() || saving}
                            className="w-full h-14 rounded-full bg-slate-900 text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving ? 'Setting up...' : 'Start Studying'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f6f8f8] flex items-center justify-center p-6 relative overflow-hidden">
            {/* Decorative blurs */}
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#13c8ec]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#7c5dfa]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="w-full max-w-md relative z-10">
                <div className="antigravity-hover bg-white rounded-3xl p-10 shadow-[var(--shadow-antigravity)] text-center">
                    <div className="size-20 bg-gradient-to-br from-[#13c8ec] to-blue-500 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-[var(--shadow-float)]">
                        <GraduationCap size={36} />
                    </div>
                    <h1 className="text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">StudyFloat</h1>
                    <p className="text-slate-400 text-sm font-medium uppercase tracking-wider mb-2">AI Study Engine</p>
                    <p className="text-slate-500 mb-8">Ready to defy gravity?</p>

                    <button
                        onClick={loginWithGoogle}
                        className="w-full h-14 rounded-full bg-slate-900 text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3"
                    >
                        <svg className="size-5" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Sign in with Google
                    </button>
                </div>
            </div>
        </div>
    );
}
