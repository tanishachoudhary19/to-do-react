import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';

function App() {
    const token = localStorage.getItem('token');

    return (
        <Router>
            <div className="container">
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route 
                        path="/dashboard" 
                        element={token ? <DashboardPage /> : <Navigate to="/login" />} 
                    />
                    <Route 
                        path="/" 
                        element={<Navigate to={token ? "/dashboard" : "/login"} />} 
                    />
                </Routes>
            </div>
        </Router>
    );
}

export default App;