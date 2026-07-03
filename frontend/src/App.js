import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import FileManager from './pages/FileManager';
import Monitoring from './pages/Monitoring';
import Sharing from './pages/Sharing';
import AdminPanel from './pages/AdminPanel';
import Profile from './pages/Profile';
import GeoMap from './pages/GeoMap';
import Heatmap from './pages/Heatmap';
import SearchPage from './pages/Search';
import Layout from './components/Layout';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading...</div>;
  return user ? children : <Navigate to="/login" />;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (!user.is_admin) return <Navigate to="/dashboard" />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="files" element={<FileManager />} />
              <Route path="monitoring" element={<Monitoring />} />
              <Route path="sharing" element={<Sharing />} />
              <Route path="profile" element={<Profile />} />
              <Route path="geo" element={<GeoMap />} />
              <Route path="heatmap" element={<Heatmap />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
            </Route>
          </Routes>
        </Router>
        <ToastContainer position="top-right" autoClose={3000} />
      </NotificationProvider>
    </AuthProvider>
  );
}
