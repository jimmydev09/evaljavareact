import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function GradeSubmissionPage() {
    const { submissionId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [sub, setSub] = useState(null);

    const [nota, setNota] = useState('');
    const [comentario, setComentario] = useState('');


    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);


    const [iaLoading, setIaLoading] = useState(false);
    const [iaError, setIaError] = useState(null);
    const [modelo, setModelo] = useState('llama3.1:8b');
    const [ultimaIASugerencia, setUltimaIASugerencia] = useState(null); // visualizar propuesta IA

    useEffect(() => {
        axiosClient.get(`/submissions/${submissionId}`)
            .then(({ data }) => {
                setSub(data);
                if (data.nota != null) setNota(String(data.nota));
                if (data.comentarioDocente) setComentario(data.comentarioDocente);
            })
            .catch(() => alert('No se pudo cargar la entrega'))
            .finally(() => setLoading(false));
    }, [submissionId]);

    const pedirIA = async () => {
        setIaError(null);
        setIaLoading(true);
        try {
            const { data } = await axiosClient.post('/ai/feedback', {
                submissionId: Number(submissionId),
                model: modelo,
            });


            setUltimaIASugerencia({
                notaSugerida: data.notaSugerida ?? null,
                comentarioIA: data.comentarioIA ?? '',
            });


            if (data.notaSugerida != null) {

                const n = Math.round(Number(data.notaSugerida));
                setNota(String(n));
            }
            if (data.comentarioIA) setComentario(data.comentarioIA);
        } catch  {
            setIaError('No se pudo obtener sugerencia de IA');
        } finally {
            setIaLoading(false);
        }
    };

    const guardar = async () => {
        setSaveError(null);


        let notaVal = null;
        if (nota !== '') {
            const parsed = Number(nota);
            if (Number.isNaN(parsed) || parsed < 0 || parsed > 20) {
                setSaveError('La nota debe estar entre 0 y 20.');
                return;
            }
            notaVal = parsed;
        }

        setSaving(true);
        try {
            await axiosClient.post('/submissions/grade', {
                submissionId: Number(submissionId),
                nota: notaVal,                    // puede ir null si no calificas aún
                comentarioDocente: comentario,    // 👈 nombre de campo correcto
            });

            alert('Calificación guardada');
            navigate(-1);
        } catch (e) {
            setSaveError(e?.response?.data?.message || 'No se pudo guardar la calificación');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p>Cargando…</p>;
    if (!sub) return null;

    return (
        <div style={{ padding: 16, maxWidth: 1000, margin: '0 auto' }}>
            <h2>Calificar entrega #{sub.id}</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
                <section style={{ background:'#fafafa', padding:12, borderRadius:8 }}>
                    <h3>Datos</h3>
                    <p><b>Examen:</b> {sub.examTitle}</p>
                    <p><b>Alumno:</b> {sub.studentUsername}</p>
                    <p><b>Enviado:</b> {fmt(sub.submittedAt)}</p>
                    <p><b>Calificado:</b> {fmt(sub.gradedAt)}</p>
                </section>

                <section style={{ background:'#fafafa', padding:12, borderRadius:8 }}>
                    <h3>IA (opcional)</h3>
                    <div style={{ marginBottom: 8 }}>
                        <label>Modelo:&nbsp;</label>
                        <input value={modelo} onChange={e=>setModelo(e.target.value)} style={{ width: 220 }}/>
                    </div>
                    <button onClick={pedirIA} disabled={iaLoading}>
                        {iaLoading ? 'Pidiendo sugerencia…' : 'Generar recomendación (IA)'}
                    </button>
                    {iaError && <p style={{ color:'red', marginTop:8 }}>{iaError}</p>}

                    {ultimaIASugerencia && (
                        <div style={{ marginTop: 10, fontSize: 13, background:'#f6f7fb', padding:10, borderRadius:8 }}>
                            <b>Propuesta IA:</b><br/>
                            {ultimaIASugerencia.notaSugerida != null && (
                                <div>Nota sugerida: <code>{ultimaIASugerencia.notaSugerida}</code></div>
                            )}
                            {ultimaIASugerencia.comentarioIA && (
                                <div style={{ whiteSpace:'pre-wrap', marginTop:6 }}>
                                    {ultimaIASugerencia.comentarioIA}
                                </div>
                            )}
                            <div style={{ opacity:.7, marginTop:6 }}>
                                * Puedes editar libremente la nota y el comentario antes de guardar.
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <div style={{ marginTop: 16, display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                <section>
                    <h3>Código del estudiante</h3>
                    <pre style={{ whiteSpace:'pre-wrap', padding:12, borderRadius:8, minHeight:160 }}>
{sub.respuesta || '—'}
          </pre>
                </section>
                <section>
                    <h3>Resultado de ejecución</h3>
                    <pre style={{ whiteSpace:'pre-wrap', padding:12, borderRadius:8, minHeight:160 }}>
{sub.resultado || '—'}
          </pre>
                </section>
            </div>

            <div style={{ marginTop: 16 }}>
                <h3>Comentario del docente (editable)</h3>
                <textarea
                    value={comentario}
                    onChange={e => setComentario(e.target.value)}
                    rows={6}
                    style={{ width:'100%', fontFamily:'inherit' }}
                    placeholder="Escribe tu feedback para el estudiante…"
                />
            </div>

            <div style={{ marginTop: 16 }}>
                <label><b>Nota</b> (0–20): </label>
                <input
                    type="number" min={0} max={20} step="1"
                    value={nota}
                    onChange={e => setNota(e.target.value)}
                    style={{ width: 120, marginLeft: 8 }}
                />
            </div>

            {saveError && <p style={{ color:'red', marginTop: 12 }}>{saveError}</p>}

            <div style={{ marginTop: 16 }}>
                <button onClick={guardar} disabled={saving} style={{ marginRight: 12 }}>
                    {saving ? 'Guardando…' : 'Guardar calificación'}
                </button>
                <Link to={-1}><button disabled={saving}>Volver</button></Link>
            </div>
        </div>
    );
}