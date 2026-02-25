import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useDarkMode } from '../contexts/DarkModeContext';
import { getGoals } from '../services/firestore';
import { generateFlashcards, getAIConfig } from '../services/aiService';
import {
    RotateCcw, ChevronLeft, ChevronRight, Sparkles, CheckCircle,
    RefreshCw, Loader2, BookOpen, Brain, Layers, Zap
} from 'lucide-react';

export default function FlashcardsPage() {
    const { user } = useAuth();
    const { dark } = useDarkMode();
    const [goals, setGoals] = useState([]);
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [knownCards, setKnownCards] = useState(new Set());
    const [topicSearch, setTopicSearch] = useState('');

    useEffect(() => {
        if (!user) return;
        getGoals(user.uid).then(setGoals);
    }, [user]);

    const completedTopics = useMemo(() =>
        goals.filter(g => g.status === 'Completed'), [goals]);

    const filteredTopics = useMemo(() =>
        completedTopics.filter(t =>
            !topicSearch || t.title.toLowerCase().includes(topicSearch.toLowerCase()) ||
            (t.category || '').toLowerCase().includes(topicSearch.toLowerCase())
        ), [completedTopics, topicSearch]);

    const handleGenerate = async (topic) => {
        const config = getAIConfig();
        if (!config.activeProvider) {
            setError('No AI provider configured. Go to AI Settings first.');
            return;
        }
        setSelectedTopic(topic);
        setLoading(true);
        setError('');
        setCards([]);
        setCurrentIndex(0);
        setKnownCards(new Set());
        try {
            const result = await generateFlashcards(topic.title, topic.category || 'General');
            setCards(result);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleFlip = () => setFlipped(!flipped);

    const handleNext = () => {
        if (currentIndex < cards.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setFlipped(false);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
            setFlipped(false);
        }
    };

    const handleKnowIt = () => {
        setKnownCards(prev => new Set([...prev, currentIndex]));
        handleNext();
    };

    const handleReviewAgain = () => {
        handleNext();
    };

    const currentCard = cards[currentIndex];
    const reviewCards = cards.length - knownCards.size;

    return (
        <div className="animate-fadeInUp max-w-4xl mx-auto">
            <header className="mb-8">
                <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
                    <Brain size={32} className="text-purple-500" /> AI Flashcards
                </h2>
                <p className="text-slate-500 font-medium">Generate flashcards from your completed topics. Powered by AI.</p>
            </header>

            {/* If no cards generated yet, show topic picker */}
            {cards.length === 0 && !loading && (
                <div>
                    <div className="mb-4">
                        <input
                            value={topicSearch}
                            onChange={e => setTopicSearch(e.target.value)}
                            className={`w-full px-4 py-3 rounded-xl border ${dark ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-200 bg-white'} outline-none text-sm font-medium focus:border-[#13c8ec]`}
                            placeholder="Search completed topics..."
                        />
                    </div>

                    {completedTopics.length === 0 ? (
                        <div className="text-center py-16 text-slate-400">
                            <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                            <p className="font-bold text-lg mb-2">No completed topics yet</p>
                            <p className="text-sm">Complete some syllabus topics first, then come back for flashcards!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {filteredTopics.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => handleGenerate(t)}
                                    className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all hover:scale-[1.02] ${dark ? 'bg-slate-800 border-slate-700 hover:border-purple-500' : 'bg-white border-slate-100 hover:border-purple-300'} shadow-sm`}
                                >
                                    <div className="size-10 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white shadow-sm">
                                        <Layers size={18} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-sm text-slate-900 truncate">{t.title}</h4>
                                        <p className="text-xs text-slate-500">{t.category || 'General'}</p>
                                    </div>
                                    <Sparkles size={16} className="text-purple-400 shrink-0" />
                                </button>
                            ))}
                        </div>
                    )}

                    {error && <p className="text-red-500 font-medium text-sm mt-4">{error}</p>}
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="text-center py-20">
                    <Loader2 size={40} className="mx-auto mb-4 animate-spin text-purple-500" />
                    <p className="font-bold text-slate-900">Generating flashcards for "{selectedTopic?.title}"...</p>
                    <p className="text-sm text-slate-500 mt-1">This may take a moment</p>
                </div>
            )}

            {/* Flashcard View */}
            {cards.length > 0 && !loading && (
                <div>
                    {/* Stats bar */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-500">{selectedTopic?.title}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full">✅ {knownCards.size} known</span>
                            <span className="text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">🔄 {reviewCards} to review</span>
                            <span className="text-xs font-bold text-slate-500">{currentIndex + 1}/{cards.length}</span>
                        </div>
                    </div>

                    {/* Card */}
                    <div
                        onClick={handleFlip}
                        className="cursor-pointer select-none mx-auto max-w-lg"
                        style={{ perspective: '1000px' }}
                    >
                        <div
                            className="relative w-full transition-transform duration-500"
                            style={{
                                transformStyle: 'preserve-3d',
                                transform: flipped ? 'rotateY(180deg)' : '',
                                minHeight: '280px',
                            }}
                        >
                            {/* Front */}
                            <div
                                className={`absolute inset-0 rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-xl ${dark ? 'bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700' : 'bg-gradient-to-br from-white to-slate-50 border border-slate-200'}`}
                                style={{ backfaceVisibility: 'hidden' }}
                            >
                                <span className="text-xs font-bold text-purple-500 uppercase tracking-widest mb-4">Question</span>
                                <p className="text-xl font-bold text-slate-900 leading-relaxed">{currentCard?.question}</p>
                                <p className="text-xs text-slate-400 mt-6">Tap to flip</p>
                            </div>

                            {/* Back */}
                            <div
                                className={`absolute inset-0 rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-xl ${dark ? 'bg-gradient-to-br from-purple-900/50 to-indigo-900/50 border border-purple-700' : 'bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200'}`}
                                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                            >
                                <span className="text-xs font-bold text-green-500 uppercase tracking-widest mb-4">Answer</span>
                                <p className="text-lg font-bold text-slate-900 leading-relaxed">{currentCard?.answer}</p>
                            </div>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-center gap-3 mt-6">
                        <button
                            onClick={handlePrev}
                            disabled={currentIndex === 0}
                            className="size-12 rounded-full bg-white shadow-md flex items-center justify-center text-slate-500 hover:text-slate-700 disabled:opacity-30 transition-all"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <button
                            onClick={handleReviewAgain}
                            className="h-11 px-5 rounded-full bg-orange-100 text-orange-700 font-bold text-sm flex items-center gap-1.5 hover:bg-orange-200 transition-all"
                        >
                            <RefreshCw size={14} /> Review Again
                        </button>

                        <button
                            onClick={handleKnowIt}
                            className="h-11 px-5 rounded-full bg-green-100 text-green-700 font-bold text-sm flex items-center gap-1.5 hover:bg-green-200 transition-all"
                        >
                            <CheckCircle size={14} /> Know It!
                        </button>

                        <button
                            onClick={handleNext}
                            disabled={currentIndex >= cards.length - 1}
                            className="size-12 rounded-full bg-white shadow-md flex items-center justify-center text-slate-500 hover:text-slate-700 disabled:opacity-30 transition-all"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    {/* Back to topics */}
                    <div className="text-center mt-6">
                        <button
                            onClick={() => { setCards([]); setSelectedTopic(null); setFlipped(false); }}
                            className="text-sm font-bold text-purple-600 hover:text-purple-800 transition-colors"
                        >
                            ← Back to Topics
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
