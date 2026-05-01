import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { reclamationAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

const STATUT_LABELS = { ouverte: '🔴 Ouverte', en_cours: '🟡 En cours', resolue: '✅ Résolue', fermee: '⬛ Fermée' };
const PRIORITE_COLORS = { critique: 'danger', haute: 'warning', normale: 'info', basse: 'muted' };

export default function TechnicienPage() {
  const [reclamations, setReclamations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [solution, setSolution] = useState('');
  const [responding, setResponding] = useState(false);
  const [filter, setFilter] = useState({ statut: 'ouverte', priorite: '', poste: '' });
  const [stats, setStats] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [rRes, sRes] = await Promise.all([
        reclamationAPI.getAll(filter),
        reclamationAPI.getStats()
      ]);
      setReclamations(rRes.data.data);
      setStats(sRes.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  const handleRespond = async (e) => {
    e.preventDefault();
    if (!solution.trim()) return toast.error('Solution requise');
    setResponding(true);
    try {
      await reclamationAPI.respond(selected.id, { solution, statut: 'resolue' });
      toast.success('✅ Réponse envoyée à l\'opérateur');
      setSelected(null);
      setSolution('');
      load();
    } catch (err) {
      toast.error('Erreur');
    } finally {
      setResponding(false);
    }
  };

  const handleStatusChange = async (id, statut) => {
    try {
      await reclamationAPI.respond(id, { solution: selected?.solution || 'Mise à jour statut', statut });
      toast.success('Statut mis à jour');
      load();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const timeAgo = (date) => {
    const diff = (Date.now() - new Date(date)) / 1000;
    if (diff < 3600) return `${Math.floor(diff / 60)}min`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}j`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Interface Technicien — Réclamations" />
      <div className="page-content">

        {/* Stats */}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🔴</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.open}</div>
              <div className="stat-label">Réclamations ouvertes</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.resolved}</div>
              <div className="stat-label">Résolues</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📍</div>
              <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.byPoste?.length || 0}</div>
              <div className="stat-label">Postes concernés</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-value" style={{ color: 'var(--warning)' }}>
                {stats.byPriorite?.find(p => p.priorite === 'critique')?.count || 0}
              </div>
              <div className="stat-label">Critiques</div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="card mb-4">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <select className="form-control" style={{ width: 160 }} value={filter.statut} onChange={e => setFilter({ ...filter, statut: e.target.value })}>
              <option value="">Tous les statuts</option>
              <option value="ouverte">🔴 Ouverte</option>
              <option value="en_cours">🟡 En cours</option>
              <option value="resolue">✅ Résolue</option>
              <option value="fermee">⬛ Fermée</option>
            </select>
            <select className="form-control" style={{ width: 160 }} value={filter.priorite} onChange={e => setFilter({ ...filter, priorite: e.target.value })}>
              <option value="">Toutes priorités</option>
              <option value="critique">🔴 Critique</option>
              <option value="haute">🟡 Haute</option>
              <option value="normale">🔵 Normale</option>
              <option value="basse">⚫ Basse</option>
            </select>
            <button className="btn btn-secondary" onClick={load}>🔄 Actualiser</button>
          </div>
        </div>

        {/* List */}
        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 400px' : '1fr', gap: 16 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="excel-table">
              <thead>
                <tr>
                  <th>Opérateur</th>
                  <th>Poste</th>
                  <th>Référence</th>
                  <th>Description</th>
                  <th>Priorité</th>
                  <th>Statut</th>
                  <th>Âge</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>⏳ Chargement...</td></tr>
                ) : reclamations.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Aucune réclamation</td></tr>
                ) : (
                  reclamations.map(r => (
                    <tr key={r.id} style={{ cursor: 'pointer', background: selected?.id === r.id ? 'rgba(88,166,255,0.08)' : '' }}
                      onClick={() => { setSelected(r); setSolution(r.solution || ''); }}>
                      <td>{r.operateur_nom}</td>
                      <td><strong>{r.poste}</strong></td>
                      <td style={{ color: 'var(--leoni-gold)' }}>{r.reference_cable || '-'}</td>
                      <td style={{ maxWidth: 200 }}>{r.description?.substring(0, 60)}{r.description?.length > 60 ? '...' : ''}</td>
                      <td><span className={`badge badge-${PRIORITE_COLORS[r.priorite]}`}>{r.priorite}</span></td>
                      <td><span style={{ fontSize: 12 }}>{STATUT_LABELS[r.statut]}</span></td>
                      <td style={{ color: 'var(--text-muted)' }}>{timeAgo(r.created_at)}</td>
                      <td>
                        {r.statut === 'ouverte' && (
                          <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); setSelected(r); setSolution(''); }}>
                            Répondre
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Detail Panel */}
          {selected && (
            <div className="card fade-in" style={{ alignSelf: 'start', position: 'sticky', top: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontWeight: 700 }}>Détail Réclamation</div>
                <button className="btn-icon" onClick={() => setSelected(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Opérateur</span><div style={{ fontWeight: 600 }}>{selected.operateur_nom}</div></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Poste</span><div style={{ fontWeight: 600, color: 'var(--leoni-red)' }}>{selected.poste}</div></div>
                {selected.reference_cable && <div><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Référence câble</span><div style={{ fontWeight: 600, color: 'var(--leoni-gold)' }}>{selected.reference_cable}</div></div>}
                {selected.reperes_fils && <div><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Repère fil</span><div>{selected.reperes_fils}</div></div>}
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Description</span>
                  <div style={{ background: 'var(--bg-secondary)', padding: 10, borderRadius: 6, marginTop: 4, fontSize: 13 }}>{selected.description}</div>
                </div>

                {selected.ai_suggestion && (
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>🤖 Suggestion IA</span>
                    <div style={{ background: 'rgba(88,166,255,0.08)', border: '1px solid rgba(88,166,255,0.2)', padding: 10, borderRadius: 6, marginTop: 4, fontSize: 12, color: 'var(--info)' }}>
                      {selected.ai_suggestion}
                    </div>
                  </div>
                )}
              </div>

              {selected.statut === 'ouverte' || selected.statut === 'en_cours' ? (
                <form onSubmit={handleRespond}>
                  <div className="form-group">
                    <label className="form-label">Solution / Réponse</label>
                    <textarea className="form-control" rows={4}
                      value={solution}
                      onChange={e => setSolution(e.target.value)}
                      placeholder="Décrivez la solution apportée..."
                      required />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary flex-1 btn-sm"
                      onClick={() => handleStatusChange(selected.id, 'en_cours')}>
                      🟡 En cours
                    </button>
                    <button className="btn btn-success flex-1 btn-sm" disabled={responding}>
                      {responding ? '⏳' : '✅ Résoudre'}
                    </button>
                  </div>
                </form>
              ) : (
                selected.solution && (
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Solution apportée</span>
                    <div style={{ background: 'rgba(63,185,80,0.08)', border: '1px solid rgba(63,185,80,0.2)', padding: 10, borderRadius: 6, marginTop: 4, fontSize: 13 }}>
                      {selected.solution}
                    </div>
                    <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                      Par: {selected.technicien_nom} — {new Date(selected.resolved_at).toLocaleString('fr-FR')}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
