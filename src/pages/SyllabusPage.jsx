import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getGoals, batchAddGoals, deleteGoal, updateGoal, addGoal } from '../services/firestore';
import { getXP } from '../services/streakEngine';
import Papa from 'papaparse';
import {
    CloudUpload, Search, Trash2, Plus, Download, ChevronDown, ChevronUp,
    BookOpen, Edit3, Save, X, FileText, Zap, Sparkles, Calendar, AlertTriangle, GripVertical
} from 'lucide-react';

const difficultyColors = {
    beginner: { bg: 'bg-green-100', text: 'text-green-700', label: 'Beginner' },
    intermediate: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Intermediate' },
    advanced: { bg: 'bg-red-100', text: 'text-red-700', label: 'Advanced' },
};

export default function SyllabusPage() {
    const { user } = useAuth();
    const [goals, setGoals] = useState([]);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [dragOver, setDragOver] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [expandedId, setExpandedId] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editData, setEditData] = useState({});
    const [showAddForm, setShowAddForm] = useState(false);
    const [newTopic, setNewTopic] = useState({ title: '', category: '', note: '', difficulty: 'beginner', dueDate: '' });
    const [dragIdx, setDragIdx] = useState(null);
    const [dragOverIdx, setDragOverIdx] = useState(null);
    const fileRef = useRef(null);

    useEffect(() => {
        if (!user) return;
        loadGoals();
    }, [user]);

    const loadGoals = async () => {
        const all = await getGoals(user.uid);
        setGoals(all);
    };

    const handleFiles = (files) => {
        const file = files[0];
        if (!file) return;
        setUploading(true);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const newGoals = results.data.map((row, i) => ({
                    title: row.title || row.Title || '',
                    category: row.category || row.Category || 'General',
                    note: row.note || row.Note || row.notes || row.Notes || '',
                    difficulty: (row.difficulty || row.Difficulty || 'beginner').toLowerCase(),
                    order: i,
                })).filter(g => g.title.trim());

                if (newGoals.length > 0) {
                    await batchAddGoals(user.uid, newGoals);
                    await loadGoals();
                }
                setUploading(false);
            },
            error: () => setUploading(false),
        });
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleDelete = async (goalId) => {
        await deleteGoal(user.uid, goalId);
        setGoals(prev => prev.filter(g => g.id !== goalId));
        if (expandedId === goalId) setExpandedId(null);
    };

    const handleStartEdit = (goal) => {
        setEditingId(goal.id);
        setEditData({ title: goal.title, category: goal.category, note: goal.note, difficulty: goal.difficulty });
    };

    const handleSaveEdit = async (goalId) => {
        await updateGoal(user.uid, goalId, editData);
        setGoals(prev => prev.map(g => g.id === goalId ? { ...g, ...editData } : g));
        setEditingId(null);
    };

    const handleAddTopic = async () => {
        if (!newTopic.title.trim()) return;
        const maxOrder = goals.length > 0 ? Math.max(...goals.map(g => g.order || 0)) + 1 : 0;
        await addGoal(user.uid, { ...newTopic, order: maxOrder });
        setNewTopic({ title: '', category: '', note: '', difficulty: 'beginner', dueDate: '' });
        setShowAddForm(false);
        await loadGoals();
    };

    const filteredGoals = goals.filter(g => {
        const matchesSearch = g.title?.toLowerCase().includes(search.toLowerCase()) ||
            g.category?.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter === 'all' ||
            (filter === 'completed' && g.status === 'Completed') ||
            (filter === 'pending' && g.status !== 'Completed');
        return matchesSearch && matchesFilter;
    });

    const totalXP = goals.filter(g => g.status === 'Completed').reduce((sum, g) => sum + getXP(g.difficulty), 0);

    return (
        <div className="max-w-4xl mx-auto flex flex-col gap-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900">My Syllabus</h1>
                    <p className="text-slate-500 text-lg font-medium mt-1">
                        {goals.length} topics • {goals.filter(g => g.status === 'Completed').length} completed • {totalXP} XP earned
                    </p>
                </div>
            </div>

            {/* Upload Zone */}
            <div className="relative w-full group cursor-pointer" onClick={() => fileRef.current?.click()}>
                <div
                    className={`flex items-center gap-6 bg-white border-2 border-dashed rounded-2xl py-8 px-8 transition-all duration-300 shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-antigravity)] hover:-translate-y-1 ${dragOver ? 'border-[#13c8ec] bg-[#13c8ec]/5' : 'border-slate-200 hover:border-[#13c8ec]/50'
                        }`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                >
                    <div className="size-14 rounded-2xl bg-[#13c8ec]/10 flex items-center justify-center text-[#13c8ec] shrink-0">
                        <CloudUpload size={28} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">{uploading ? 'Uploading...' : 'Upload CSV Syllabus'}</h3>
                        <p className="text-slate-500 text-sm">Columns: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-xs">title, category, note, difficulty</code> — preserves line order</p>
                    </div>
                </div>
                <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            </div>

            {/* CSV Creation Guide */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl p-6">
                <h3 className="font-bold text-indigo-900 mb-3 flex items-center gap-2">
                    <Sparkles size={16} className="text-indigo-500" /> How to create your CSV using AI
                </h3>
                <div className="space-y-3 text-sm text-indigo-800">
                    <div className="flex gap-3">
                        <span className="shrink-0 size-6 rounded-full bg-indigo-200 text-indigo-700 flex items-center justify-center text-xs font-bold">1</span>
                        <p>Generate your subject and topic list (e.g., from your textbook or course syllabus)</p>
                    </div>
                    <div className="flex gap-3">
                        <span className="shrink-0 size-6 rounded-full bg-indigo-200 text-indigo-700 flex items-center justify-center text-xs font-bold">2</span>
                        <div>
                            <p>Go to <strong>Claude / ChatGPT</strong> and use this prompt:</p>
                            <div className="mt-2 bg-white/80 border border-indigo-200 rounded-xl p-4 font-mono text-xs leading-relaxed">
                                <p className="text-indigo-600 select-all">Create a CSV file using Columns: title, category, note (what is the topic, small description of how it's used), difficulty</p>
                                <p className="text-indigo-600 select-all mt-1">Days: [your number of days]</p>
                                <p className="text-indigo-500 mt-2">Paste below topics:</p>
                                <p className="text-indigo-400 italic">[paste your topics here]</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <span className="shrink-0 size-6 rounded-full bg-indigo-200 text-indigo-700 flex items-center justify-center text-xs font-bold">3</span>
                        <p>Download the CSV file from the AI response</p>
                    </div>
                    <div className="flex gap-3">
                        <span className="shrink-0 size-6 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-xs font-bold">4</span>
                        <p><strong>Upload it above ☝️</strong> — topics will appear in the exact order from your CSV!</p>
                    </div>
                </div>
            </div>

            {/* Search, Filter, Add */}
            <div className="flex flex-col sm:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                    <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        className="w-full pl-11 pr-4 py-3 bg-white border-none ring-1 ring-slate-200 rounded-full text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-[#13c8ec] shadow-sm outline-none text-sm font-medium"
                        placeholder="Search topics..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 shrink-0">
                    {['all', 'pending', 'completed'].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2.5 text-sm font-bold rounded-full transition-colors capitalize ${filter === f ? 'bg-[#13c8ec] text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 shrink-0"
                >
                    <Plus size={16} /> Add Topic
                </button>
            </div>

            {/* Add Topic Form */}
            {showAddForm && (
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] space-y-4">
                    <h3 className="font-bold text-lg text-slate-900">Add New Topic</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            value={newTopic.title}
                            onChange={(e) => setNewTopic(prev => ({ ...prev, title: e.target.value }))}
                            className="px-4 py-3 rounded-xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-sm font-medium"
                            placeholder="Topic title"
                        />
                        <input
                            value={newTopic.category}
                            onChange={(e) => setNewTopic(prev => ({ ...prev, category: e.target.value }))}
                            className="px-4 py-3 rounded-xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-sm font-medium"
                            placeholder="Category"
                        />
                    </div>
                    <textarea
                        value={newTopic.note}
                        onChange={(e) => setNewTopic(prev => ({ ...prev, note: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-sm font-medium resize-none"
                        rows={2}
                        placeholder="Note — what is this topic about?"
                    />
                    <div className="flex items-center gap-4">
                        <select
                            value={newTopic.difficulty}
                            onChange={(e) => setNewTopic(prev => ({ ...prev, difficulty: e.target.value }))}
                            className="px-4 py-3 rounded-xl border border-slate-200 outline-none text-sm font-medium bg-white"
                        >
                            <option value="beginner">Beginner (20 XP)</option>
                            <option value="intermediate">Intermediate (30 XP)</option>
                            <option value="advanced">Advanced (50 XP)</option>
                        </select>
                        <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-slate-400" />
                            <input
                                type="date"
                                value={newTopic.dueDate || ''}
                                onChange={(e) => setNewTopic(prev => ({ ...prev, dueDate: e.target.value }))}
                                className="px-3 py-2.5 rounded-xl border border-slate-200 outline-none text-sm font-medium bg-white"
                            />
                        </div>
                        <div className="flex-1" />
                        <button onClick={() => setShowAddForm(false)} className="px-5 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700">Cancel</button>
                        <button
                            onClick={handleAddTopic}
                            disabled={!newTopic.title.trim()}
                            className="px-6 py-2.5 bg-[#13c8ec] text-white text-sm font-bold rounded-full shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-40"
                        >
                            Add
                        </button>
                    </div>
                </div>
            )}

            {/* Topics List (Line-by-line, preserving CSV order) */}
            <div className="flex flex-col gap-3 pb-20">
                {filteredGoals.length === 0 && (
                    <div className="text-center py-16 text-slate-400">
                        <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                        <p className="font-medium">No topics yet. Upload a CSV or add one manually!</p>
                    </div>
                )}
                {filteredGoals.map((goal, idx) => {
                    const isExpanded = expandedId === goal.id;
                    const isEditing = editingId === goal.id;
                    const diff = difficultyColors[goal.difficulty] || difficultyColors.beginner;
                    const isCompleted = goal.status === 'Completed';
                    const isDragging = dragIdx === idx;
                    const isDragOver = dragOverIdx === idx;

                    return (
                        <div
                            key={goal.id}
                            draggable={!isEditing && filter === 'all'}
                            onDragStart={() => setDragIdx(idx)}
                            onDragOver={(e) => { e.preventDefault(); setDragOverIdx(idx); }}
                            onDragLeave={() => setDragOverIdx(null)}
                            onDrop={async (e) => {
                                e.preventDefault();
                                if (dragIdx === null || dragIdx === idx) return;
                                const reordered = [...filteredGoals];
                                const [moved] = reordered.splice(dragIdx, 1);
                                reordered.splice(idx, 0, moved);
                                setGoals(reordered);
                                setDragIdx(null);
                                setDragOverIdx(null);
                                // Update order in Firestore
                                for (let i = 0; i < reordered.length; i++) {
                                    await updateGoal(user.uid, reordered[i].id, { order: i });
                                }
                            }}
                            onDragEnd={() => { setDragIdx(null); setDragOverIdx(null); }}
                            className={`bg-white rounded-xl border transition-all duration-300 ${isCompleted ? 'border-green-200 bg-green-50/30' : 'border-slate-100 hover:border-[#13c8ec]/30'
                                } ${isExpanded ? 'shadow-[var(--shadow-antigravity)]' : 'shadow-sm hover:shadow-md'} ${isDragging ? 'opacity-40 scale-95' : ''} ${isDragOver ? 'ring-2 ring-[#13c8ec] ring-offset-2' : ''}`}
                        >
                            {/* Main Row */}
                            <div
                                className="flex items-center gap-4 px-5 py-4 cursor-pointer"
                                onClick={() => !isEditing && setExpandedId(isExpanded ? null : goal.id)}
                            >
                                {filter === 'all' && (
                                    <div className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 transition-colors" title="Drag to reorder">
                                        <GripVertical size={16} />
                                    </div>
                                )}
                                <span className="text-sm font-bold text-slate-400 w-8 text-center shrink-0">{idx + 1}</span>

                                <div className="flex-1 min-w-0">
                                    {isEditing ? (
                                        <input
                                            value={editData.title}
                                            onChange={(e) => setEditData(prev => ({ ...prev, title: e.target.value }))}
                                            className="w-full px-3 py-1 rounded-lg border border-slate-200 outline-none text-sm font-bold"
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    ) : (
                                        <h4 className={`font-bold text-slate-900 truncate ${isCompleted ? 'line-through text-slate-500' : ''}`}>
                                            {goal.title}
                                        </h4>
                                    )}
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {goal.category || 'General'}
                                        {goal.dueDate && (
                                            <span className={`ml-2 inline-flex items-center gap-1 ${new Date(goal.dueDate) < new Date() && !isCompleted
                                                    ? 'text-red-500 font-bold'
                                                    : 'text-slate-400'
                                                }`}>
                                                <Calendar size={10} />
                                                {new Date(goal.dueDate) < new Date() && !isCompleted ? '⚠️ OVERDUE' : `Due ${new Date(goal.dueDate).toLocaleDateString()}`}
                                            </span>
                                        )}
                                    </p>
                                </div>

                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${diff.bg} ${diff.text}`}>
                                    {diff.label}
                                </span>
                                <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-full flex items-center gap-1">
                                    <Zap size={10} /> {getXP(goal.difficulty)} XP
                                </span>

                                {isCompleted && <span className="text-green-500 text-xs font-bold">✅</span>}

                                <div className="flex items-center gap-1 shrink-0">
                                    {isEditing ? (
                                        <>
                                            <button onClick={(e) => { e.stopPropagation(); handleSaveEdit(goal.id); }} className="p-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200"><Save size={14} /></button>
                                            <button onClick={(e) => { e.stopPropagation(); setEditingId(null); }} className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"><X size={14} /></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={(e) => { e.stopPropagation(); handleStartEdit(goal); }} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"><Edit3 size={14} /></button>
                                            <button onClick={(e) => { e.stopPropagation(); handleDelete(goal.id); }} className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                                        </>
                                    )}
                                    {isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                                </div>
                            </div>

                            {/* Expanded Note Section */}
                            {isExpanded && (
                                <div className="px-5 pb-5 pt-0 border-t border-slate-50">
                                    <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                                            <FileText size={12} /> Note
                                        </div>
                                        {isEditing ? (
                                            <textarea
                                                value={editData.note}
                                                onChange={(e) => setEditData(prev => ({ ...prev, note: e.target.value }))}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none text-sm resize-none"
                                                rows={3}
                                            />
                                        ) : (
                                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                                                {goal.note || 'No notes for this topic.'}
                                            </p>
                                        )}
                                    </div>
                                    {isCompleted && goal.completionNote && (
                                        <div className="mt-3 p-4 bg-green-50 rounded-xl">
                                            <div className="flex items-center gap-2 text-xs font-bold text-green-600 uppercase tracking-wide mb-2">
                                                ✅ Completion Note
                                            </div>
                                            <p className="text-sm text-green-800 leading-relaxed whitespace-pre-wrap">{goal.completionNote}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
