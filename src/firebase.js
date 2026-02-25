// Firebase Configuration
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyD_Y5_YW0-2nRMbQNCz9qaRUYJOUyQpLrw",
    authDomain: "streak-app-2026.firebaseapp.com",
    projectId: "streak-app-2026",
    storageBucket: "streak-app-2026.firebasestorage.app",
    messagingSenderId: "749657144074",
    appId: "1:749657144074:web:17209097f66d216c0918f3"
};

// Guard against duplicate initialization during HMR
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// App ID used in Firestore path structure
export const APP_ID = "antigravity-study-engine";
