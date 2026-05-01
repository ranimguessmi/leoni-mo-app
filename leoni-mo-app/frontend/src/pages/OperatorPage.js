import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { moAPI, reclamationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/shared/TopBar';

const COLS = [
  { key: 'poste', label: 'Poste', width: 120 },
  { key: 'operation', label: 'Opérations', width: 280 },
  { key: 'boitier', label: 'Boitier', width: 140 },
  { key: 'description', label: 'Description', width: 200 },
  { key: 'reperes_fils', label: 'Repères Fils', width: 110 },
  { key: 'col', label: 'COL', width: 100 },
  { key: 'gauge', label: 'Gauge', width: 70 },
  { key: 'type', label: 'Type', width: 70 },
  { key: 'longueur', label: 'Longueur', width: 85 },
  { key: 'conn_from', label: 'Conn.From', width: 100 },
  { key: 'pin_from', label: 'PinFrom', width: 75 },
  { key: 'toufix_from', label: 'Toufix', width: 70 },
  { key: 'conn_to', label: 'Conn.To', width: 100 },
  { key: 'pin_to', label: 'PinTo', width: 70 },
  { key: 'toufix_to', label: 'Toufix', width: 70 },
];

export default function OperatorPage() {
  const { user } = useAuth();
  const [postes, setPostes] = useState([]);
  const [reference, setReference] = useState('');
  const [selectedPoste, setSelectedPoste] = useState(user?.poste || '');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [media, setMedia] = useState([]);
  const [showReclamation, setShowReclamation] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [reclForm, setReclForm] = useState({ description: '', priorite: 'normale', reperes_fils: '' });
  const [reclLoading, setReclLoading] = useState(false);
  const scannerRef = useRef();

  useEffect(() => {
    moAPI.getPostes().then(res => setPostes(res.data));
    scannerRef.current?.focus();
  }, []);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!reference.trim()) return;
    setLoading(true);
    try {
      const res = await moAPI.scanReference(reference.trim(), selectedPoste || undefined);
      setRecords(res.data.records);
      setSearched(true);
      if (res.data.records.length === 0) {
        toast('⚠️ Aucun enregistrement pour cette référence', { icon: '⚠️' });
      } else {
        toast.success(`${res.data.records.length} enregistrement(s) trouvé(s)`);
      }
      // Load media for first poste found
      if (res.data.records.length > 0) {
        const firstPoste = res.data.records[0].poste;
        moAPI.getMedia(firstPoste).then(r => setMedia(r.data));
      }
    } catch (err) {
      toast.error('Erreur lors de la recherche');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setReference('');
    setRecords([]);
    setSearched(false);
    setMedia([]);
    scannerRef.current?.focus();
  };

  const handleReclamation = async (e) => {
    e.preventDefault();
    if (!reclForm.description.trim()) return toast.error('Description requise');
    setReclLoading(true);
    try {
      await reclamationAPI.create({
        poste: selectedPoste || (records[0]?.poste),
        reference_cable: reference,
        reperes_fils: reclForm.reperes_fils,
        description: reclForm.description,
        priorite: reclForm.priorite,
      });
      toast.success('✅ Réclamation envoyée au technicien');
      setShowReclamation(false);
      setReclForm({ description: '', priorite: 'normale', reperes_fils: '' });
    } catch (err) {
      toast.error('Erreur lors de l\'envoi');
    } finally {
      setReclLoading(false);
    }
  };

  // Group records by poste
  const grouped = records.reduce((acc, row) => {
    const p = row.poste || 'Sans Poste';
    if (!acc[p]) acc[p] = [];
    acc[p].push(row);
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Interface Opérateur — Modes Opératoires" />

      <div className="page-content" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Scanner Section */}
        <div className="card">
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <form onSubmit={handleScan} style={{ display: 'flex', gap: 12, flex: 1, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <label className="form-label">📟 Scanner la référence câble</label>
                <input
                  ref={scannerRef}
                  className="form-control scanner-input"
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder="Scannez ou saisissez la référence..."
                  autoComplete="off"
                />
              </div>

              <div style={{ minWidth: 180 }}>
                <label className="form-label">🏭 Filtrer par Poste</label>
                <select className="form-control" value={selectedPoste} onChange={e => setSelectedPoste(e.target.value)}>
                  <option value="">Tous les postes</option>
                  {postes.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <button className="btn btn-primary" disabled={loading || !reference.trim()} style={{ height: 42 }}>
                {loading ? '⏳' : '🔍'} Rechercher
              </button>

              {searched && (
                <button type="button" className="btn btn-secondary" onClick={handleReset} style={{ height: 42 }}>
                  ↺ Réinitialiser
                </button>
              )}
            </form>
          </div>

          {searched && reference && (
            <div style={{ marginTop: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Référence: <strong style={{ color: 'var(--leoni-gold)' }}>{reference}</strong>
              </span>
              <span className="badge badge-info">{records.length} enregistrement(s)</span>
              {media.length > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={() => setShowMediaModal(true)}>
                  🎬 Voir Media ({media.length})
                </button>
              )}
              <button className="btn btn-danger btn-sm" onClick={() => setShowReclamation(true)} style={{ marginLeft: 'auto' }}>
                ⚠️ Signaler un Problème
              </button>
            </div>
          )}
        </div>

        {/* Results Table */}
        {searched && records.length > 0 && (
          <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
            <div className="card-header" style={{ padding: '12px 16px' }}>
              <div className="card-title">📋 Mode Opératoire — Fiat 600 / ODM 2465 / MHEV</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Référence: {reference}</div>
            </div>
            <div className="excel-table-wrapper" style={{ flex: 1, border: 'none', borderRadius: 0 }}>
              <table className="excel-table">
                <thead>
                  <tr>
                    {COLS.map(col => (
                      <th key={col.key} style={{ minWidth: col.width }}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(grouped).map(([poste, rows]) => (
                    rows.map((row, idx) => (
                      <tr key={row.id}>
                        {COLS.map(col => (
                          <td key={col.key} title={row[col.key] || ''}>
                            {row[col.key] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!searched && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: 12 }}>
            <div style={{ fontSize: 64 }}>📟</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>Prêt pour le scan</div>
            <div style={{ fontSize: 14 }}>Scannez un code-barres ou saisissez une référence câble</div>
          </div>
        )}

        {searched && records.length === 0 && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: 12 }}>
            <div style={{ fontSize: 64 }}>🔍</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>Aucun résultat</div>
            <div style={{ fontSize: 14 }}>La référence <strong style={{ color: 'var(--leoni-gold)' }}>{reference}</strong> ne correspond à aucun mode opératoire</div>
          </div>
        )}
      </div>

      {/* Reclamation Modal */}
      {showReclamation && (
        <div className="modal-overlay" onClick={() => setShowReclamation(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <div className="modal-title">⚠️ Signaler un Problème</div>
            <form onSubmit={handleReclamation}>
              <div className="form-group">
                <label className="form-label">Référence câble</label>
                <input className="form-control" value={reference} readOnly style={{ opacity: 0.7 }} />
              </div>
              <div className="form-group">
                <label className="form-label">Repère fil (optionnel)</label>
                <input className="form-control" value={reclForm.reperes_fils}
                  onChange={e => setReclForm({ ...reclForm, reperes_fils: e.target.value })}
                  placeholder="Ex: F414FR" />
              </div>
              <div className="form-group">
                <label className="form-label">Priorité</label>
                <select className="form-control" value={reclForm.priorite}
                  onChange={e => setReclForm({ ...reclForm, priorite: e.target.value })}>
                  <option value="basse">🟢 Basse</option>
                  <option value="normale">🔵 Normale</option>
                  <option value="haute">🟡 Haute</option>
                  <option value="critique">🔴 Critique</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description du problème *</label>
                <textarea className="form-control" rows={4}
                  value={reclForm.description}
                  onChange={e => setReclForm({ ...reclForm, description: e.target.value })}
                  placeholder="Décrivez le problème rencontré..."
                  required />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowReclamation(false)}>
                  Annuler
                </button>
                <button className="btn btn-danger flex-1" disabled={reclLoading}>
                  {reclLoading ? '⏳...' : '📤 Envoyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Media Modal */}
      {showMediaModal && (
        <div className="modal-overlay" onClick={() => setShowMediaModal(false)}>
          <div className="modal fade-in" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
            <div className="modal-title">🎬 Médias du Mode Opératoire</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              {media.map(m => (
                <div key={m.id} style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}
                  onClick={() => setSelectedMedia(m)}>
                  {m.type === 'image' ? (
                    <img src={`/uploads/${m.filename}`} alt={m.description} style={{ width: '100%', height: 120, objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: 120, background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                      🎥
                    </div>
                  )}
                  <div style={{ padding: '8px 10px', fontSize: 12, color: 'var(--text-secondary)' }}>{m.description || m.original_name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full media view */}
      {selectedMedia && (
        <div className="modal-overlay" onClick={() => setSelectedMedia(null)}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            {selectedMedia.type === 'image' ? (
              <img src={`/uploads/${selectedMedia.filename}`} alt="" style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 8 }} />
            ) : (
              <video controls style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 8 }}>
                <source src={`/uploads/${selectedMedia.filename}`} />
              </video>
            )}
            <div style={{ textAlign: 'center', marginTop: 8, color: 'white', fontSize: 13 }}>{selectedMedia.description}</div>
          </div>
        </div>
      )}
    </div>
  );
}
