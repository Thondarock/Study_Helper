import { createContext, useContext, useState, useEffect } from 'react';

const DarkModeContext = createContext(null);

export function useDarkMode() {
    return useContext(DarkModeContext);
}

export function DarkModeProvider({ children }) {
    const [dark, setDark] = useState(() => {
        return localStorage.getItem('studyfloat_dark_mode') === 'true';
    });

    useEffect(() => {
        localStorage.setItem('studyfloat_dark_mode', dark);
        if (dark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [dark]);

    const toggle = () => setDark(prev => !prev);

    return (
        <DarkModeContext.Provider value={{ dark, toggle }}>
            {children}
        </DarkModeContext.Provider>
    );
}
