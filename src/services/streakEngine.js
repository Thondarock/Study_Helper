/**
 * Streak Engine v2
 * 
 * Rules:
 *  - Must complete at least 1 task/day to maintain streak
 *  - 0 tasks completed today → streak resets to 0
 *  - 1 task completed → streak + 1
 *  - 2+ tasks completed → streak + 1 (bonus XP handled elsewhere)
 */

function dateOnly(d) {
    const dt = new Date(d);
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function calculateStreak(lastActiveDate, currentStreak, tasksCompletedToday = 0) {
    const today = dateOnly(new Date());

    if (!lastActiveDate) {
        // First ever activity
        return {
            newStreak: tasksCompletedToday > 0 ? 1 : 0,
            lastActiveDate: today.toISOString(),
        };
    }

    const lastActive = dateOnly(lastActiveDate);
    const diffMs = today.getTime() - lastActive.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    let newStreak;
    if (diffDays === 0) {
        // Same day — maintain or set streak based on task completion
        newStreak = tasksCompletedToday > 0 ? Math.max(currentStreak, 1) : currentStreak;
    } else if (diffDays === 1) {
        // Yesterday → today: continue streak if completed at least 1 task
        newStreak = tasksCompletedToday > 0 ? (currentStreak || 0) + 1 : 0;
    } else {
        // Missed days → reset
        newStreak = tasksCompletedToday > 0 ? 1 : 0;
    }

    return { newStreak, lastActiveDate: today.toISOString() };
}

/**
 * XP Scoring by difficulty
 */
export const XP_MAP = {
    beginner: 20,
    intermediate: 30,
    advanced: 50,
};

export function getXP(difficulty) {
    const d = (difficulty || '').toLowerCase();
    return XP_MAP[d] || 20;
}

/**
 * Bonus XP for extra tasks beyond the daily 2
 */
export function getBonusXP(tasksCompletedToday) {
    if (tasksCompletedToday <= 2) return 0;
    // +10 bonus XP for each extra task beyond 2
    return (tasksCompletedToday - 2) * 10;
}

/**
 * Gets the day-of-week indicators for the current streak
 */
export function getStreakDays(streak) {
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const today = new Date().getDay();
    const result = [];

    for (let i = 6; i >= 0; i--) {
        const dayIdx = (today - i + 7) % 7;
        result.push({
            label: days[dayIdx],
            active: i < streak,
        });
    }
    return result;
}

/**
 * Celebration messages based on completion count
 */
const celebrations = [
    { min: 1, messages: ['🎯 First one down!', '✅ Great start!', '💪 One step closer!'] },
    { min: 2, messages: ['🔥 Double tap! Both tasks done!', '⚡ Perfect day!', '🏆 Champion mode!'] },
    { min: 3, messages: ['🚀 Overachiever alert!', '💎 Bonus XP earned!', '🌟 Unstoppable!'] },
    { min: 5, messages: ['👑 Legendary grind!', '🎆 On fire today!', '💫 Study machine!'] },
];

export function getCelebration(tasksCompletedToday) {
    let pool = celebrations[0].messages;
    for (const tier of celebrations) {
        if (tasksCompletedToday >= tier.min) pool = tier.messages;
    }
    return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Motivational messages for next day preview
 */
const motivations = [
    "Tomorrow's a new chance to level up 🚀",
    "Consistency beats intensity. See you tomorrow! 💪",
    "You're building something amazing, one day at a time ✨",
    "The streak doesn't build itself — come back tomorrow! 🔥",
    "Small daily wins = massive results 📈",
];

export function getMotivation() {
    return motivations[Math.floor(Math.random() * motivations.length)];
}
