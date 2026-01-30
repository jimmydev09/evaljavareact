// src/context/AuthContext.jsx
/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { useNavigate } from 'react-router-dom';

export const AuthContext = createContext({
    user: null,
    loading: true,
    login: async () => {},
    logout: () => {},
});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // Verificar si hay token
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            axiosClient.defaults.headers.Authorization = `Bearer ${token}`;
            axiosClient
                .get('/users/me')
                .then(res => {
                    const { username, role } = res.data;
                    setUser({ username, role, token });
                })
                .catch(() => {
                    localStorage.removeItem('token');
                    setUser(null);
                })
                .finally(() => {
                    setLoading(false);
                });
        } else {
            setLoading(false);
        }
    }, []);

    // Función para iniciar sesión
    const login = async (username, password) => {
        const { data } = await axiosClient.post('/users/login', { username, password });
        const { token, role } = data;
        localStorage.setItem('token', token);
        axiosClient.defaults.headers.Authorization = `Bearer ${token}`;
        setUser({ username: data.username, role, token });
        // Redirigir según rol
        navigate(role === 'TEACHER' ? '/classrooms/create' : '/classrooms', { replace: true });
    };

    // Función para cerrar sesión
    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        navigate('/login', { replace: true });
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
