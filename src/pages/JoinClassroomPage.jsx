import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

export default function JoinClassroomPage() {
    const [code, setCode]   = useState('');
    const [error, setError] = useState(null);
    const navigate          = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axiosClient.post('/enrollments/join', { classroomCode: code });
            alert('Inscripción exitosa');
            navigate('/classrooms', { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Error al inscribir. Verifica el código.'
            );
        }
    };

    return (
        <div style={{
            maxWidth: 400,
            margin: '2rem auto',
            padding: '1rem',
            border: '1px solid #ddd',
            borderRadius: 4
        }}>
            <h2>Unirse a una clase</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="code">Código de aula</label>
                    <input
                        id="code"
                        type="text"
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        required
                        style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
                    />
                </div>
                {error && <p style={{ color: 'red' }}>{error}</p>}
                <button type="submit"
                        style={{
                            padding: '0.5rem 1rem',
                            border: 'none',
                            borderRadius: 4,
                            backgroundColor: '#007bff',
                            color: '#fff',
                            cursor: 'pointer'
                        }}>
                    Unirse
                </button>
            </form>
        </div>
    );
}
