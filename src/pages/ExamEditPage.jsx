import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

const toLocal = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const toISO = (local) => local ? new Date(local).toISOString() : null;

export default function ExamEditPage() {
    const { examId } = useParams();
    const navigate = useNavigate();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startLocal, setStartLocal] = useState('');
    const [endLocal, setEndLocal] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axiosClient.get(`/exams/${examId}`)
            .then(({data}) => {
                setTitle(data.title || '');
                setDescription(data.description || '');
                setStartLocal(toLocal(data.startAt));
                setEndLocal(toLocal(data.endAt));
            })
            .catch(() => alert('No se pudo cargar el examen'))
            .finally(() => setLoading(false));
    }, [examId]);

    const submit = async (e) => {
        e.preventDefault();
        const payload = {
            title,
            description,
            startAt: toISO(startLocal),
            endAt: toISO(endLocal),
        };
        try {
            await axiosClient.put(`/exams/${examId}`, payload);
            if (window.confirm('Examen actualizado')) {
                navigate('/exams', { replace: true });
            }
        } catch  {
            alert('No se pudo actualizar');
        }
    };

    if (loading) return <p>Cargando…</p>;

    return (
        <div style={{maxWidth:600, margin:'2rem auto'}}>
            <h2>Editar examen</h2>
            <form onSubmit={submit}>
                <div style={{marginBottom:10}}>
                    <label>Título</label>
                    <input value={title} onChange={e=>setTitle(e.target.value)} required style={{width:'100%'}}/>
                </div>
                <div style={{marginBottom:10}}>
                    <label>Descripción</label>
                    <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={4} style={{width:'100%'}}/>
                </div>
                <div style={{marginBottom:10}}>
                    <label>Inicio</label><br/>
                    <input type="datetime-local" value={startLocal} onChange={e=>setStartLocal(e.target.value)} />
                </div>
                <div style={{marginBottom:10}}>
                    <label>Fin</label><br/>
                    <input type="datetime-local" value={endLocal} onChange={e=>setEndLocal(e.target.value)} />
                </div>
                <button>Guardar</button>
            </form>
        </div>
    );
}
