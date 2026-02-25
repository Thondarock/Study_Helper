import {
    collection, doc, addDoc, getDocs, updateDoc, getDoc, setDoc,
    query, orderBy, deleteDoc, where, onSnapshot, limit as firestoreLimit
} from 'firebase/firestore';
import { db, APP_ID } from '../firebase';

// === GOALS (Topics from syllabus) ===
const goalsPath = (uid) => collection(db, 'artifacts', APP_ID, 'users', uid, 'goals');

export const addGoal = (uid, goal) =>
    addDoc(goalsPath(uid), {
        ...goal,
        status: goal.status || 'Pending',
        completionNote: '',
        completedAt: null,
        assignedDate: goal.assignedDate || null,
        order: goal.order || Date.now(),
        createdAt: new Date().toISOString(),
    });

export const getGoals = async (uid) => {
    const snap = await getDocs(query(goalsPath(uid), orderBy('order', 'asc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const updateGoal = (uid, goalId, data) =>
    updateDoc(doc(db, 'artifacts', APP_ID, 'users', uid, 'goals', goalId), data);

export const deleteGoal = (uid, goalId) =>
    deleteDoc(doc(db, 'artifacts', APP_ID, 'users', uid, 'goals', goalId));

export const batchAddGoals = async (uid, goals) => {
    const promises = goals.map((g, i) => addGoal(uid, { ...g, order: i }));
    return Promise.all(promises);
};

// === LOGS (Journal & Daily Summaries) ===
const logsPath = (uid) => collection(db, 'artifacts', APP_ID, 'users', uid, 'logs');

export const addLog = (uid, log) =>
    addDoc(logsPath(uid), { ...log, createdAt: new Date().toISOString() });

export const getLogs = async (uid) => {
    const snap = await getDocs(query(logsPath(uid), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

// === DAILY TASK ASSIGNMENTS ===
// Assign 1-2 topics per day from pending goals
export const assignDailyTasks = async (uid, goals) => {
    const todayStr = new Date().toDateString();
    const pending = goals.filter(g => g.status === 'Pending' && !g.assignedDate);
    const alreadyAssigned = goals.filter(g => g.assignedDate === todayStr && g.status !== 'Completed');

    // If already have assigned tasks for today, don't reassign
    if (alreadyAssigned.length > 0) return alreadyAssigned;

    // Pick the next 2 pending topics (in CSV order)
    const toAssign = pending.slice(0, 2);
    for (const goal of toAssign) {
        await updateGoal(uid, goal.id, { assignedDate: todayStr });
        goal.assignedDate = todayStr;
    }
    return toAssign;
};

// === PROFILES ===
const profilesCol = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'profiles');

export const getProfile = async (uid) => {
    const snap = await getDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'profiles', uid));
    return snap.exists() ? snap.data() : null;
};

export const updateProfile = (uid, data) =>
    updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'profiles', uid), data);

export const getAllProfiles = async () => {
    const snap = await getDocs(profilesCol());
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const resetMyStats = (uid) =>
    updateProfile(uid, {
        streak: 0,
        totalXP: 0,
        totalTasksCompleted: 0,
        lastActiveDate: null,
    });

// === SPACED REPETITION ===
const REVIEW_INTERVALS = [1, 3, 7, 14]; // days after completion

export const scheduleReview = async (uid, goalId, completedAt) => {
    const reviewDates = REVIEW_INTERVALS.map(days => {
        const d = new Date(completedAt);
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
    });
    await updateGoal(uid, goalId, { reviewDates, lastReviewedAt: null });
};

export const getDueReviews = (goals) => {
    const today = new Date().toISOString().slice(0, 10);
    return goals.filter(g => {
        if (g.status !== 'Completed' || !g.reviewDates) return false;
        return g.reviewDates.some(d => d <= today && d !== g.lastReviewedAt);
    });
};

export const markReviewed = async (uid, goalId) => {
    const today = new Date().toISOString().slice(0, 10);
    await updateGoal(uid, goalId, { lastReviewedAt: today });
};

// === STUDY GROUP CHAT ===
const messagesPath = (groupId) =>
    collection(db, 'artifacts', APP_ID, 'public', 'data', 'groups', groupId, 'messages');

export const sendMessage = async (groupId, message) => {
    await addDoc(messagesPath(groupId), {
        ...message,
        createdAt: new Date().toISOString(),
    });
};

export const subscribeToMessages = (groupId, callback) => {
    const q = query(messagesPath(groupId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
        const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(msgs);
    });
};

// === PROFILE MANAGEMENT (username check) ===
export const checkUsernameAvailable = async (username, currentUid) => {
    const profilesCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'profiles');
    const snap = await getDocs(profilesCol);
    return !snap.docs.some(d => {
        const data = d.data();
        return data.username?.toLowerCase() === username.toLowerCase() && data.uid !== currentUid;
    });
};

// === QUIZ RESULTS ===
const quizResultsPath = (uid) =>
    collection(db, 'artifacts', APP_ID, 'users', uid, 'quizResults');

export const saveQuizResult = async (uid, result) => {
    await addDoc(quizResultsPath(uid), {
        ...result,
        createdAt: new Date().toISOString(),
    });
};

export const getQuizResults = async (uid) => {
    const snap = await getDocs(query(quizResultsPath(uid), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};
