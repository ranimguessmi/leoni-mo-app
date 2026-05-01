import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const NAV_ITEMS = {
  operateur: [
    { icon: '📟', label: 'Scanner', path: '/operateur' },
    { icon: '📋', label: 'Mes Réclamations', path: '/operateur/reclamations' },
  ],
  technicien: [
    { icon: '🛠️', label: 'Réclamations', path: '/technicien' },
    { icon: '📊', label: 'Modes Opératoires', path: '/technicien/mo' },
  ],
  admin: [
    { icon: '📊', label: 'Dashboard', path: '/admin' },
    { icon: '📋', label: 'Modes Opératoires', path: '/admin/mo' },
    { icon: '📁', label: 'Import Excel', path: '/admin/import' },
    { icon: '🛠️', label: 'Réclamations', path: '/admin/reclamations' },
    { icon: '👥', label: 'Utilisateurs', path: '/admin/users' },
    { icon: '🗂️', label: 'Audit Logs', path: '/admin/audit' },
  ],
};

const ROLE_LABELS = { admin: 'Administrateur', technicien: 'Technicien', operateur: 'Opérateur' };
const ROLE_COLORS = { admin: '#c8102e', technicien: '#58a6ff', operateur: '#3fb950' };

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { notifications } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const unread = notifications.filter(n => !n.read).length;
  const items = NAV_ITEMS[user?.role] || [];

  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="nav-logo">
        <div style={{ fontSize: 28 }}>🏭</div>
        <div>
          <div className="nav-logo-text">LEONI</div>
          <div className="nav-logo-sub">Modes Opératoires</div>
        </div>
      </div>

      {/* User info */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: `${ROLE_COLORS[user?.role]}22`,
            border: `2px solid ${ROLE_COLORS[user?.role]}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0
          }}>
            {user?.role === 'admin' ? '👨‍💼' : user?.role === 'technicien' ? '🔧' : '👷'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.prenom} {user?.nom}
            </div>
            <div style={{ fontSize: 11, color: ROLE_COLORS[user?.role] }}>
              {ROLE_LABELS[user?.role]}
            </div>
          </div>
        </div>
        {user?.poste && (
          <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-hover)', padding: '3px 8px', borderRadius: 4 }}>
            📍 {user.poste}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        <div className="nav-section">Navigation</div>
        {items.map(item => (
          <div
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {item.label}
            </span>
            {item.label === 'Réclamations' && unread > 0 && (
              <span style={{
                background: 'var(--leoni-red)', color: 'white', borderRadius: 10,
                padding: '1px 6px', fontSize: 10, fontWeight: 700, marginLeft: 'auto', flexShrink: 0
              }}>
                {unread}
              </span>
            )}
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
        <div
          className="nav-item"
          onClick={() => { logout(); navigate('/login'); }}
          style={{ color: 'var(--danger)' }}
        >
          <span className="nav-icon">🚪</span>
          <span>Déconnexion</span>
        </div>
      </div>
    </div>
  );
}
