import { useState, useEffect } from 'react';
import { reclamationAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

const STATUT_LABELS = { ouverte: '🔴 Ouverte', en_cours: '🟡 En cours', resolue: '✅ Résolue', fermee: '⬛ Fermée' };
const STATUT_BADGE = { ouverte: 'danger', en_cours: 'warning', resolue: 'success', fermee: 'muted' };

export default function OperatorReclamationsPage() {
  const [reclamations, setReclamations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    reclamationAPI.getAll({}).then(res => {
      setReclamations(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Mes Réclamations" />
      <div className="page-content">
        <div className="page-title">⚠️ Mes Réclamations</div>

        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>⏳ Chargement...</div>
        ) : reclamations.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 60 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <div>Aucune réclamation enregistrée</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {reclamations.map(r => (
              <div key={r.id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelected(selected?.id === r.id ? null : r)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                      <span className={`badge badge-${STATUT_BADGE[r.statut]}`}>{STATUT_LABELS[r.statut]}</span>
                      <span className="badge badge-info">{r.priorite}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleString('fr-FR')}</span>
                    </div>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Poste: {r.poste}</div>
                    {r.reference_cable && <div style={{ fontSize: 13, color: 'var(--leoni-gold)' }}>Réf: {r.reference_cable}</div>}
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{r.description}</div>
                  </div>
                  <div style={{ fontSize: 20 }}>{selected?.id === r.id ? '▲' : '▼'}</div>
                </div>

                {selected?.id === r.id && (
                  <div className="fade-in" style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                    {r.ai_suggestion && (
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>🤖 Suggestion IA</div>
                        <div style={{ background: 'rgba(88,166,255,0.08)', border: '1px solid rgba(88,166,255,0.2)', padding: 10, borderRadius: 6, fontSize: 13, color: 'var(--info)' }}>
                          {r.ai_suggestion}
                        </div>
                      </div>
                    )}
                    {r.solution && (
                      <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>✅ Solution du technicien ({r.technicien_nom})</div>
                        <div style={{ background: 'rgba(63,185,80,0.08)', border: '1px solid rgba(63,185,80,0.3)', padding: 12, borderRadius: 6, fontSize: 13 }}>
                          {r.solution}
                        </div>
                      </div>
                    )}
                    {!r.solution && (
                      <div style={{ color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic' }}>
                        En attente de réponse du technicien...
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
