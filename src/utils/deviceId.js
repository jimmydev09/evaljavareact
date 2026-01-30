export function getDeviceId() {
    try {
        let id = localStorage.getItem('deviceId');
        if (!id) {
            id = (crypto.randomUUID && crypto.randomUUID())
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`;
            localStorage.setItem('deviceId', id);
        }
        return id;
    } catch {
        return navigator.userAgent;
    }
}