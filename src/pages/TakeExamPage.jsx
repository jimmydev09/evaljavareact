import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { getDeviceId } from '../utils/deviceId';
import ProctorCamera from '../pages/ProctorCamera.jsx';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function TakeExamPage() {
    const { examId } = useParams();
    const navigate = useNavigate();


    const containerRef = useRef(null);
    const inExamRef = useRef(false);
    const armedRef = useRef(false);
    const countersRef = useRef({ fs: 0, paste: 0, dev: 0 });

    const [antiArmed, setAntiArmed] = useState(false);
    const [graceUntil, setGraceUntil] = useState(0);
    const GRACE_MS = 5000;

    const [sessionReady, setSessionReady] = useState(false);

    const [exam, setExam] = useState(null);
    const [code, setCode] = useState(`public class Main {
  public static void main(String[] args) {
    // tu código aquí
  }
}`);
    const [output, setOutput] = useState('');
    const [timeLeft, setTimeLeft] = useState(0);
    const [loading, setLoading] = useState(true);

    const [windowStatus, setWindowStatus] = useState('OPEN');
    const [submitted, setSubmitted] = useState(false);
    const [submittedAt, setSubmittedAt] = useState(null);
    const [lockInfo, setLockInfo] = useState(null);
    const [focusLostCount, setFocusLostCount] = useState(0);

    const [submitting, setSubmitting] = useState(false);
    const [fsReady, setFsReady] = useState(false);


    const pageBg = '#f7f8fb';

    useEffect(() => {
        (async () => {
            try {
                const [examRes, meRes] = await Promise.all([
                    axiosClient.get(`/exams/${examId}`),
                    axiosClient.get(`/exams/${examId}/me`)
                ]);
                setExam(examRes.data);
                const me = meRes.data || {};
                setWindowStatus(me.windowStatus || 'OPEN');
                setTimeLeft(me.remainingSeconds ?? 0);
                setSubmitted(!!me.submitted);
                setSubmittedAt(me.submittedAt || null);
                setFocusLostCount(me.focusLostCount ?? 0);
                if (me.locked) {
                    setWindowStatus('LOCKED');
                    setLockInfo({ lockedAt: me.lockedAt, lockReason: me.lockReason });
                }
                if ((me.windowStatus || 'OPEN') === 'OPEN' && !me.submitted) {
                    try {
                        await axiosClient.post(`/proctor/exams/${examId}/session/start`, { deviceFp: getDeviceId() });
                        setSessionReady(true);
                    } catch (e) {
                        const st = e?.response?.status;
                        if (st === 409) {
                            setSessionReady(true);
                        } else if (st === 423) {
                            navigate('/exams', { replace: true });
                            return;
                        } else {
                            navigate('/exams', { replace: true });
                            return;
                        }
                    }
                } else {
                    setSessionReady(false);
                }
            } catch {
                navigate('/exams', { replace: true });
            } finally {
                setLoading(false);
            }
        })();
    }, [examId, navigate]);

    useEffect(() => {
        return () => {
            axiosClient.post(`/proctor/exams/${examId}/session/stop`).catch(() => { });
            if (enterFullScreen._cleanup) enterFullScreen._cleanup();
        };
    }, [examId]);

    useEffect(() => {
        if (loading || submitted || windowStatus !== 'OPEN' || timeLeft <= 0) return;
        const timer = setInterval(() => setTimeLeft(t => (t <= 1 ? 0 : t - 1)), 1000);
        return () => clearInterval(timer);
    }, [loading, submitted, windowStatus, timeLeft]);

    const reportLeft = useCallback(async (reason) => {
        let last = reportLeft._last || 0;
        const now = Date.now();
        if (now - last < 1200) return;
        reportLeft._last = now;
        try {
            const { data } = await axiosClient.post(`/exams/${examId}/left-screen`, { reason });
            setFocusLostCount(data.focusLostCount ?? 0);
            if (data.locked) {
                setWindowStatus('LOCKED');
                setLockInfo({ lockedAt: data.lockedAt, lockReason: data.lockReason || reason });
                navigate('/exams', {
                    replace: true,
                    state: {
                        toast: {
                            type: 'error',
                            title: 'Examen bloqueado',
                            message: (data.lockReason || reason || 'Abandono de la ventana')
                        }
                    }
                });
            }
        } catch {
            setWindowStatus('LOCKED');
            setLockInfo({ lockedAt: new Date().toISOString(), lockReason: reason || 'Abandono' });
            navigate('/exams', {
                replace: true,
                state: {
                    toast: {
                        type: 'error',
                        title: 'Examen bloqueado',
                        message: reason || 'Abandono de la ventana'
                    }
                }
            });
        }
    }, [examId, navigate]);

    useEffect(() => {
        const globalFsListener = () => {
            const isFs = !!document.fullscreenElement;
            if (!isFs) {
                countersRef.current.fs += 1;
            }
        };
        document.addEventListener('fullscreenchange', globalFsListener);
        return () => document.removeEventListener('fullscreenchange', globalFsListener);
    }, []);

    useEffect(() => {
        if (!antiArmed) return;
        if (loading || submitted || submitting || windowStatus !== 'OPEN') return;

        const reportIfArmed = (why) => {
            if (!inExamRef.current) return;
            if (Date.now() < graceUntil) return;
            if (!armedRef.current || (armedRef.current && Date.now() >= graceUntil)) {
                reportLeft(why);
            }
        };

        const onVisibility = () => { if (document.hidden) reportIfArmed('Pestaña oculta'); };
        const onBlur = () => { reportIfArmed('Ventana perdió foco'); };
        const onMouseLeave = (e) => { if (e.clientY <= 0 || e.clientX <= 0) reportIfArmed('Mouse fuera de la ventana'); };

        const onFsChange = () => {
            const isFs = !!document.fullscreenElement;
            if (inExamRef.current && Date.now() >= graceUntil) {
                if (!isFs) reportLeft('Salió de pantalla completa');
            }
        };

        const onKey = (e) => {
            if (e.key === 'Escape') {
                if (inExamRef.current && Date.now() >= graceUntil) {
                    try { e.preventDefault(); e.stopPropagation(); } catch { void 0; }
                    reportLeft('Escape detectado');
                }
            }
        };

        window.addEventListener('blur', onBlur);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('mouseout', onMouseLeave);

        document.addEventListener('fullscreenchange', onFsChange);
        window.addEventListener('keydown', onKey, true);

        const prevent = (e) => {
            if (!inExamRef.current) return;
            if (Date.now() < graceUntil) return;
            if (e.type === 'paste') countersRef.current.paste += 1;
            try { e.preventDefault(); } catch { void 0; }
        };
        document.addEventListener('contextmenu', prevent);
        document.addEventListener('copy', prevent);
        document.addEventListener('cut', prevent);
        document.addEventListener('paste', prevent);

        const beforeUnload = (e) => {
            if (windowStatus === 'OPEN' && !submitted && !submitting && inExamRef.current) {
                if (Date.now() < graceUntil) return;
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', beforeUnload);

        return () => {
            window.removeEventListener('blur', onBlur);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('mouseout', onMouseLeave);

            document.removeEventListener('fullscreenchange', onFsChange);
            window.removeEventListener('keydown', onKey, true);

            document.removeEventListener('contextmenu', prevent);
            document.removeEventListener('copy', prevent);
            document.removeEventListener('cut', prevent);
            document.removeEventListener('paste', prevent);

            window.removeEventListener('beforeunload', beforeUnload);
        };
    }, [antiArmed, loading, submitted, submitting, windowStatus, reportLeft, graceUntil]);

    useEffect(() => {
        const iv = setInterval(() => {
            const w = window.outerWidth - window.innerWidth;
            const h = window.outerHeight - window.innerHeight;
            if (w > 160 || h > 160) countersRef.current.dev += 1;
        }, 1500);
        return () => clearInterval(iv);
    }, []);

    const enterFullScreen = useCallback(async () => {
        const el = containerRef.current || document.documentElement;
        try {
            if (!document.fullscreenElement) {
                await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
            }
            history.pushState(null, '', location.href);
            const onPop = () => history.pushState(null, '', location.href);
            window.addEventListener('popstate', onPop);
            enterFullScreen._cleanup = () => window.removeEventListener('popstate', onPop);
            setFsReady(true);
        } catch {
            navigate('/exams', {
                replace: true,
                state: {
                    toast: {
                        type: 'error',
                        title: 'Pantalla completa requerida',
                        message: 'Este examen requiere pantalla completa.'
                    }
                }
            });
        }
    }, [navigate]);

    const runCode = async () => {
        try {
            const { data } = await axiosClient.post('/code/run', { code });
            setOutput(data.status === 'SUCCESS' ? (data.output ?? '') : (data.errors ?? 'Error'));
        } catch {
            setOutput('Error al ejecutar el código');
        }
    };

    const submitExam = async () => {
        if (submitting) return;
        setSubmitting(true);
        try {
            await axiosClient.post('/submissions/submit', {
                examId: Number(examId),
                respuesta: code,
                resultado: output || null,
            });
            await axiosClient.post(`/exams/${examId}/mark-submitted`).catch(() => { });
            localStorage.removeItem(`examStart_${examId}`);
            setSubmitted(true);
            setSubmittedAt(new Date().toISOString());
            if (window.opener && !window.opener.closed) {
                window.close();
                return;
            }
            navigate('/exams', {
                replace: true,
                state: {
                    toast: {
                        type: 'success',
                        title: 'Enviado',
                        message: ' Examen enviado correctamente'
                    }
                }
            });
        } catch (err) {
            console.error('Submit failed:', err?.response?.data || err.message);
            setOutput(err?.response?.data?.message || 'Error al enviar el examen');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <p style={{ background: pageBg, minHeight: '100vh' }}>Cargando examen…</p>;
    if (!exam) return null;

    if (windowStatus === 'LOCKED') {
        return (
            <div style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam.title}</h2>
                <div style={{ background: '#ffecec', padding: 12, borderRadius: 8 }}>
                    <strong>Intento bloqueado.</strong><br />
                    Motivo: {lockInfo?.lockReason || '—'}<br />
                    Bloqueado: {lockInfo?.lockedAt ? new Date(lockInfo.lockedAt).toLocaleString() : '—'}
                </div>
                <div style={{ marginTop: 12 }}>
                    <Link to="/exams"><button>Volver</button></Link>
                </div>
            </div>
        );
    }

    if (windowStatus === 'NOT_STARTED') {
        return (
            <div style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam.title}</h2>
                <p>{exam.description}</p>
                <div style={{ background: '#fff8e1', padding: 12, borderRadius: 8 }}>
                    <strong>La ventana aún no abre.</strong><br />
                    Abre: {fmt(exam.startAt)} — Cierra: {fmt(exam.endAt)}<br />
                </div>
                <div style={{ marginTop: 12 }}>
                    <Link to="/exams"><button>Volver</button></Link>
                </div>
            </div>
        );
    }

    if (windowStatus === 'CLOSED') {
        return (
            <div style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam.title}</h2>
                <p>{exam.description}</p>
                <div style={{ background: '#ffecec', padding: 12, borderRadius: 8 }}>
                    <strong>La ventana de rendición ya cerró.</strong><br />
                    Cerró: {fmt(exam.endAt)}
                </div>
                <div style={{ marginTop: 12 }}>
                    <Link to="/exams"><button>Volver</button></Link>
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam.title}</h2>
                <div style={{ background: '#f6f7fb', padding: 12, borderRadius: 8 }}>
                    <strong>Estado:</strong> Enviado<br />
                    <strong>Fecha de envío:</strong> {submittedAt ? new Date(submittedAt).toLocaleString() : '—'}
                </div>
                <div style={{ marginTop: 12 }}>
                    <Link to="/my-submissions"><button>Ver mis entregas</button></Link>
                    <Link to="/exams" style={{ marginLeft: 12 }}><button>Volver</button></Link>
                </div>
            </div>
        );
    }

    if (windowStatus === 'OPEN' && !submitted && !sessionReady) {
        return (
            <div style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam?.title || 'Examen'}</h2>
                <p>Verificando disponibilidad…</p>
            </div>
        );
    }

    if (windowStatus === 'OPEN' && !submitted && sessionReady && !fsReady) {
        return (
            <div ref={containerRef} style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
                <h2>{exam.title}</h2>
                <div style={{ background: '#fff8e1', padding: 12, borderRadius: 8 }}>
                    <strong>Este examen requiere pantalla completa.</strong><br />
                    Salir de pantalla completa, cambiar de pestaña o presionar Escape bloqueará el examen.
                </div>
                <div style={{ marginTop: 12 }}>
                    <button onClick={enterFullScreen}>Entrar en pantalla completa</button>
                </div>
            </div>
        );
    }

    const minutes = Math.floor(timeLeft / 60);
    const seconds = String(timeLeft % 60).padStart(2, '0');

    return (
        <div ref={containerRef} style={{ background: pageBg, padding: 16, maxWidth: 800, margin: 'auto' }}>
            <h2>{exam.title}</h2>
            <p>{exam.description}</p>

            {windowStatus === 'OPEN' && fsReady && !submitted && (
                <ProctorCamera
                    examId={examId}
                    onReady={() => { /* cámara OK, aún no armamos */ }}
                    onLive={() => {
                        armedRef.current = true;
                        setAntiArmed(true);
                        inExamRef.current = true;
                        setGraceUntil(Date.now() + GRACE_MS);
                    }}
                    onBlocked={(reason) => {
                        navigate('/exams', {
                            replace: true,
                            state: {
                                toast: {
                                    type: 'error',
                                    title: 'Examen bloqueado',
                                    message: reason || 'Se detectó una infracción de la política.'
                                }
                            }
                        });
                    }}
                    getCounters={() => {
                        const shot = { ...countersRef.current };
                        countersRef.current = { fs: 0, paste: 0, dev: 0 };
                        return shot;
                    }}
                />
            )}

            <div style={{ margin: '0.5rem 0' }}>
                Ventana: {fmt(exam.startAt)} — {fmt(exam.endAt)}
            </div>

            <div style={{ margin: '0.5rem 0' }}>
                Incidentes (cambio de pestaña): <strong>{focusLostCount}</strong>
            </div>

            <div style={{ fontSize: '1.2rem', margin: '1rem 0' }}>
                ⏱ {minutes}:{seconds}
            </div>

            <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                rows={15}
                style={{ width: '100%', fontFamily: 'monospace', fontSize: 14 }}
            />

            <div style={{ marginTop: '1rem' }}>
                <button
                    onClick={runCode}
                    disabled={timeLeft === 0 || submitting}
                    style={{ marginRight: '1rem' }}
                >
                    Run
                </button>
                <button onClick={submitExam} disabled={timeLeft === 0 || submitting}>
                    {submitting ? 'Enviando…' : 'Submit'}
                </button>
            </div>

            <pre style={{ background: '#000',color: '#eaeaea', padding: '1rem', marginTop: '1rem', minHeight: '5rem' }}>
        {output}
      </pre>
        </div>
    );
}
