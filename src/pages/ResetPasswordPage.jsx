import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

export default function ResetPasswordPage() {
    const [params] = useSearchParams();
    const token = params.get('token') || '';
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [msg, setMsg] = useState(null);
    const [err, setErr] = useState(null);
    const [loading, setLoading] = useState(false);

    const submit = async e => {
        e.preventDefault();
        if (p1 !== p2) { setErr('Las contraseñas no coinciden'); return; }
        if (!token) { setErr('Token inválido'); return; }
        setLoading(true); setMsg(null); setErr(null);
        try {
            await axiosClient.post('/users/password/reset', { token, newPassword: p1 });
            setMsg('Contraseña actualizada. Ya puedes iniciar sesión.');
        } catch (e) {
            setErr(e?.response?.data?.message || 'No se pudo restablecer la contraseña.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 420, margin:'2rem auto' }}>
            <h2>Restablecer contraseña</h2>
            <form onSubmit={submit}>
                <label>Nueva contraseña</label>
                <input type="password" value={p1} onChange={e=>setP1(e.target.value)} required style={{ width:'100%', padding:8, marginTop:6 }}/>
                <label style={{ marginTop:10, display:'block' }}>Confirmar contraseña</label>
                <input type="password" value={p2} onChange={e=>setP2(e.target.value)} required style={{ width:'100%', padding:8, marginTop:6 }}/>
                <button type="submit" disabled={loading} style={{ marginTop:12 }}>
                    {loading ? 'Guardando…' : 'Guardar nueva contraseña'}
                </button>
            </form>
            {msg && <p style={{ color:'green', marginTop:8 }}>{msg}</p>}
            {err && <p style={{ color:'red', marginTop:8 }}>{err}</p>}
            <div style={{ marginTop:10 }}><Link to="/login">Ir a Iniciar sesión</Link></div>
        </div>
    );
}