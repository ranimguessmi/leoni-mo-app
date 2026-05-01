import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import './index.css';

import LoginPage from './pages/LoginPage';
import OperatorPage from './pages/OperatorPage';
import OperatorReclamationsPage from './pages/OperatorReclamationsPage';
import TechnicienPage from './pages/TechnicienPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminMOPage from './pages/AdminMOPage';
import AdminImportPage from './pages/AdminImportPage';
import AdminUsersPage from './pages/AdminUsersPage';
import Sidebar from './components/shared/Sidebar';
import TopBar from './components/shared/TopBar';
import { userAPI } from './services/api';

function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    userAPI.getAuditLogs({ limit: 100 }).then(res => setLogs(res.data)).finally(() => setLoading(false));
  }, []);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Journal d'Audit" />
      <div className="page-content">
        <div className="page-title">🗂️ Journal d'Audit — Traçabilité</div>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="excel-table">
            <thead>
              <tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Table</th><th>Enregistrement</th><th>Détails</th><th>IP</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>⏳ Chargement...</td></tr>
                : logs.length === 0 ? <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Aucun log</td></tr>
                : logs.map(log => (
                  <tr key={log.id}>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(log.created_at).toLocaleString('fr-FR')}</td>
                    <td style={{ fontWeight: 500 }}>{log.user_nom || '—'}</td>
                    <td><span className="badge badge-info" style={{ fontSize: 10 }}>{log.action}</span></td>
                    <td style={{ color: 'var(--text-muted)' }}>{log.table_name || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--leoni-gold)' }}>{log.record_id || '—'}</td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>{JSON.stringify(log.details || {}).substring(0, 60)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{log.ip_address || '—'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'var(--text-muted)', flexDirection:'column', gap:16 }}>
      <div style={{ fontSize:48 }}>🏭</div>
      <div>Chargement LEONI MO...</div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const home = { admin:'/admin', technicien:'/technicien', operateur:'/operateur' };
    return <Navigate to={home[user.role]||'/login'} replace />;
  }
  return children;
}

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">{children}</div>
    </div>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  const home = { admin:'/admin', technicien:'/technicien', operateur:'/operateur' };
  return <Navigate to={home[user.role]||'/login'} replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  const homeFor = (u) => ({ admin:'/admin', technicien:'/technicien', operateur:'/operateur' }[u?.role]||'/login');

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user)} replace /> : <LoginPage />} />

      <Route path="/operateur" element={<ProtectedRoute roles={['operateur']}><AppLayout><OperatorPage /></AppLayout></ProtectedRoute>} />
      <Route path="/operateur/reclamations" element={<ProtectedRoute roles={['operateur']}><AppLayout><OperatorReclamationsPage /></AppLayout></ProtectedRoute>} />

      <Route path="/technicien" element={<ProtectedRoute roles={['technicien']}><AppLayout><TechnicienPage /></AppLayout></ProtectedRoute>} />
      <Route path="/technicien/mo" element={<ProtectedRoute roles={['technicien']}><AppLayout><AdminMOPage /></AppLayout></ProtectedRoute>} />

      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminDashboard /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/mo" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminMOPage /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/import" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminImportPage /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/reclamations" element={<ProtectedRoute roles={['admin']}><AppLayout><TechnicienPage /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AppLayout><AdminUsersPage /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/audit" element={<ProtectedRoute roles={['admin']}><AppLayout><AuditPage /></AppLayout></ProtectedRoute>} />

      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background:'#21262d', color:'#e6edf3', border:'1px solid #30363d', borderRadius:'8px', fontSize:'14px' },
              success: { iconTheme:{ primary:'#3fb950', secondary:'#21262d' } },
              error: { iconTheme:{ primary:'#f85149', secondary:'#21262d' } },
              duration: 3500,
            }}
          />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
