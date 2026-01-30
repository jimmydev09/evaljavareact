import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

export default function ClassroomEditPage() {
    const { classroomId } = useParams();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axiosClient.get(`/classrooms/${classroomId}`)
            .then(({data}) => setName(data.name || ''))
            .catch(() => alert('No se pudo cargar el aula'))
            .finally(() => setLoading(false));
    }, [classroomId]);

    const submit = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.put(`/classrooms/${classroomId}`, { name });
            alert('Aula actualizada');
            navigate('/classrooms', { replace: true });
        } catch (err) {
            alert(err.response?.data?.message || 'No se pudo actualizar');
        }
    };

    const eliminar = async () => {
        if (!window.confirm('¿Eliminar aula?')) return;
        try {
            await axiosClient.delete(`/classrooms/${classroomId}`);
            alert('Aula eliminada');
            navigate('/classrooms', { replace: true });
        } catch (err) {
            alert(err.response?.data?.message || 'No se pudo eliminar');
        }
    };

    if (loading) return <p>Cargando…</p>;

    return (
        <div style={{maxWidth:500, margin:'2rem auto'}}>
            <h2>Editar aula</h2>
            <form onSubmit={submit}>
                <label>Nombre</label>
                <input value={name} onChange={e=>setName(e.target.value)} required style={{width:'100%'}}/>
                <button style={{marginTop:12}}>Guardar</button>
            </form>
            <button onClick={eliminar} style={{marginTop:20, background:'#e74c3c', color:'#fff'}}>Eliminar</button>
        </div>
    );
}