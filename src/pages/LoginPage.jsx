import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function LoginPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useContext(AuthContext);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await login(username, password);

        } catch (err) {
            console.error(err);
            alert('Credenciales inválidas');
        }
    };

    return (
        <div style={{ maxWidth: 400, margin: '2rem auto', padding: '1rem', border: '1px solid #ddd', borderRadius: 4 }}>
            <h2>Iniciar sesión</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="username">Usuario</label><br />
                           <input
                             id="username"
                             type="text"
                             value={username}
                             onChange={e => setUsername(e.target.value)}
                        required
                        style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
                    />
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="password">Contraseña</label><br />
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
                    />
                    <Link to="/forgot-password" style={{ display:'inline-block', marginTop: 8 }}>
                        ¿Olvidaste tu contraseña?
                    </Link>
                </div>
                <button
                    type="submit"
                    style={{
                        padding: '0.5rem 1rem',
                        border: 'none',
                        borderRadius: 4,

                        color: '#fff',
                        cursor: 'pointer'
                    }}
                >
                    Entrar
                </button>
                <p>
                    ¿No tienes cuenta? <a href="/register">Regístrate aquí</a>
                </p>

            </form>
        </div>
    );
}
