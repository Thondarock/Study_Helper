// Browser Notification Service for StudyFloat

let notificationPermission = 'default';

export const requestNotificationPermission = async () => {
    if (!('Notification' in window)) return 'denied';
    const result = await Notification.requestPermission();
    notificationPermission = result;
    return result;
};

export const sendNotification = (title, body, icon = '📚') => {
    if (notificationPermission !== 'granted') return;
    try {
        new Notification(title, {
            body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: title, // Prevent duplicate notifications
        });
    } catch (e) {
        console.log('Notification failed:', e);
    }
};

// Study reminder — called from settings
let reminderInterval = null;

export const startStudyReminders = (intervalMinutes = 60) => {
    stopStudyReminders();
    reminderInterval = setInterval(() => {
        sendNotification('📖 Time to Study!', 'Your syllabus is waiting. Keep the streak alive!');
    }, intervalMinutes * 60 * 1000);
};

export const stopStudyReminders = () => {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
};

// Streak warning
export const sendStreakWarning = (streak) => {
    if (streak > 0) {
        sendNotification('🔥 Streak Warning!', `Your ${streak}-day streak will expire if you don't study today!`);
    }
};

// Pomodoro notifications
export const sendPomodoroEnd = (mode) => {
    if (mode === 'focus') {
        sendNotification('☕ Focus Complete!', 'Great work! Time for a break.');
    } else {
        sendNotification('🎯 Break Over!', 'Ready to focus again? Let\'s go!');
    }
};

// Check if notifications are supported and enabled
export const getNotificationStatus = () => {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission;
};
