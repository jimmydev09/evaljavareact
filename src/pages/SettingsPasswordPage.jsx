import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function SettingsPasswordPage() {
    const [oldP, setOldP] = useState('');
    const [newP, setNewP] = useState('');
    const [newP2, setNewP2] = useState('');
    const [msg, setMsg] = useState(null);
    const [err, setErr] = useState(null);
    const [loading, setLoading] = useState(false);

    const submit = async e => {
        e.preventDefault();
        if (newP !== newP2) { setErr('Las contraseñas no coinciden'); return; }
        setLoading(true); setMsg(null); setErr(null);
        try {
            await axiosClient.post('/users/password/change', { oldPassword: oldP, newPassword: newP });
            setMsg('Contraseña actualizada.');
            setOldP(''); setNewP(''); setNewP2('');
        } catch (e) {
            setErr(e?.response?.data?.message || 'No se pudo cambiar la contraseña.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 480, margin:'2rem auto' }}>
            <h2>Configuración ▸ Cambiar contraseña</h2>
            <form onSubmit={submit}>
                <label>Contraseña actual</label>
                <input type="password" value={oldP} onChange={e=>setOldP(e.target.value)} required style={{ width:'100%', padding:8, marginTop:6 }}/>
                <label style={{ display:'block', marginTop:10 }}>Nueva contraseña</label>
                <input type="password" value={newP} onChange={e=>setNewP(e.target.value)} required style={{ width:'100%', padding:8, marginTop:6 }}/>
                <label style={{ display:'block', marginTop:10 }}>Confirmar nueva contraseña</label>
                <input type="password" value={newP2} onChange={e=>setNewP2(e.target.value)} required style={{ width:'100%', padding:8, marginTop:6 }}/>
                <button type="submit" disabled={loading} style={{ marginTop:12 }}>{loading ? 'Guardando…' : 'Guardar'}</button>
            </form>
            {msg && <p style={{ color:'green', marginTop:8 }}>{msg}</p>}
            {err && <p style={{ color:'red', marginTop:8 }}>{err}</p>}
        </div>
    );
}
