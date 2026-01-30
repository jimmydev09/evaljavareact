
import { useEffect, useRef, useState } from 'react';
import axiosClient from '../api/axiosClient';


function eulerFromRotationMatrixDeg(R) {
    const r00 = R[0], r10 = R[3], r20 = R[6], r21 = R[7], r22 = R[8];
    const yaw   = Math.asin(Math.max(-1, Math.min(1, -r20)));
    const pitch = Math.atan2(r21, r22);
    const roll  = Math.atan2(r10, r00);
    const k = 180 / Math.PI;
    return { yawDeg: yaw * k, pitchDeg: pitch * k, rollDeg: roll * k };
}

export default function ProctorCamera({ examId, onBlocked, onReady, onLive, getCounters }) {
    const videoRef  = useRef(null);
    const rafRef    = useRef(0);
    const streamRef = useRef(null);

    const [ready, setReady] = useState(false);


    const [hud, setHud] = useState({
        faces: 0,
        facePresent: null,
        lookingAway: false,
        lastBeatOk: null,
        beatLatencyMs: 0,
        mpLoaded: false,
        hasStream: false,
        usedFallback: false,
    });

    // ventana
    const bucketRef = useRef({ start: performance.now(), gazeAwayMs: 0, noFaceMs: 0, facesMax: 0 });
    const firstBeatSentRef = useRef(false);

    // MediaPipe / control
    const mpLoadedRef       = useRef(false);
    const faceLandmarkerRef = useRef(null);
    const lastProcTsRef     = useRef(0);
    const liveFiredRef      = useRef(false);
    const stoppedRef        = useRef(false);
    const usedFallbackRef   = useRef(false);
    const hudTsRef          = useRef(0);

    // Callback refs estables
    const onReadyRef = useRef(onReady);   useEffect(() => { onReadyRef.current = onReady; }, [onReady]);
    const onLiveRef  = useRef(onLive);    useEffect(() => { onLiveRef.current  = onLive;  }, [onLive]);
    const onBlockedRef = useRef(onBlocked); useEffect(() => { onBlockedRef.current = onBlocked; }, [onBlocked]);
    const getCountersRef = useRef(getCounters); useEffect(() => { getCountersRef.current = getCounters; }, [getCounters]);

    // Heartbeat
    async function sendHeartbeat(payload) {
        const t0 = performance.now();
        const res = await axiosClient.post(`/proctor/exams/${examId}/session/heartbeat`, payload);
        const t1 = performance.now();
        setHud(h => ({ ...h, lastBeatOk: true, beatLatencyMs: Math.round(t1 - t0) }));
        return res;
    }

    useEffect(() => {
        let cancelled = false;

        // Reset
        stoppedRef.current = false;
        liveFiredRef.current = false;
        firstBeatSentRef.current = false;
        lastProcTsRef.current = 0;
        bucketRef.current = { start: performance.now(), gazeAwayMs: 0, noFaceMs: 0, facesMax: 0 };

        async function init() {
            // Cámara
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: 640, height: 480 },
                    audio: false
                });
                if (cancelled) return;
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                }
                setHud(h => ({ ...h, hasStream: true }));
            } catch {
                setHud(h => ({ ...h, hasStream: false }));
                return;
            }

            // MediaPipe
            try {
                const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
                const fileset = await FilesetResolver.forVisionTasks(
                    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
                );

                let modelUrl = '/mediapipe/face_landmarker.task';
                try {
                    faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(fileset, {
                        baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
                        runningMode: 'VIDEO',
                        numFaces: 2,
                        outputFaceBlendshapes: false,
                        outputFacialTransformationMatrixes: true,
                    });
                } catch {
                    modelUrl = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task';
                    faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(fileset, {
                        baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
                        runningMode: 'VIDEO',
                        numFaces: 2,
                        outputFaceBlendshapes: false,
                        outputFacialTransformationMatrixes: true,
                    });
                    usedFallbackRef.current = true;
                }

                mpLoadedRef.current = true;
                setHud(h => ({ ...h, mpLoaded: true, usedFallback: usedFallbackRef.current }));
            } catch {
                mpLoadedRef.current = false;
                setHud(h => ({ ...h, mpLoaded: false }));
            }

            onReadyRef.current?.();
            setReady(true);

            // Loop
            const YAW_THR = 22;
            const PITCH_THR = 15;

            const loop = () => {
                if (cancelled || stoppedRef.current) return;
                rafRef.current = requestAnimationFrame(loop);

                const now = performance.now();
                if (now - lastProcTsRef.current < 66) return;
                const dt = lastProcTsRef.current ? (now - lastProcTsRef.current) : 66;
                lastProcTsRef.current = now;

                let facesCount = 0;
                let facePresentForDisplay = null;
                let facePresentForLogic = true;
                let lookingAway = false;

                const v = videoRef.current, lm = faceLandmarkerRef.current;
                if (mpLoadedRef.current && v && v.readyState >= 2 && lm) {
                    try {
                        const res = lm.detectForVideo(v, now);
                        facesCount = res?.faceLandmarks?.length ?? 0;
                        facePresentForDisplay = facesCount > 0;
                        facePresentForLogic   = facePresentForDisplay;

                        const M = res?.facialTransformationMatrixes?.[0]?.data;
                        if (facePresentForLogic && M) {
                            const R3 = [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]];
                            const { yawDeg, pitchDeg } = eulerFromRotationMatrixDeg(R3);
                            if (Math.abs(yawDeg) > YAW_THR || Math.abs(pitchDeg) > PITCH_THR) {
                                lookingAway = true;
                            }
                        }
                    } catch {
                        facePresentForDisplay = null;
                        facePresentForLogic = true;
                    }
                } else {
                    facePresentForDisplay = null;
                    facePresentForLogic = true;
                }

                // Bucket
                if (!facePresentForLogic) bucketRef.current.noFaceMs += dt;
                else if (lookingAway) bucketRef.current.gazeAwayMs += dt;
                bucketRef.current.facesMax = Math.max(bucketRef.current.facesMax, facesCount);

                // HUD cada ~250ms
                if (now - hudTsRef.current >= 250) {
                    hudTsRef.current = now;
                    setHud(h => ({
                        ...h,
                        faces: facesCount,
                        facePresent: facePresentForDisplay,
                        lookingAway
                    }));
                }

                // Heartbeat
                const elapsed = now - bucketRef.current.start;
                const period = firstBeatSentRef.current ? 5000 : 1200;
                if (elapsed >= period) {
                    const extra = typeof getCountersRef.current === 'function'
                        ? (getCountersRef.current() || { fs: 0, paste: 0, dev: 0 })
                        : { fs: 0, paste: 0, dev: 0 };

                    const payload = {
                        gazeAwayMs: Math.round(bucketRef.current.gazeAwayMs),
                        noFaceMs:   Math.round(bucketRef.current.noFaceMs),
                        facesMax:   bucketRef.current.facesMax,
                        fullscreenExits: extra.fs,
                        pasteCount:      extra.paste,
                        devtoolsOpen:    extra.dev,
                    };

                    const t0 = performance.now();
                    sendHeartbeat(payload)
                        .then(({ data }) => {
                            if (!liveFiredRef.current) {
                                liveFiredRef.current = true;
                                onLiveRef.current?.(); // arma anti-cheat en TakeExamPage
                            }
                            if (data?.locked) {
                                stoppedRef.current = true;
                                cancelAnimationFrame(rafRef.current);
                                try { faceLandmarkerRef.current?.close(); } catch {}
                                faceLandmarkerRef.current = null;
                                try { streamRef.current?.getTracks().forEach(t => t.stop()); } catch {}
                                onBlockedRef.current?.('Bloqueado por proctoring');
                            }
                        })
                        .catch(() => {
                            setHud(h => ({ ...h, lastBeatOk: false, beatLatencyMs: Math.round(performance.now() - t0) }));
                        });

                    firstBeatSentRef.current = true;
                    bucketRef.current = { start: performance.now(), gazeAwayMs: 0, noFaceMs: 0, facesMax: 0 };
                }
            };

            rafRef.current = requestAnimationFrame(loop);
        }

        init();

        return () => {
            cancelled = true;
            stoppedRef.current = true;
            cancelAnimationFrame(rafRef.current);
            try { faceLandmarkerRef.current?.close(); } catch {}
            faceLandmarkerRef.current = null;
            try { streamRef.current?.getTracks().forEach(t => t.stop()); } catch {}
            streamRef.current = null;
            mpLoadedRef.current = false;
        };
    }, [examId]);

    return (
        <>
            {/* Video oculto (fuente para el detector) */}
            <video ref={videoRef} playsInline muted style={{ width: 1, height: 1, opacity: 0 }} />
            {!ready && (
                <div style={{ position: 'fixed', top: 10, right: 10, background: '#fff8e1', padding: 8, borderRadius: 8 }}>
                    Activando cámara…
                </div>
            )}

            {/* HUD de depuración */}
            <div style={{
                position: 'fixed', bottom: 10, right: 10, zIndex: 9999,
                background: 'rgba(0,0,0,0.7)', color: '#fff',
                padding: '10px 12px', borderRadius: 8, fontFamily: 'monospace',
                fontSize: 12, lineHeight: 1.5
            }}>
                <div>faces: <strong>{hud.faces}</strong></div>
                <div>facePresent: <strong>{hud.facePresent === null ? '—' : String(hud.facePresent)}</strong></div>
                <div>lookingAway: <strong>{String(hud.lookingAway)}</strong></div>
                <div>lastBeatOk: <strong>{hud.lastBeatOk === null ? '—' : String(hud.lastBeatOk)}</strong></div>
                <div>beat latency: <strong>{hud.beatLatencyMs} ms</strong></div>
                <div>mpLoaded: <strong>{String(hud.mpLoaded)}</strong></div>
                <div>hasStream: <strong>{String(hud.hasStream)}</strong></div>
                <div>usedFallback: <strong>{String(hud.usedFallback)}</strong></div>
            </div>
        </>
    );
}
