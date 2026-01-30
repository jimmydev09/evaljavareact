import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function ExamDetailPage() {
    const { examId } = useParams();
    const { user }   = useContext(AuthContext);
    const nav = useNavigate();
    const [exam, setExam]   = useState(null);
    const [subs, setSubs]   = useState([]);
    const [me, setMe]       = useState(null);
    const [error, setError] = useState(null);
    const [starting, setStarting] = useState(false);

    useEffect(() => {
        axiosClient.get(`/exams/${examId}`)
            .then(res => setExam(res.data))
            .catch(() => setError('No se pudo cargar el examen'));

        if (user?.role === 'TEACHER') {
            axiosClient.get(`/submissions/exam/${examId}`)
                .then(res => setSubs(res.data))
                .catch(() => setSubs([]));
        } else if (user?.role === 'STUDENT') {
            axiosClient.get(`/exams/${examId}/me`)
                .then(res => setMe(res.data))
                .catch(() => setMe(null));
        }
    }, [examId, user?.role]);

    const handleStart = async () => {
        if (starting) return;
        setStarting(true);
        try {
            const { data } = await axiosClient.get(`/exams/${examId}/me`);
            if (data.submitted) { alert('Ya enviaste este examen.'); return; }
            if (data.windowStatus !== 'OPEN') { alert('La ventana no está abierta.'); return; }
            nav(`/exams/${examId}/take`, { replace: true });
        } catch {
            if (e?.response?.status === 423) {
                     alert(e.response.data?.message || 'Este examen ya está siendo rendido en otro dispositivo con esta cuenta.');
                   } else {
                     alert('No se pudo iniciar el examen.');
                   }
        } finally {
            setStarting(false);
        }
    };

    if (error) return <p style={{ color: 'red' }}>{error}</p>;
    if (!exam)  return <p>Cargando examen…</p>;

    return (
        <div style={{ padding: '1rem', maxWidth: 900, margin: 'auto' }}>
            <h2>{exam.title}</h2>
            <p>{exam.description}</p>
            <p><strong>Ventana:</strong> {fmt(exam.startAt)} — {fmt(exam.endAt)}</p>

            {user.role === 'STUDENT' && (
                <>
                    {me?.submitted ? (
                        <div style={{ marginTop: 12, padding: 12, background: '#f6f7fb', borderRadius: 8 }}>
                            <strong>Ya enviaste este examen.</strong><br/>
                            Enviado: {me.submittedAt ? new Date(me.submittedAt).toLocaleString() : '—'}
                        </div>
                    ) : me?.windowStatus === 'OPEN' ? (
                        <button
                            style={{ marginTop: '1rem' }}
                            onClick={handleStart}
                            disabled={starting}
                        >
                            {starting ? 'Abriendo…' : 'Iniciar examen'}
                        </button>
                    ) : me?.windowStatus === 'NOT_STARTED' ? (
                        <div style={{ marginTop: 12, padding: 12, background: '#fff8e1', borderRadius: 8 }}>
                            La ventana aún no abre. Abre: {fmt(exam.startAt)}
                        </div>
                    ) : (
                        <div style={{ marginTop: 12, padding: 12, background: '#ffecec', borderRadius: 8 }}>
                            La ventana ya cerró. Cerró: {fmt(exam.endAt)}
                        </div>
                    )}
                </>
            )}

            {user.role === 'TEACHER' && (
                <>
                    <h3 style={{ marginTop: '2rem' }}>Entregas</h3>
                    {subs.length === 0 ? (
                        <p>No hay entregas aún.</p>
                    ) : (
                        <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: 'collapse' }}>
                            <thead>
                            <tr>
                                <th>ID</th>
                                <th>Estudiante</th>
                                <th>Estado</th>
                                <th>Nota</th>
                                <th>Comentario</th>
                                <th>Enviado</th>
                                <th>Calificado</th>
                                <th>Acciones</th>
                            </tr>
                            </thead>
                            <tbody>
                            {subs.map(s => (
                                <tr key={s.id}>
                                    <td>{s.id}</td>
                                    <td>{s.studentUsername}</td>
                                    <td>{s.status}</td>
                                    <td>{s.nota ?? '-'}</td>
                                    <td>{s.comentarioDocente ? s.comentarioDocente.slice(0, 80) : '—'}</td>
                                    <td>{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}</td>
                                    <td>{s.gradedAt ? new Date(s.gradedAt).toLocaleString() : '—'}</td>
                                    <td>
                                        <Link to={`/submissions/${s.id}/grade`}>Calificar / Editar</Link>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}
        </div>
    );
}