import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DarkModeProvider } from './contexts/DarkModeContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DailyFocusPage from './pages/DailyFocusPage';
import LeaderboardPage from './pages/LeaderboardPage';
import SyllabusPage from './pages/SyllabusPage';
import AISettingsPage from './pages/AISettingsPage';
import SettingsPage from './pages/SettingsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import StudyGroupsPage from './pages/StudyGroupsPage';
import FlashcardsPage from './pages/FlashcardsPage';
import KnowledgeMapPage from './pages/KnowledgeMapPage';
import QuizPage from './pages/QuizPage';
import { Monitor, Smartphone } from 'lucide-react';
import { useState, useEffect } from 'react';

function MobileGuard() {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            const ua = navigator.userAgent || '';
            const mobileKeywords = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop|BlackBerry|webOS/i;
            const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            const isSmallScreen = window.screen.width < 768;
            // Detect mobile: UA match OR (touch + small physical screen)
            setIsMobile(mobileKeywords.test(ua) || (isTouchDevice && isSmallScreen));
        };
        checkMobile();
    }, []);

    if (!isMobile) return null;

    return (
        <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-8">
            <div className="text-center max-w-sm animate-fadeInUp">
                <div className="relative mb-8 mx-auto w-fit">
                    <Smartphone size={64} className="text-slate-500 mx-auto" />
                    <div className="absolute -top-2 -right-2 size-8 bg-red-500 rounded-full flex items-center justify-center text-white text-lg font-bold shadow-lg">✕</div>
                </div>
                <h1 className="text-3xl font-black text-white mb-4 tracking-tight">
                    Desktop Only
                </h1>
                <p className="text-slate-400 text-base leading-relaxed mb-8">
                    StudyFloat is optimized for <span className="text-white font-bold">laptops and desktops</span>. Please open this website on a larger screen for the best experience.
                </p>
                <div className="flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                    <Monitor size={24} className="text-[#13c8ec]" />
                    <span className="text-white font-bold text-sm">Switch to Desktop or Laptop</span>
                </div>
                <p className="text-slate-600 text-xs mt-6">Mobile and tablet devices are not supported</p>
            </div>
        </div>
    );
}

function AppGate() {
    const { user, loading, needsUsername } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-[#f6f8f8] dark:bg-[#0a0f1a] flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="size-12 border-4 border-[#13c8ec] border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 dark:text-slate-400 font-medium">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user || needsUsername) {
        return <LoginPage />;
    }

    return (
        <Routes>
            <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/focus" element={<DailyFocusPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/syllabus" element={<SyllabusPage />} />
                <Route path="/ai-settings" element={<AISettingsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/groups" element={<StudyGroupsPage />} />
                <Route path="/flashcards" element={<FlashcardsPage />} />
                <Route path="/knowledge-map" element={<KnowledgeMapPage />} />
                <Route path="/quiz" element={<QuizPage />} />
            </Route>
        </Routes>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <DarkModeProvider>
                <AuthProvider>
                    <MobileGuard />
                    <AppGate />
                </AuthProvider>
            </DarkModeProvider>
        </BrowserRouter>
    );
}
