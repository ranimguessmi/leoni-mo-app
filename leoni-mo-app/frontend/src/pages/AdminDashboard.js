import { useState, useEffect } from 'react';
import { reclamationAPI, moAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [moStats, setMoStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reclamationAPI.getStats(),
      moAPI.getAll({ limit: 1 })
    ]).then(([sRes, mRes]) => {
      setStats(sRes.data);
      setMoStats(mRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Dashboard Admin" />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        ⏳ Chargement...
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Dashboard Admin — LEONI" />
      <div className="page-content">
        <div className="page-title">📊 Tableau de Bord</div>

        {/* KPI Stats */}
        <div className="stats-grid">
          <div className="stat-card" style={{ borderLeft: '3px solid var(--leoni-red)' }}>
            <div className="stat-icon">📋</div>
            <div className="stat-value" style={{ color: 'var(--leoni-red)' }}>{moStats?.total || 0}</div>
            <div className="stat-label">Modes Opératoires</div>
          </div>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--danger)' }}>
            <div className="stat-icon">🔴</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats?.open || 0}</div>
            <div className="stat-label">Réclamations ouvertes</div>
          </div>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--success)' }}>
            <div className="stat-icon">✅</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{stats?.resolved || 0}</div>
            <div className="stat-label">Réclamations résolues</div>
          </div>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--warning)' }}>
            <div className="stat-icon">⚡</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>
              {stats?.byPriorite?.find(p => p.priorite === 'critique')?.count || 0}
            </div>
            <div className="stat-label">Critiques en cours</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Recent reclamations */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">🕐 Réclamations Récentes</div>
            </div>
            {stats?.recent?.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>Aucune réclamation</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {stats?.recent?.map(r => (
                  <div key={r.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 20 }}>
                      {r.priorite === 'critique' ? '🔴' : r.priorite === 'haute' ? '🟡' : '🔵'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{r.operateur_nom}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        Poste: {r.poste} • {r.description?.substring(0, 60)}...
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(r.created_at).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reclamations by poste */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">📍 Réclamations par Poste</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {stats?.byPoste?.map((p, i) => (
                <div key={p.poste} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 20, textAlign: 'right', color: 'var(--text-muted)', fontSize: 12 }}>{i + 1}</div>
                  <div style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{p.poste}</div>
                  <div style={{ width: 120, height: 8, background: 'var(--bg-hover)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${(p.count / (stats.byPoste[0]?.count || 1)) * 100}%`,
                      background: 'var(--leoni-red)',
                      borderRadius: 4
                    }} />
                  </div>
                  <div style={{ width: 30, textAlign: 'right', fontSize: 13, fontWeight: 700 }}>{p.count}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Priority breakdown */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">📊 Par Priorité</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { key: 'critique', label: '🔴 Critique', color: 'var(--danger)' },
                { key: 'haute', label: '🟡 Haute', color: 'var(--warning)' },
                { key: 'normale', label: '🔵 Normale', color: 'var(--info)' },
                { key: 'basse', label: '⚫ Basse', color: 'var(--text-muted)' },
              ].map(item => {
                const found = stats?.byPriorite?.find(p => p.priorite === item.key);
                const count = found?.count || 0;
                return (
                  <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 80, fontSize: 13 }}>{item.label}</div>
                    <div style={{ flex: 1, height: 20, background: 'var(--bg-hover)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${count > 0 ? Math.max(4, (count / Math.max(...(stats?.byPriorite?.map(p => p.count) || [1]))) * 100) : 0}%`,
                        background: item.color, borderRadius: 4,
                        transition: 'width 0.5s ease',
                        display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 6
                      }}>
                        {count > 0 && <span style={{ fontSize: 11, color: 'white', fontWeight: 700 }}>{count}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick links */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">⚡ Accès Rapide</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { icon: '📁', label: 'Importer Excel', path: '/admin/import', color: 'var(--excel-header)' },
                { icon: '📋', label: 'Modes Opératoires', path: '/admin/mo', color: 'var(--info)' },
                { icon: '👥', label: 'Utilisateurs', path: '/admin/users', color: 'var(--warning)' },
                { icon: '🗂️', label: 'Audit Logs', path: '/admin/audit', color: 'var(--text-secondary)' },
              ].map(item => (
                <a key={item.path} href={item.path} style={{ textDecoration: 'none' }}>
                  <div style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '16px',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    cursor: 'pointer', transition: 'all 0.15s',
                    background: 'var(--bg-secondary)'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-secondary)'}>
                    <div style={{ fontSize: 28 }}>{item.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: item.color, textAlign: 'center' }}>{item.label}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
