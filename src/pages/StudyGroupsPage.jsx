import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getAllProfiles, sendMessage, subscribeToMessages } from '../services/firestore';
import { db, APP_ID } from '../firebase';
import { collection, addDoc, getDocs, query, where, doc, updateDoc, getDoc } from 'firebase/firestore';
import { Users, Crown, Plus, Copy, LogIn, Trophy, Zap, Flame, CheckCircle, Send, MessageCircle } from 'lucide-react';

const groupsCol = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'studyGroups');

export default function StudyGroupsPage() {
    const { user, profile } = useAuth();
    const [groups, setGroups] = useState([]);
    const [myGroup, setMyGroup] = useState(null);
    const [groupMembers, setGroupMembers] = useState([]);
    const [newGroupName, setNewGroupName] = useState('');
    const [joinCode, setJoinCode] = useState('');
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);
    const [message, setMessage] = useState('');
    const [copied, setCopied] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const chatEndRef = useRef(null);

    useEffect(() => { loadGroups(); }, [user]);

    const loadGroups = async () => {
        const snap = await getDocs(groupsCol());
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setGroups(all);
        const mine = all.find(g => g.members?.includes(user.uid));
        setMyGroup(mine || null);
        if (mine) {
            const profiles = await getAllProfiles();
            setGroupMembers(profiles.filter(p => mine.members.includes(p.uid)));
        }
    };

    const handleCreate = async () => {
        if (!newGroupName.trim()) return;
        setCreating(true);
        const code = Math.random().toString(36).slice(2, 8).toUpperCase();
        await addDoc(groupsCol(), {
            name: newGroupName.trim(),
            code,
            createdBy: user.uid,
            members: [user.uid],
            createdAt: new Date().toISOString(),
        });
        setNewGroupName('');
        setCreating(false);
        setMessage('✅ Group created!');
        await loadGroups();
    };

    const handleJoin = async () => {
        if (!joinCode.trim()) return;
        setJoining(true);
        const snap = await getDocs(groupsCol());
        const match = snap.docs.find(d => d.data().code === joinCode.trim().toUpperCase());
        if (match) {
            const data = match.data();
            if (!data.members.includes(user.uid)) {
                await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'studyGroups', match.id), {
                    members: [...data.members, user.uid],
                });
            }
            setMessage('✅ Joined group!');
        } else {
            setMessage('❌ Invalid code');
        }
        setJoinCode('');
        setJoining(false);
        await loadGroups();
    };

    const copyCode = () => {
        navigator.clipboard.writeText(myGroup?.code || '');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Real-time chat listener
    useEffect(() => {
        if (!myGroup) return;
        const unsub = subscribeToMessages(myGroup.id, (msgs) => {
            setChatMessages(msgs);
            setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        });
        return () => unsub();
    }, [myGroup?.id]);

    const handleSendChat = async () => {
        if (!chatInput.trim() || !myGroup) return;
        await sendMessage(myGroup.id, {
            text: chatInput.trim(),
            uid: user.uid,
            username: profile?.username || 'Anonymous',
            photoURL: profile?.photoURL || null,
        });
        setChatInput('');
    };

    const sortedMembers = [...groupMembers].sort((a, b) => (b.totalXP || 0) - (a.totalXP || 0));

    return (
        <div className="max-w-4xl mx-auto animate-fadeInUp">
            <div className="mb-10">
                <h1 className="text-5xl font-black tracking-tight text-slate-900 mb-2">👥 Study Groups</h1>
                <p className="text-slate-500 text-lg font-semibold">Team up, compete, and study together.</p>
            </div>

            {message && (
                <div className="mb-6 px-6 py-3 bg-green-50 border border-green-100 rounded-xl text-sm font-bold text-green-700 animate-scaleIn">
                    {message}
                </div>
            )}

            {myGroup ? (
                <div>
                    {/* Group Info */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-[var(--shadow-soft)] mb-6 animate-fadeInUp">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-3xl font-black text-slate-900">{myGroup.name}</h2>
                                <p className="text-slate-500 font-medium">{myGroup.members.length} members</p>
                            </div>
                            <button
                                onClick={copyCode}
                                className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-sm text-slate-700 transition-colors"
                            >
                                <Copy size={14} />
                                {copied ? 'Copied!' : `Code: ${myGroup.code}`}
                            </button>
                        </div>

                        {/* Group Leaderboard */}
                        <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                            <Trophy size={18} className="text-yellow-500" /> Group Leaderboard
                        </h3>
                        <div className="flex flex-col gap-2">
                            {sortedMembers.map((m, idx) => {
                                const isMe = m.uid === user.uid;
                                return (
                                    <div key={m.uid} className={`flex items-center gap-4 p-4 rounded-xl transition-all ${isMe ? 'bg-[#13c8ec]/5 border-l-4 border-l-[#13c8ec]' : 'bg-slate-50 hover:bg-slate-100'}`}>
                                        <div className={`size-8 rounded-full flex items-center justify-center font-bold text-sm ${idx === 0 ? 'bg-yellow-100 text-yellow-600' : idx === 1 ? 'bg-slate-200 text-slate-600' : idx === 2 ? 'bg-orange-100 text-orange-600' : 'text-slate-400'}`}>
                                            {idx === 0 ? <Crown size={14} /> : idx + 1}
                                        </div>
                                        {m.photoURL ? (
                                            <img src={m.photoURL} alt="" className="size-10 rounded-full object-cover" />
                                        ) : (
                                            <div className="size-10 rounded-full bg-gradient-to-br from-[#13c8ec] to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                                                {m.username?.[0]?.toUpperCase() || '?'}
                                            </div>
                                        )}
                                        <div className="flex-1">
                                            <span className="font-bold text-slate-900">{isMe ? 'You' : m.username || 'Anonymous'}</span>
                                            {isMe && <span className="text-[10px] text-[#13c8ec] font-bold ml-2">THAT'S YOU!</span>}
                                        </div>
                                        <span className="font-bold text-purple-600 flex items-center gap-1"><Zap size={14} />{m.totalXP || 0} XP</span>
                                        <span className="font-bold text-orange-600 flex items-center gap-1"><Flame size={14} />{m.streak || 0}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Real-time Chat */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[var(--shadow-soft)] animate-fadeInUp">
                        <h3 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2">
                            <MessageCircle size={18} className="text-blue-500" /> Group Chat
                        </h3>
                        <div className="h-72 overflow-y-auto flex flex-col gap-2 mb-4 p-3 bg-slate-50 rounded-xl">
                            {chatMessages.length === 0 && (
                                <p className="text-center text-slate-400 text-sm py-8">No messages yet. Say hi! 👋</p>
                            )}
                            {chatMessages.map(msg => {
                                const isMe = msg.uid === user.uid;
                                return (
                                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-gradient-to-r from-[#13c8ec] to-blue-500 text-white rounded-br-sm' : 'bg-white border border-slate-100 text-slate-800 rounded-bl-sm shadow-sm'}`}>
                                            {!isMe && <p className="text-[10px] font-bold text-purple-500 mb-0.5">{msg.username}</p>}
                                            <p className="font-medium">{msg.text}</p>
                                            <p className={`text-[9px] mt-1 ${isMe ? 'text-white/60' : 'text-slate-400'}`}>
                                                {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={chatEndRef} />
                        </div>
                        <div className="flex gap-2">
                            <input
                                value={chatInput}
                                onChange={e => setChatInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                                placeholder="Type a message..."
                                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium outline-none focus:border-[#13c8ec]"
                            />
                            <button
                                onClick={handleSendChat}
                                className="size-10 rounded-xl bg-gradient-to-r from-[#13c8ec] to-blue-500 text-white flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                            >
                                <Send size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Create Group */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-[var(--shadow-soft)] animate-fadeInUp stagger-1">
                        <div className="size-14 rounded-2xl bg-gradient-to-br from-[#13c8ec] to-blue-500 flex items-center justify-center text-white mb-4 shadow-md">
                            <Plus size={24} />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">Create a Group</h3>
                        <p className="text-sm text-slate-500 mb-6">Start a study group and invite your friends with a join code.</p>
                        <input
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="Group name..."
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium mb-4 outline-none focus:border-[#13c8ec]"
                            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                        />
                        <button
                            onClick={handleCreate}
                            disabled={creating}
                            className="w-full py-3 bg-gradient-to-r from-[#13c8ec] to-blue-500 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                        >
                            {creating ? 'Creating...' : 'Create Group'}
                        </button>
                    </div>

                    {/* Join Group */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-[var(--shadow-soft)] animate-fadeInUp stagger-2">
                        <div className="size-14 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white mb-4 shadow-md">
                            <LogIn size={24} />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">Join a Group</h3>
                        <p className="text-sm text-slate-500 mb-6">Enter the 6-character invite code from your friend.</p>
                        <input
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            placeholder="Enter code (e.g. A1B2C3)"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold uppercase tracking-widest mb-4 outline-none focus:border-purple-500 text-center"
                            maxLength={6}
                            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                        />
                        <button
                            onClick={handleJoin}
                            disabled={joining}
                            className="w-full py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                        >
                            {joining ? 'Joining...' : 'Join Group'}
                        </button>
                    </div>
                </div>
            )}

            <div className="h-20" />
        </div>
    );
}
