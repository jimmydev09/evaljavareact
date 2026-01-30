import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

export default function StudentSubmissionsPage() {
    const [tab, setTab] = useState("todas"); // "todas" | "calificadas"
    const [todas, setTodas] = useState([]);
    const [calificadas, setCalificadas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState(null);

    const loadData = async () => {
        setLoading(true);
        setErr(null);
        try {
            const [r1, r2] = await Promise.all([
                axiosClient.get("/submissions/my-submissions"),
                axiosClient.get("/submissions/my-graded"),
            ]);
            setTodas(r1.data || []);
            setCalificadas(r2.data || []);
        } catch (e) {
            console.error(e);
            setErr("No se pudieron cargar tus entregas");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const data = tab === "todas" ? todas : calificadas;

    return (
        <div style={{ maxWidth: 900, margin: "1.5rem auto", padding: "0 1rem" }}>
            <h2>Mis entregas</h2>

            <div style={{ display: "flex", gap: 8, margin: "1rem 0" }}>
                <button
                    onClick={() => setTab("todas")}
                    style={{
                        padding: "0.4rem 0.8rem",
                        borderRadius: 4,
                        border: "1px solid #ccc",

                    }}
                >
                    Todas
                </button>
                <button
                    onClick={() => setTab("calificadas")}
                    style={{
                        padding: "0.4rem 0.8rem",
                        borderRadius: 4,
                        border: "1px solid #ccc",

                    }}
                >
                    Calificadas
                </button>

                <button
                    onClick={loadData}
                    style={{
                        marginLeft: "auto",
                        padding: "0.4rem 0.8rem",
                        borderRadius: 4,
                        border: "1px solid #ccc",

                    }}
                >
                    Recargar
                </button>
            </div>

            {loading && <p>Cargando…</p>}
            {err && <p style={{ color: "red" }}>{err}</p>}

            {!loading && !err && data.length === 0 && (
                <p>No tienes entregas {tab === "calificadas" ? "calificadas" : ""} aún.</p>
            )}

            {!loading && !err && data.length > 0 && (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {data.map((s) => (
                        <SubmissionItem key={s.id} s={s} />
                    ))}
                </ul>
            )}
        </div>
    );
}

function SubmissionItem({ s }) {
    const [open, setOpen] = useState(false);

    // Dependiendo de cómo serializa tu backend, el examen puede venir anidado:
    const examTitle = s.exam?.title ?? s.examTitle ?? `Examen #${s.exam?.id ?? ""}`;

    // comentario resumido para la lista
    const shortComment = s.comentarioDocente
        ? s.comentarioDocente.length > 120
            ? s.comentarioDocente.slice(0, 120) + "…"
            : s.comentarioDocente
        : null;

    return (
        <li
            style={{
                border: "1px solid #ddd",
                borderRadius: 6,
                padding: "0.8rem",
                marginBottom: "0.8rem",
                background: "#fff",
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <strong>{examTitle}</strong>
                <span style={{ color: "#666" }}>
                    {s.nota != null
                        ? `Calificación: ${s.nota} — Calificado: ${fmt(s.gradedAt)}`
                        : "Pendiente de calificar"}
                </span>



                <button
                    onClick={() => setOpen((v) => !v)}
                    style={{
                        marginLeft: "auto",
                        padding: "0.3rem 0.7rem",
                        borderRadius: 4,
                        border: "1px solid #ccc",
                        opacity: 0.6,



                    }}
                >
                    {open ? "Ocultar detalle" : "Ver detalle"}
                </button>
            </div>

            {shortComment && !open && (
                <div style={{ marginTop: 8, color: "#444" }}>
                    <small><strong>Comentario docente:</strong> {shortComment}</small>
                </div>
            )}

            {open && (
                <div style={{ marginTop: 10 }}>
                    <div style={{ marginBottom: 6 }}>
                        <div style={{ fontWeight: "bold", marginBottom: 4 }}>Tu código:</div>
                        <pre
                            style={{
                                //background: "#f7f7f7",
                                padding: 10,
                                borderRadius: 4,
                                overflowX: "auto",
                                whiteSpace: "pre-wrap",
                            }}
                        >
{String(s.respuesta ?? "").trim() || "(sin contenido)"}
            </pre>
                    </div>

                    <div style={{ marginTop: 8, marginBottom: 6 }}>
                        <div style={{ fontWeight: "bold", marginBottom: 4 }}>Resultado de ejecución:</div>
                        <pre
                            style={{
                                //background: "#f7f7f7",
                                padding: 10,
                                borderRadius: 4,
                                overflowX: "auto",
                                whiteSpace: "pre-wrap",
                            }}
                        >
{String(s.resultado ?? "").trim() || "(sin resultado)"}
            </pre>
                    </div>

                    <div style={{ marginTop: 8 }}>
                        <div style={{ fontWeight: "bold", marginBottom: 4 }}>Comentario del docente</div>
                        <div style={{ background: "#d3cccc", padding: 10, borderRadius: 4, minHeight: 48 }}>
                            {s.comentarioDocente || "—"}
                        </div>
                        <div style={{ marginTop: 6, color: "#666" }}>
                            <small>Calificado: {fmt(s.gradedAt)}</small>
                        </div>
                    </div>
                </div>
            )}
        </li>
    );
}