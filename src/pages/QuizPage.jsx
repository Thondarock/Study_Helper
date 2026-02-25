import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useDarkMode } from '../contexts/DarkModeContext';
import { getGoals, saveQuizResult, updateProfile } from '../services/firestore';
import { generateQuiz, getAIConfig } from '../services/aiService';
import {
    HelpCircle, CheckCircle, XCircle, Loader2, BookOpen, Sparkles,
    ArrowRight, RotateCcw, Trophy, Zap, Brain
} from 'lucide-react';

export default function QuizPage() {
    const { user, profile, setProfile } = useAuth();
    const { dark } = useDarkMode();
    const [goals, setGoals] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [currentQ, setCurrentQ] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [showResult, setShowResult] = useState(false);
    const [score, setScore] = useState(0);
    const [quizDone, setQuizDone] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [topicSearch, setTopicSearch] = useState('');
    const [xpEarned, setXpEarned] = useState(0);

    useEffect(() => {
        if (!user) return;
        getGoals(user.uid).then(setGoals);
    }, [user]);

    const completedTopics = useMemo(() =>
        goals.filter(g => g.status === 'Completed'), [goals]);

    const filteredTopics = useMemo(() =>
        completedTopics.filter(t =>
            !topicSearch || t.title.toLowerCase().includes(topicSearch.toLowerCase())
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
        setQuestions([]);
        setCurrentQ(0);
        setScore(0);
        setQuizDone(false);
        try {
            const result = await generateQuiz(topic.title, topic.category || 'General');
            setQuestions(result);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = (idx) => {
        if (showResult) return;
        setSelectedAnswer(idx);
        setShowResult(true);
        if (idx === questions[currentQ].correct) {
            setScore(s => s + 1);
        }
    };

    const handleNext = () => {
        if (currentQ < questions.length - 1) {
            setCurrentQ(currentQ + 1);
            setSelectedAnswer(null);
            setShowResult(false);
        } else {
            // Calculate final score
            const lastCorrect = selectedAnswer === questions[currentQ]?.correct ? 1 : 0;
            const finalScore = score + lastCorrect;
            const percent = Math.round((finalScore / questions.length) * 100);

            // Calculate XP: 90%+=50, 70%+=30, 50%+=15, else 5
            let xp = 5;
            if (percent >= 90) xp = 50;
            else if (percent >= 70) xp = 30;
            else if (percent >= 50) xp = 15;
            setXpEarned(xp);

            setQuizDone(true);

            // Save quiz result + award XP
            saveQuizResult(user.uid, {
                topic: selectedTopic?.title,
                category: selectedTopic?.category || 'General',
                score: finalScore,
                total: questions.length,
                percent,
                xpEarned: xp,
            }).catch(console.error);

            // Update user profile XP
            const currentXP = profile?.totalXP || 0;
            updateProfile(user.uid, { totalXP: currentXP + xp }).then(() => {
                setProfile(prev => ({ ...prev, totalXP: (prev?.totalXP || 0) + xp }));
            }).catch(console.error);
        }
    };

    const q = questions[currentQ];
    const scorePercent = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

    return (
        <div className="animate-fadeInUp max-w-3xl mx-auto">
            <header className="mb-8">
                <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
                    <HelpCircle size={32} className="text-orange-500" /> AI Quiz Generator
                </h2>
                <p className="text-slate-500 font-medium">Test your knowledge on completed topics with AI-generated quizzes.</p>
            </header>

            {/* Topic Picker */}
            {questions.length === 0 && !loading && !quizDone && (
                <div>
                    <input
                        value={topicSearch}
                        onChange={e => setTopicSearch(e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border mb-4 ${dark ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-200 bg-white'} outline-none text-sm font-medium focus:border-orange-400`}
                        placeholder="Search completed topics..."
                    />
                    {completedTopics.length === 0 ? (
                        <div className="text-center py-16 text-slate-400">
                            <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                            <p className="font-bold text-lg mb-2">No completed topics yet</p>
                            <p className="text-sm">Complete some topics first, then come back for quizzes!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {filteredTopics.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => handleGenerate(t)}
                                    className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all hover:scale-[1.02] ${dark ? 'bg-slate-800 border-slate-700 hover:border-orange-500' : 'bg-white border-slate-100 hover:border-orange-300'} shadow-sm`}
                                >
                                    <div className="size-10 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white shadow-sm">
                                        <Brain size={18} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-sm text-slate-900 truncate">{t.title}</h4>
                                        <p className="text-xs text-slate-500">{t.category || 'General'}</p>
                                    </div>
                                    <Sparkles size={16} className="text-orange-400 shrink-0" />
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
                    <Loader2 size={40} className="mx-auto mb-4 animate-spin text-orange-500" />
                    <p className="font-bold text-slate-900">Generating quiz for "{selectedTopic?.title}"...</p>
                </div>
            )}

            {/* Quiz In Progress */}
            {questions.length > 0 && !loading && !quizDone && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-bold text-slate-500">{selectedTopic?.title}</span>
                        <span className="text-sm font-bold text-slate-500">Q{currentQ + 1}/{questions.length}</span>
                    </div>

                    {/* Progress bar */}
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-6">
                        <div className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
                    </div>

                    <div className={`rounded-2xl p-8 border mb-6 ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} shadow-sm`}>
                        <p className="text-xl font-bold text-slate-900 mb-6">{q.question}</p>
                        <div className="flex flex-col gap-3">
                            {q.options.map((opt, idx) => {
                                let style = `p-4 rounded-xl border-2 text-left font-medium text-sm transition-all cursor-pointer `;
                                if (showResult) {
                                    if (idx === q.correct) style += 'border-green-500 bg-green-50 text-green-800';
                                    else if (idx === selectedAnswer) style += 'border-red-400 bg-red-50 text-red-700';
                                    else style += 'border-slate-100 text-slate-400';
                                } else {
                                    style += selectedAnswer === idx
                                        ? 'border-orange-400 bg-orange-50 text-orange-800'
                                        : `${dark ? 'border-slate-700 hover:border-orange-400 text-slate-300' : 'border-slate-200 hover:border-orange-300 text-slate-700'}`;
                                }

                                return (
                                    <button key={idx} onClick={() => handleAnswer(idx)} className={style}>
                                        <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span>
                                        {opt}
                                        {showResult && idx === q.correct && <CheckCircle size={16} className="inline ml-2 text-green-500" />}
                                        {showResult && idx === selectedAnswer && idx !== q.correct && <XCircle size={16} className="inline ml-2 text-red-400" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {showResult && (
                        <div className="flex justify-end">
                            <button
                                onClick={handleNext}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold text-sm shadow-lg hover:scale-105 transition-all"
                            >
                                {currentQ < questions.length - 1 ? <><ArrowRight size={16} /> Next Question</> : <><Trophy size={16} /> See Results</>}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Results */}
            {quizDone && (
                <div className="text-center py-12 animate-fadeInUp">
                    <div className="text-6xl mb-4">{scorePercent >= 80 ? '🏆' : scorePercent >= 50 ? '👏' : '📖'}</div>
                    <h3 className="text-3xl font-black text-slate-900 mb-2">Quiz Complete!</h3>
                    <p className="text-lg text-slate-500 font-bold mb-6">{selectedTopic?.title}</p>

                    <div className={`inline-flex items-center gap-6 p-6 rounded-2xl mb-8 ${dark ? 'bg-slate-800' : 'bg-white'} shadow-md border border-slate-100`}>
                        <div className="text-center">
                            <p className="text-4xl font-black text-orange-600">{score}/{questions.length}</p>
                            <p className="text-xs font-bold text-slate-500">Correct</p>
                        </div>
                        <div className="w-px h-12 bg-slate-200" />
                        <div className="text-center">
                            <p className="text-4xl font-black text-indigo-600">{scorePercent}%</p>
                            <p className="text-xs font-bold text-slate-500">Score</p>
                        </div>
                    </div>

                    <div className="flex justify-center gap-3">
                        <button
                            onClick={() => handleGenerate(selectedTopic)}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-orange-100 text-orange-700 font-bold text-sm hover:bg-orange-200 transition-all"
                        >
                            <RotateCcw size={16} /> Retry Quiz
                        </button>
                        <button
                            onClick={() => { setQuestions([]); setSelectedTopic(null); setQuizDone(false); }}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition-all"
                        >
                            ← Pick Another Topic
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
