/* =============================================
   Desktop Notifications
   ============================================= */
const Notifier = (() => {
    function send(title, body) {
        // Try Electron native notifications first
        if (window.electronAPI && window.electronAPI.isElectron) {
            window.electronAPI.showNotification(title, body);
            return;
        }
        // Fallback to web Notification API
        if ('Notification' in window) {
            if (Notification.permission === 'granted') {
                new Notification(title, { body, icon: '📚' });
            } else if (Notification.permission !== 'denied') {
                Notification.requestPermission().then(p => {
                    if (p === 'granted') new Notification(title, { body });
                });
            }
        }
    }

    function requestPermission() {
        if (!window.electronAPI && 'Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    return { send, requestPermission };
})();
