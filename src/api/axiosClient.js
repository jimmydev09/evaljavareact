// src/api/axiosClient.js
import axios from 'axios';
const base = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

const axiosClient = axios.create({
    baseURL: base,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    timeout: 150000,
});

// Auth token interceptor
axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Client session id generator
function getClientSessionId() {
    let sid = localStorage.getItem('clientSessionId');
    if (!sid) {
        sid = (crypto?.randomUUID && crypto.randomUUID()) || Math.random().toString(36).slice(2);
        localStorage.setItem('clientSessionId', sid);
    }
    return sid;
}

// Añade X-Client-Session para endpoints de examen / proctor
axiosClient.interceptors.request.use((config) => {
    config.headers = config.headers || {};
    const url = config.url || '';
    if (url.startsWith('/exams') || url.startsWith('/proctor')) {
        config.headers['X-Client-Session'] = getClientSessionId();
    }
    return config;
});

export default axiosClient;