import React, { useEffect, useState, useContext } from 'react';
import axiosClient from '../api/axiosClient';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function SubmissionsPage() {
    const { user } = useContext(AuthContext);
    const [subs, setSubs] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        // Para alumno, trae mis entregas
        axiosClient.get('/submissions/my-submissions')
            .then(res => setSubs(res.data))
            .catch(() => setError('Error al cargar entregas'));
    }, []);

    if (error) return <p style={{ color:'red' }}>{error}</p>;

    return (
        <div style={{ padding: 16, maxWidth: 1000, margin:'0 auto' }}>
            <h2>Mis Entregas</h2>

            {subs.length === 0 ? (
                <p>No tienes entregas.</p>
            ) : (
                <table width="100%" cellPadding="8" style={{ borderCollapse:'collapse', border:'1px solid #ddd' }}>
                    <thead>
                    <tr>
                        {['Examen','Enviado','Calificado','Nota','Comentario','Detalle'].map(h => (
                            <th key={h} style={{ textAlign:'left', borderBottom:'1px solid #ddd' }}>{h}</th>
                        ))}
                    </tr>
                    </thead>
                    <tbody>
                    {subs.map(s => (
                        <tr key={s.id}>
                            <td style={{ borderBottom:'1px solid #f0f0f0' }}>{s.examTitle}</td>
                            <td style={{ borderBottom:'1px solid #f0f0f0' }}>{fmt(s.submittedAt)}</td>
                            <td style={{ borderBottom:'1px solid #f0f0f0' }}>{fmt(s.gradedAt)}</td>
                            <td style={{ borderBottom:'1px solid #f0f0f0' }}>{s.nota ?? '—'}</td>
                            <td style={{ borderBottom:'1px solid #f0f0f0', maxWidth:320 }}>
                                <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                    {s.comentarioDocente || '—'}
                                </div>
                            </td>
                            <td style={{ borderBottom:'1px solid #f0f0f0' }}>
                                <Link to={`/my-submissions/${s.id}`}>Ver</Link>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
