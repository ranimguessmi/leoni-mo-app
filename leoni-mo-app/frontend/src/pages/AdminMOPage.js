import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { moAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

const COLS = [
  { key: 'poste', label: 'Poste' },
  { key: 'operation', label: 'Opérations' },
  { key: 'boitier', label: 'Boitier' },
  { key: 'description', label: 'Description' },
  { key: 'reperes_fils', label: 'Repères Fils' },
  { key: 'col', label: 'COL' },
  { key: 'gauge', label: 'Gauge' },
  { key: 'type', label: 'Type' },
  { key: 'longueur', label: 'Longueur' },
  { key: 'conn_from', label: 'Conn.From' },
  { key: 'pin_from', label: 'PinFrom' },
  { key: 'toufix_from', label: 'Toufix' },
  { key: 'conn_to', label: 'Conn.To' },
  { key: 'pin_to', label: 'PinTo' },
  { key: 'toufix_to', label: 'Toufix' },
  { key: 'status', label: 'Statut' },
  { key: 'version', label: 'Version' },
];

const STATUS_COLORS = { publie: 'success', valide: 'info', brouillon: 'warning', obsolete: 'muted' };

export default function AdminMOPage() {
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ poste: '', search: '', status: '', page: 1, limit: 50 });
  const [postes, setPostes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([moAPI.getAll(filters), moAPI.getPostes()]);
      console.log("RES:", res.data);
      setRecords(res.data || []);
      setTotal(res.data?.length || 0);
      setPostes(pRes.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filters.page, filters.poste, filters.status]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters(f => ({ ...f, page: 1 }));
    load();
  };

  const handleEdit = (record) => {
    setEditing(record.id);
    setEditForm({ ...record });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await moAPI.update(editing, editForm);
      toast.success('✅ Enregistrement mis à jour');
      setEditing(null);
      load();
    } catch (err) {
      toast.error('Erreur de sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Modes Opératoires — Gestion" />
      <div className="page-content" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* Filters */}
        <div className="card mb-4">
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label className="form-label">Poste</label>
              <select className="form-control" style={{ width: 160 }} value={filters.poste}
                onChange={e => setFilters(f => ({ ...f, poste: e.target.value, page: 1 }))}>
                <option value="">Tous</option>
                {postes.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Statut</label>
              <select className="form-control" style={{ width: 140 }} value={filters.status}
                onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
                <option value="">Tous</option>
                <option value="publie">✅ Publié</option>
                <option value="valide">🔵 Validé</option>
                <option value="brouillon">📝 Brouillon</option>
                <option value="obsolete">⬛ Obsolète</option>
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <label className="form-label">Recherche</label>
              <input className="form-control" placeholder="Repère, description, opération..."
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
            </div>
            <button className="btn btn-primary">🔍 Rechercher</button>
          </form>
          <div style={{ marginTop: 12, color: 'var(--text-muted)', fontSize: 13 }}>
            Total: <strong>{total}</strong> enregistrement(s)
          </div>
        </div>

        {/* Table */}
        <div className="card" style={{ flex: 1, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="excel-table-wrapper" style={{ flex: 1, border: 'none', borderRadius: 0 }}>
            <table className="excel-table">
              <thead>
                <tr>
                  {COLS.map(c => <th key={c.key}>{c.label}</th>)}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={COLS.length + 1} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>⏳ Chargement...</td></tr>
                ) : (records || []).map(row => (
                  editing === row.id ? (
                    <tr key={row.id} style={{ background: 'rgba(88,166,255,0.06)' }}>
                      {COLS.map(col => (
                        <td key={col.key}>
                          {col.key === 'status' ? (
                            <select className="form-control" style={{ fontSize: 12, padding: '3px 6px' }}
                              value={editForm[col.key] || ''}
                              onChange={e => setEditForm(f => ({ ...f, [col.key]: e.target.value }))}>
                              <option value="publie">publie</option>
                              <option value="valide">valide</option>
                              <option value="brouillon">brouillon</option>
                              <option value="obsolete">obsolete</option>
                            </select>
                          ) : col.key === 'version' ? (
                            <span>{editForm.version}</span>
                          ) : (
                            <input
                              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--info)', borderRadius: 4, padding: '3px 6px', color: 'var(--text-primary)', fontSize: 12, width: '100%', minWidth: 60 }}
                              value={editForm[col.key] ?? ''}
                              onChange={e => setEditForm(f => ({ ...f, [col.key]: e.target.value }))}
                            />
                          )}
                        </td>
                      ))}
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-success btn-sm" onClick={handleSave} disabled={saving}>
                            {saving ? '⏳' : '💾'}
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>✕</button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={row.id}>
                      {COLS.map(col => (
                        <td key={col.key} title={row[col.key] || ''}>
                          {col.key === 'status' ? (
                            <span className={`badge badge-${STATUS_COLORS[row[col.key]] || 'muted'}`}>{row[col.key]}</span>
                          ) : (
                            row[col.key] ?? ''
                          )}
                        </td>
                      ))}
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>✏️</button>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn btn-secondary btn-sm" disabled={filters.page <= 1}
              onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>← Précédent</button>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Page {filters.page} / {Math.ceil(total / filters.limit)}
            </span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page >= Math.ceil(total / filters.limit)}
              onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>Suivant →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
