import React, { useEffect, useState, useContext } from 'react';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function ClassroomsPage() {
    const { user } = useContext(AuthContext);
    const [classes, setClasses] = useState([]);

    useEffect(() => {
        const url =
            user.role === 'TEACHER'
                ? '/classrooms/my-classes'
                : '/enrollments/my-classes';

        axiosClient.get(url)
            .then(res => setClasses(res.data))
            .catch(() => alert('No se pudieron cargar las aulas'));
    }, [user.role]);

    return (
        <div style={{ padding: '1rem', maxWidth: 800, margin: 'auto' }}>
            <h2>
                {user.role === 'TEACHER'
                    ? 'Mis aulas'
                    : 'Aulas inscritas'}
            </h2>

            {/* Solo estudiantes: link a página de unirse */}
            {user.role === 'STUDENT' && (
                <Link to="/classrooms/join">
                    <button style={{ marginBottom: '1rem' }}>
                        Unirse a una clase
                    </button>
                </Link>
            )}

            {/* Solo profesores: link a crear una */}
            {user.role === 'TEACHER' && (
                <Link to="/classrooms/create">
                    <button style={{ marginBottom: '1rem' }}>
                        Crear nueva clase
                    </button>
                </Link>
            )}

            {classes.length === 0 ? (
                <p>No hay aulas para mostrar.</p>
            ) : (
                <ul>
                    {classes.map(c => (
                        <li key={c.id}>
                            <Link to={`/classrooms/${c.id}`}>{c.name}</Link>
                            {user.role === 'TEACHER' && (
                                <>
                                    <Link to={`/classrooms/${c.id}/edit`} style={{marginLeft:8, marginRight:8}}>Editar</Link>
                                    <button
                                        onClick={async () => {
                                            if (!confirm('¿Eliminar aula? (solo si no tiene exámenes)')) return;
                                            try {
                                                await axiosClient.delete(`/classrooms/${c.id}`);
                                                setClasses(prev => prev.filter(x => x.id !== c.id));
                                            } catch (err) {
                                                alert(err.response?.data?.message || 'No se pudo eliminar');
                                            }
                                        }}
                                    >Eliminar</button>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
