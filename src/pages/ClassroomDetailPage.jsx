import React, { useEffect, useState, useContext } from 'react';
import { useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

export default function ClassroomDetailPage() {
    const { classroomId } = useParams();
    const { user }        = useContext(AuthContext);

    const [classroom, setClassroom] = useState(null);
    const [students,  setStudents]  = useState([]);
    const [error,     setError]     = useState(null);
    const [loading,   setLoading]   = useState(true);

    useEffect(() => {
        setLoading(true);
        setError(null);


        axiosClient.get(`/classrooms/${classroomId}`)
            .then(res => {
                setClassroom(res.data);
            })
            .catch(() => {
                setError('No se pudo cargar el aula');
            })
            .finally(() => {
                setLoading(false);
            });


        if (user.role === 'TEACHER') {
            axiosClient.get(`/classrooms/${classroomId}/students`)
                .then(res => {
                    setStudents(res.data);
                })
                .catch(() => {
                    setError('No se pudieron cargar los alumnos');
                });
        }
    }, [classroomId, user.role]);

    if (loading) return <p style={{ textAlign: 'center', marginTop: '2rem' }}>Cargando aula…</p>;
    if (error)   return <p style={{ color: 'red', textAlign: 'center', marginTop: '2rem' }}>{error}</p>;

    return (
        <div style={{ padding: '1rem', maxWidth: 800, margin: 'auto' }}>
            <h2>{classroom.name}</h2>
            <p>
                <strong>Código:</strong> <code>{classroom.code}</code>
            </p>
            <p>
                <strong>Profesor:</strong> {classroom.teacher.username}
            </p>

            {user.role === 'STUDENT' && (
                <p style={{ marginTop: '1.5rem' }}>
                     Te has unido a este aula correctamente.
                </p>
            )}

            {user.role === 'TEACHER' && (
                <>
                    <h3 style={{ marginTop: '2rem' }}>Alumnos inscritos</h3>
                    {students.length === 0
                        ? <p>No hay alumnos inscritos aún.</p>
                        : (
                            <ul>
                                {students.map(s => (
                                    <li key={s.id}>
                                        {s.username} &lt;{s.email}&gt;
                                    </li>
                                ))}
                            </ul>
                        )
                    }
                </>
            )}
        </div>
    );
}
