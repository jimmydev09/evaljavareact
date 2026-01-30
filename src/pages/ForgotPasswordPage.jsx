import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function ForgotPasswordPage() {
    const [value, setValue] = useState('');
    const [msg, setMsg] = useState(null);
    const [err, setErr] = useState(null);
    const [loading, setLoading] = useState(false);

    const submit = async e => {
        e.preventDefault();
        setLoading(true); setMsg(null); setErr(null);
        try {
            await axiosClient.post('/users/password/forgot', { emailOrUsername: value });
            setMsg('Si el usuario existe, te enviamos un correo con instrucciones.');
        } catch {
            setErr('No se pudo procesar la solicitud.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 420, margin:'2rem auto' }}>
            <h2>Recuperar contraseña</h2>
            <form onSubmit={submit}>
                <label>Email o usuario</label>
                <input
                    type="text"
                    value={value}
                    onChange={e=>setValue(e.target.value)}
                    required
                    style={{ width:'100%', padding:8, marginTop:6 }}
                />
                <button type="submit" disabled={loading} style={{ marginTop:12 }}>
                    {loading ? 'Enviando…' : 'Enviar enlace de restablecimiento'}
                </button>
            </form>
            {msg && <p style={{ color:'green', marginTop:8 }}>{msg}</p>}
            {err && <p style={{ color:'red', marginTop:8 }}>{err}</p>}
        </div>
    );
}