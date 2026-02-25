import { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, APP_ID } from '../firebase';

const AuthContext = createContext(null);

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [needsUsername, setNeedsUsername] = useState(false);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
            console.log('Auth state changed:', firebaseUser?.email || 'signed out');
            setUser(firebaseUser);
            if (firebaseUser) {
                try {
                    const profileRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'profiles', firebaseUser.uid);
                    const profileSnap = await getDoc(profileRef);
                    if (profileSnap.exists()) {
                        setProfile(profileSnap.data());
                        setNeedsUsername(false);
                    } else {
                        console.log('No profile found, prompting for username');
                        setNeedsUsername(true);
                    }
                } catch (err) {
                    console.error('Profile fetch error:', err);
                    // Still allow the user in — just prompt for username
                    setNeedsUsername(true);
                }
            } else {
                setProfile(null);
                setNeedsUsername(false);
            }
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const loginWithGoogle = async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            console.log('Sign-in successful:', result.user.email);
        } catch (err) {
            console.error('Login failed:', err.code, err.message);
        }
    };

    const logout = async () => {
        await signOut(auth);
        setProfile(null);
    };

    const saveUsername = async (username) => {
        if (!user) return;
        const profileRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'profiles', user.uid);
        const profileData = {
            uid: user.uid,
            username,
            displayName: user.displayName || username,
            photoURL: user.photoURL || '',
            email: user.email || '',
            streak: 0,
            lastActiveDate: null,
            totalTasksCompleted: 0,
            totalXP: 0,
            createdAt: new Date().toISOString(),
        };
        await setDoc(profileRef, profileData);
        setProfile(profileData);
        setNeedsUsername(false);
    };

    return (
        <AuthContext.Provider value={{ user, profile, setProfile, loading, needsUsername, loginWithGoogle, logout, saveUsername }}>
            {children}
        </AuthContext.Provider>
    );
}
