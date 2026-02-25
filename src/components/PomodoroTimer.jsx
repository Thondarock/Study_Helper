import { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, Zap, CheckCircle, Volume2 } from 'lucide-react';
import { sendPomodoroEnd } from '../services/notificationService';

const MODES = {
    focus: { label: 'Focus Time', duration: 25 * 60, color: 'from-red-500 to-orange-500', bg: 'bg-red-50' },
    shortBreak: { label: 'Short Break', duration: 5 * 60, color: 'from-green-400 to-emerald-500', bg: 'bg-green-50' },
    longBreak: { label: 'Long Break', duration: 15 * 60, color: 'from-blue-400 to-indigo-500', bg: 'bg-blue-50' },
};

// Tree stages based on progress (visual only, no tab penalty)
const TREE_STAGES = [
    { emoji: '🌱', label: 'Seed', minProgress: 0 },
    { emoji: '🌿', label: 'Sprout', minProgress: 0.15 },
    { emoji: '🪴', label: 'Sapling', minProgress: 0.35 },
    { emoji: '🌳', label: 'Tree', minProgress: 0.6 },
    { emoji: '🌲', label: 'Evergreen', minProgress: 0.85 },
    { emoji: '✨🌲✨', label: 'Golden Tree', minProgress: 1.0 },
];

function getTreeStage(progress) {
    let stage = TREE_STAGES[0];
    for (const s of TREE_STAGES) {
        if (progress >= s.minProgress) stage = s;
    }
    return stage;
}

// Play a notification sound using Web Audio API
function playNotificationSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        // Play a pleasant two-tone chime
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.2);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.2 + 0.5);
            osc.start(ctx.currentTime + i * 0.2);
            osc.stop(ctx.currentTime + i * 0.2 + 0.5);
        });
    } catch (e) {
        console.log('Audio not available');
    }
}

export default function PomodoroTimer({ onComplete }) {
    const [mode, setMode] = useState('focus');
    const [timeLeft, setTimeLeft] = useState(MODES.focus.duration);
    const [isRunning, setIsRunning] = useState(false);
    const [sessions, setSessions] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const intervalRef = useRef(null);

    const currentMode = MODES[mode];

    useEffect(() => {
        if (isRunning && timeLeft > 0) {
            intervalRef.current = setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            clearInterval(intervalRef.current);
            handleTimerEnd();
        }
        return () => clearInterval(intervalRef.current);
    }, [isRunning, timeLeft]);

    const handleTimerEnd = () => {
        setIsRunning(false);
        // Play sound + send browser notification
        if (soundEnabled) playNotificationSound();
        sendPomodoroEnd(mode);
        if (mode === 'focus') {
            const newSessions = sessions + 1;
            setSessions(newSessions);
            onComplete?.(newSessions);
            if (newSessions % 4 === 0) {
                switchMode('longBreak');
            } else {
                switchMode('shortBreak');
            }
        } else {
            switchMode('focus');
        }
    };

    const switchMode = (newMode) => {
        setMode(newMode);
        setTimeLeft(MODES[newMode].duration);
        setIsRunning(false);
    };

    const toggleTimer = () => setIsRunning(!isRunning);

    const resetTimer = () => {
        setIsRunning(false);
        setTimeLeft(currentMode.duration);
    };

    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    const progress = 1 - timeLeft / currentMode.duration;
    const circumference = 2 * Math.PI * 90;
    const treeStage = getTreeStage(progress);

    return (
        <div className={`rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] ${currentMode.bg} transition-colors duration-500`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Timer size={18} className="text-slate-700" />
                    <h3 className="text-lg font-black text-slate-900">Pomodoro Timer</h3>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${soundEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}
                        title="Toggle completion sound"
                    >
                        <Volume2 size={12} /> Sound {soundEnabled ? 'ON' : 'OFF'}
                    </button>
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                        <CheckCircle size={12} className="text-green-500" /> {sessions} sessions
                    </div>
                </div>
            </div>

            {/* Mode Tabs */}
            <div className="flex gap-2 mb-6">
                {Object.entries(MODES).map(([key, m]) => (
                    <button
                        key={key}
                        onClick={() => switchMode(key)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${mode === key ? `bg-gradient-to-r ${m.color} text-white shadow-md` : 'bg-white/60 text-slate-500 hover:bg-white'}`}
                    >
                        {key === 'focus' ? '🎯' : key === 'shortBreak' ? '☕' : '🌊'} {m.label}
                    </button>
                ))}
            </div>

            {/* Timer Display */}
            <div className="flex justify-center mb-6">
                <div className="relative">
                    <svg width="200" height="200" className="-rotate-90">
                        <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(0,0,0,0.05)" strokeWidth="8" />
                        <circle
                            cx="100" cy="100" r="90" fill="none"
                            stroke="url(#gradient)" strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={circumference * (1 - progress)}
                            className="transition-all duration-1000"
                        />
                        <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor={mode === 'focus' ? '#ef4444' : mode === 'shortBreak' ? '#22c55e' : '#3b82f6'} />
                                <stop offset="100%" stopColor={mode === 'focus' ? '#f97316' : mode === 'shortBreak' ? '#10b981' : '#6366f1'} />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        {/* Growing tree visual (no tab penalty) */}
                        {mode === 'focus' && (
                            <div className="text-center">
                                <span className={`text-4xl transition-all duration-500 ${isRunning ? 'animate-pulse' : ''}`}>{treeStage.emoji}</span>
                                <p className="text-xs font-bold text-green-600 mt-1">{treeStage.label}</p>
                            </div>
                        )}
                        <span className={`${mode === 'focus' ? 'text-2xl mt-1' : 'text-5xl'} font-black text-slate-900 tabular-nums`}>
                            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                        </span>
                        {mode !== 'focus' && (
                            <span className="text-xs font-bold text-slate-500 mt-1">{currentMode.label}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-3">
                <button
                    onClick={resetTimer}
                    className="size-12 rounded-full bg-white shadow-md flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors"
                >
                    <RotateCcw size={18} />
                </button>
                <button
                    onClick={toggleTimer}
                    className={`h-12 px-8 rounded-full bg-gradient-to-r ${currentMode.color} text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2`}
                >
                    {isRunning ? <><Pause size={18} /> Pause</> : <><Play size={18} /> {timeLeft === currentMode.duration ? 'Start' : 'Resume'}</>}
                </button>
            </div>

            {/* XP hint */}
            <p className="text-center text-xs text-slate-500 mt-4 font-medium">
                <Zap size={10} className="inline text-purple-500" /> Complete a focus session for <strong>+15 XP</strong>
                <span className="text-green-600 ml-1">🌳 Timer runs in background — study freely!</span>
            </p>
        </div>
    );
}
