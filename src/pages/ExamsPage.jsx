
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

function fmt(dt) {
    if (!dt) return '—';
    try { return new Date(dt).toLocaleString(); } catch { return '—'; }
}

function pill(color, text) {
    return (
        <span style={{
            display: 'inline-block',
            padding: '2px 8px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            background: color === 'green' ? '#e9f7ef' : color === 'yellow' ? '#fff8e1' : '#eef2ff',
            color: color === 'green' ? '#1e7d45' : color === 'yellow' ? '#7a5a00' : '#1e3a8a',
        }}>
      {text}
    </span>
    );
}

function Toast({ type='info', title, message, onClose }) {
    const bg = type === 'error' ? '#fdecea' : type === 'success' ? '#e7f5ee' : '#eef2ff';
    const color = type === 'error' ? '#a61b1b' : type === 'success' ? '#1e7d45' : '#1e3a8a';
    return (
        <div style={{ background: bg, color, padding: '10px 12px', borderRadius: 8, marginBottom: 12, border: '1px solid #ddd', position: 'relative' }}>
            <strong>{title}</strong>
            {message && <div style={{ marginTop: 4 }}>{message}</div>}
            <button onClick={onClose} style={{ position: 'absolute', right: 8, top: 8, background: 'transparent', border: 0, cursor: 'pointer' }}>✕</button>
        </div>
    );
}

export default function ExamsPage() {
    const { user } = useContext(AuthContext);
    const isTeacher = user?.role === 'TEACHER';

    const location = useLocation();
    const navigate = useNavigate();

    const [toast, setToast] = useState(location.state?.toast || null);

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [startingId, setStartingId] = useState(null);

    useEffect(() => {
        if (location.state?.toast) {

            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location, navigate]);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        const url = isTeacher ? '/exams/teacher' : '/exams/student';
        axiosClient.get(url)
            .then(res => { if (mounted) setItems(res.data || []); })
            .catch(() => { if (mounted) setItems([]); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, [isTeacher]);

    const rows = useMemo(() => (items || []), [items]);

    const startExam = async (examId) => {
        if (startingId) return;
        setStartingId(examId);
        try {
            // intenta iniciar la sesión/examen en backend; ajustar endpoint si aplica
            await axiosClient.post(`/exams/${examId}/start`);
            // navegar a la página del examen (donde está TakeExamPage / ProctorCamera)
            navigate(`/exams/${examId}`);
        } catch (e) {
            const msg = e?.response?.data?.message || 'No se pudo iniciar el examen';
            alert(msg);
        } finally {
            setStartingId(null);
        }
    };

    if (loading) return <p style={{ margin: '1rem' }}>Cargando…</p>;

    return (
        <div style={{ padding: '1rem', maxWidth: 960, margin: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2>{isTeacher ? 'Mis exámenes' : 'Exámenes disponibles'}</h2>
                {!isTeacher && (
                    <Link to="/my-submissions">
                        <button>Mis entregas</button>
                    </Link>
                )}
            </div>

            {toast && (
                <Toast
                    type={toast.type}
                    title={toast.title}
                    message={toast.message}
                    onClose={() => setToast(null)}
                />
            )}

            <div style={{ marginTop: 12 }}>
                {rows.length === 0 ? (
                    <p>No hay exámenes.</p>
                ) : (
                    <table width="100%" cellPadding={10} style={{ borderCollapse: 'collapse' }}>
                        <thead>
                        <tr style={{ background: '#f6f7fb' }}>
                            <th align="left">Título</th>
                            <th align="left">Aula</th>
                            <th align="left">Inicio</th>
                            <th align="left">Fin</th>
                            {isTeacher ? <th align="center">Entregas</th> : <th align="center">Estado</th>}
                            <th align="center">Acciones</th>
                        </tr>
                        </thead>
                        <tbody>
                        {rows.map(e => {
                            const now = Date.now();
                            const start = e.startAt ? new Date(e.startAt).getTime() : null;
                            const end = e.endAt ? new Date(e.endAt).getTime() : null;

                            let stateEl = pill('yellow', 'Sin ventana');
                            if (start && end) {
                                if (now < start) stateEl = pill('yellow', 'Aún no abre');
                                else if (now > end) stateEl = pill('red', 'Cerrado');
                                else stateEl = pill('green', 'Abierto');
                            }

                            const submitted = e.submitted === true;

                            return (
                                <tr key={e.id} style={{ borderTop: '1px solid #eee' }}>
                                    <td>
                                        <div style={{ fontWeight: 700 }}>{e.title}</div>
                                        {e.description && <div style={{ fontSize: 13, color: '#666' }}>{e.description}</div>}
                                    </td>
                                    <td>{e.classroomName || (e.classroom && e.classroom.name) || '—'}</td>
                                    <td style={{ fontSize: 13, color: '#666' }}>{fmt(e.startAt)}</td>
                                    <td style={{ fontSize: 13, color: '#666' }}>{fmt(e.endAt)}</td>
                                    <td align="center">
                                        {isTeacher ? (typeof e.submissionsCount === 'number' ? e.submissionsCount : '—') : stateEl}
                                    </td>
                                    <td align="center">
                                        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                                            <Link to={`/exams/${e.id}`}><button>Ver</button></Link>

                                            {!isTeacher && (
                                                submitted || (end && Date.now() > end)
                                                    ? <button disabled>Rendido</button>
                                                    : <button onClick={() => startExam(e.id)} disabled={startingId === e.id}>
                                                        {startingId === e.id ? 'Abriendo…' : 'Rendir'}
                                                    </button>
                                            )}

                                            {isTeacher && (
                                                <Link to={`/exams/${e.id}/edit`}><button>Editar</button></Link>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}