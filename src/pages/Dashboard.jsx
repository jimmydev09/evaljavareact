// src/pages/Dashboard.jsx

import React, { useContext } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Dashboard() {
    const { user, logout } = useContext(AuthContext);

    return (
        <div>
            <nav style={{ padding: '1rem', borderBottom: '1px solid #ccc' }}>
                <span style={{ marginRight: '1rem' }}>👤 {user.username}</span>
                {/* Enlaces absolutos desde la raíz */}
                <Link to="/classrooms">Mis Aulas</Link> |{' '}
                <Link to="/exams">Exámenes</Link>
                {user.role === 'TEACHER' && (
                    <>
                        {' '}| <Link to="/classrooms/create">Crear Aula</Link>
                        {' '}| <Link to="/exams/create">Crear Examen</Link>
                    </>
                )}
                {user?.role === 'STUDENT' && (
                    <>
                        {' '}| <Link to="/my-submissions">Mis entregas</Link>
                    </>
                )}
                {' '}
                | <button onClick={logout} style={{ cursor: 'pointer' }}>Salir</button>
            </nav>
            <main style={{ padding: '1rem' }}>
                <Outlet />
            </main>
        </div>
    );
}
