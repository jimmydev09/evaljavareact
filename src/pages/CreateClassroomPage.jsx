import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function CreateClassroomPage() {
    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        setError(null);

        try {
            const { data } = await axiosClient.post('/classrooms/create', { name, code });
            setMessage(`Aula creada: “${data.name}” (código: ${data.code})`);
            setName('');
            setCode('');
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Error al crear aula');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 480, margin: '2rem auto', padding: '1rem' }}>
            <h2>Crear Nueva Aula</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                    <label>Nombre del aula</label><br />
                    <input
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                        style={{ width: '100%', padding: '0.5rem' }}
                        disabled={loading}
                    />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                    <label>Código de acceso</label><br />
                    <input
                        type="text"
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        required
                        style={{ width: '100%', padding: '0.5rem' }}
                        disabled={loading}
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        padding: '0.6rem 1.2rem',
                        border: 'none',
                        borderRadius: 4,

                        color: '#fff',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    {loading ? 'Creando…' : 'Crear Aula'}
                </button>
            </form>

            {message && <p style={{ color: 'green', marginTop: '1rem' }}>{message}</p>}
            {error   && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
        </div>
    );
}
