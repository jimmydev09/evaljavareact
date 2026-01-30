// src/routes/AppRoutes.jsx

import React, { useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import RegistrationPage from '../pages/RegistrationPage';
import Dashboard from '../pages/Dashboard';
import ClassroomsPage from '../pages/ClassroomsPage';
import ClassroomDetailPage from '../pages/ClassroomDetailPage';
import CreateClassroomPage from '../pages/CreateClassroomPage';
import JoinClassroomPage from '../pages/JoinClassroomPage';
import ExamsPage from '../pages/ExamsPage';
import ExamDetailPage from '../pages/ExamDetailPage';
import TakeExamPage from '../pages/TakeExamPage';
import CreateExamPage from '../pages/CreateExamPage';
import SubmissionsPage from '../pages/SubmissionsPage';
import GradeSubmissionPage from '../pages/GradeSubmissionPage';
import StudentSubmissionsPage from "../pages/StudentSubmissionsPage";
import ClassroomEditPage from '../pages/ClassroomEditPage';
import ExamEditPage from '../pages/ExamEditPage';
import { AuthContext } from '../context/AuthContext';

import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import SettingsPasswordPage from '../pages/SettingsPasswordPage';


export default function AppRoutes() {
    const { user, loading } = useContext(AuthContext);

    // comprobar el token:
    if (loading) {
        return (
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                Cargando sesión…
            </div>
        );
    }

    return (
        <Routes>
            {/* 2) Rutas públicas */}
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegistrationPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password"  element={<ResetPasswordPage />} />

            {/* 3) Rutas protegidas bajo Dashboard */}
            <Route
                path="/*"
                element={
                    user
                        ? <Dashboard />
                        : <Navigate to="/login" replace />
                }
            >
                <Route path="settings/password" element={<SettingsPasswordPage />} />
                {/* 4) Índice dentro de Dashboard: solo evaluated si user ≠ null */}
                <Route
                    index
                    element={
                        user?.role === 'TEACHER'
                            ? <Navigate to="classrooms/create" replace />
                            : <Navigate to="classrooms" replace />
                    }
                />

                {/* 5) Aulas */}
                <Route path="classrooms"             element={<ClassroomsPage />} />
                <Route path="classrooms/join" element={<JoinClassroomPage />} />
                <Route path="classrooms/create"      element={<CreateClassroomPage />} />
                <Route path="classrooms/:classroomId" element={<ClassroomDetailPage />} />

                <Route path="classrooms/:classroomId/edit" element={<ClassroomEditPage />} />
                <Route path="exams/:examId/edit" element={<ExamEditPage />} />

                {/* 6) Exámenes */}
                <Route path="exams"           element={<ExamsPage />} />
                <Route path="exams/create"    element={<CreateExamPage />} />
                <Route path="exams/:examId" element={<ExamDetailPage />} />
                <Route path="exams/:examId/take" element={<TakeExamPage />} />


                {/* 7) Entregas */}
                <Route path="submissions"        element={<SubmissionsPage />} />
                <Route path="submissions/:submissionId/grade"   element={<GradeSubmissionPage />} />
                <Route path="my-submissions" element={<StudentSubmissionsPage />} />
            </Route>

            {/* 8) Wildcard: redirige según si hay user */}
            <Route
                path="*"
                element={ user
                    ? <Navigate to="/classrooms" replace />
                    : <Navigate to="/login" replace />
                }
            />
        </Routes>
    );
}
