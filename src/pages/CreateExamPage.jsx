// src/pages/CreateExamPage.jsx

import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export default function CreateExamPage() {
    const [title, setTitle]               = useState('');
    const [description, setDescription]   = useState('');
    const [classrooms, setClassrooms]     = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [loadingClasses, setLoadingClasses] = useState(true);
    const [submitting, setSubmitting]     = useState(false);
    const [message, setMessage]           = useState(null);
    const [error, setError]               = useState(null);
    const [startLocal, setStartLocal] = useState('');
    const [endLocal, setEndLocal]     = useState('');

    // Carga de aulas
    useEffect(() => {
        axiosClient.get('/classrooms/my-classes')
            .then(res => {
                setClassrooms(res.data);
                if (res.data.length) setSelectedClass(res.data[0].id);
            })
            .catch(() => setError('No se pudieron cargar aulas'))
            .finally(() => setLoadingClasses(false));
    }, []);

    if (loadingClasses) {
        return <p style={{ textAlign:'center', marginTop:20 }}>Cargando aulas…</p>;
    }




    const toISO = (localValue) => {
        // "yyyy-MM-ddTHH:mm" (local) -> ISO con zona local
        // OJO: new Date() interpreta como local y convierte a ISO (UTC)
        return localValue ? new Date(localValue).toISOString() : null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true); setMessage(null); setError(null);
        try {
            await axiosClient.post('/exams/create', {
                title,
                description,
                classroomId: selectedClass,
                startAt: toISO(startLocal),
                endAt:   toISO(endLocal),
            });
            setMessage('Examen creado correctamente');
            setTitle(''); setDescription(''); setStartLocal(''); setEndLocal('');
        } catch (err) {
            setError(err.response?.data?.message || 'Error al crear examen');
        } finally {
            setSubmitting(false);
        }
    };
    return (
        <div style={{ maxWidth: 600, margin: '2rem auto', padding: '1rem' }}>
            <h2>Crear Nuevo Examen</h2>
            <form onSubmit={handleSubmit}>
                {/* Título */}
                <div style={{ marginBottom: '1rem' }}>
                    <label>Título del examen</label><br/>
                    <input
                        type="text"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        required
                        disabled={submitting}
                        style={{ width:'100%', padding:8 }}
                    />
                </div>

                {/* Descripción */}
                <div style={{ marginBottom: '1rem' }}>
                    <label>Descripción</label><br/>
                    <textarea
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        required
                        disabled={submitting}
                        rows={5}
                        style={{ width:'100%', padding:8 }}
                    />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                    <label>Inicio (fecha y hora)</label><br/>
                    <input
                        type="datetime-local"
                        value={startLocal}
                        onChange={e => setStartLocal(e.target.value)}
                        required
                        disabled={submitting}
                    />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                    <label>Fin (fecha y hora)</label><br/>
                    <input
                        type="datetime-local"
                        value={endLocal}
                        onChange={e => setEndLocal(e.target.value)}
                        required
                        disabled={submitting}
                    />
                </div>

                {/* Selector de aula */}
                <div style={{ marginBottom: '1rem' }}>
                    <label>Aula</label><br/>
                    <select
                        value={selectedClass}
                        onChange={e => setSelectedClass(e.target.value)}
                        disabled={submitting}
                        style={{ width:'100%', padding:8 }}
                    >
                        {classrooms.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.name} (código: {c.code})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Botón de envío */}
                <button
                    type="submit"
                    disabled={submitting}
                    style={{
                        padding: '0.6rem 1.2rem',
                        border: 'none',
                        borderRadius: 4,
                        backgroundColor: '#28a745',
                        color: '#fff',
                        cursor: submitting ? 'not-allowed' : 'pointer'
                    }}
                >
                    {submitting ? 'Creando…' : 'Crear Examen'}
                </button>
            </form>

            {message && <p style={{ color:'green', marginTop:'1rem' }}>{message}</p>}
            {error   && <p style={{ color:'red',   marginTop:'1rem' }}>{error}</p>}
        </div>
    );
}
