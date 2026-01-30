// src/pages/RegistrationPage.jsx

import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';
import { useNavigate } from 'react-router-dom';

export default function RegistrationPage() {
    const [username, setUsername] = useState('');
    const [email, setEmail]     = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async e => {
        e.preventDefault();
        try {

            await axiosClient.post('/users/register', { username, email, password });
            alert('Registro exitoso. Ya puedes iniciar sesión.');
            navigate('/login', { replace: true });
        } catch (err) {
            console.error(err);
            alert('Error en el registro: ' + (err.response?.data?.message || err.message));
        }
    };

    return (
        <div style={{ maxWidth: 400, margin: '2rem auto', padding: '1rem', border: '1px solid #ddd', borderRadius: 4 }}>
            <h2>Registro de Estudiante</h2>
            <form onSubmit={handleSubmit}>
                {/* Usuario */}
                <div style={{ marginBottom: 12 }}>
                    <label>Usuario</label>
                    <input
                        type="text"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                        style={{ width: '100%', padding: 8 }}
                    />
                </div>
                {/* Email */}
                <div style={{ marginBottom: 12 }}>
                    <label>Correo electrónico</label>
                    <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                        style={{ width: '100%', padding: 8 }}
                    />
                </div>
                {/* Contraseña */}
                <div style={{ marginBottom: 16 }}>
                    <label>Contraseña</label>
                    <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        style={{ width: '100%', padding: 8 }}
                    />
                </div>
                <button type="submit" style={{ padding: '0.5rem 1rem' }}>
                    Registrarme
                </button>
            </form>
        </div>
    );
}
