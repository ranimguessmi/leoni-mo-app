import { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

export default function TopBar({ title }) {
  const { user } = useAuth();
  const { notifications, markAllRead, clearNotification } = useSocket();
  const [showNotifs, setShowNotifs] = useState(false);
  const unread = notifications.filter(n => !n.read).length;

  const timeAgo = (date) => {
    const diff = (Date.now() - new Date(date)) / 1000;
    if (diff < 60) return 'à l\'instant';
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)}min`;
    return `il y a ${Math.floor(diff / 3600)}h`;
  };

  return (
    <div className="top-bar">
      <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text-primary)' }}>{title}</div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Date/Time */}
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            className="btn-icon"
            onClick={() => { setShowNotifs(!showNotifs); if (!showNotifs) markAllRead(); }}
          >
            🔔
            {unread > 0 && (
              <span className="notif-dot">{unread > 9 ? '9+' : unread}</span>
            )}
          </button>

          {showNotifs && (
            <div style={{
              position: 'absolute', right: 0, top: '110%',
              width: 320, background: 'var(--bg-card)',
              border: '1px solid var(--border)', borderRadius: 8,
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 999,
              overflow: 'hidden'
            }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Notifications</span>
                {notifications.length > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => clearNotification('all')}>
                    Tout effacer
                  </span>
                )}
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  Aucune notification
                </div>
              ) : (
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {notifications.slice(0, 10).map(n => (
                    <div key={n.id} style={{
                      padding: '12px 16px', borderBottom: '1px solid var(--border)',
                      display: 'flex', gap: 10, alignItems: 'flex-start',
                      background: n.read ? 'transparent' : 'rgba(88,166,255,0.05)'
                    }}>
                      <span style={{ fontSize: 20 }}>{n.type === 'new_reclamation' ? '🔔' : '✅'}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, marginBottom: 2 }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(n.time)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Current user */}
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {user?.prenom} {user?.nom}
        </div>
      </div>
    </div>
  );
}
