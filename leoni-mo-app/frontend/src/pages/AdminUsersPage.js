import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { userAPI, moAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

const DEFAULT_FORM = { nom: '', prenom: '', email: '', password: '', role: 'operateur', poste: '', matricule: '', is_active: true };
const ROLE_ICONS = { admin: '👨‍💼', technicien: '🔧', operateur: '👷' };

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [postes, setPostes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([userAPI.getAll(), moAPI.getPostes()]);
      setUsers(uRes.data);
      setPostes(pRes.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm(DEFAULT_FORM);
    setEditId(null);
    setShowModal(true);
  };

  const openEdit = (user) => {
    setForm({ ...user, password: '', is_active: user.is_active });
    setEditId(user.id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editId && !form.password) return toast.error('Mot de passe requis');
    setSaving(true);
    try {
      if (editId) {
        await userAPI.update(editId, form);
        toast.success('✅ Utilisateur mis à jour');
      } else {
        await userAPI.create(form);
        toast.success('✅ Utilisateur créé');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user) => {
    try {
      await userAPI.update(user.id, { ...user, is_active: !user.is_active });
      toast.success(`Utilisateur ${!user.is_active ? 'activé' : 'désactivé'}`);
      load();
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const roleCount = (role) => users.filter(u => u.role === role).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Gestion des Utilisateurs" />
      <div className="page-content">

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          {['admin', 'technicien', 'operateur'].map(role => (
            <div className="stat-card" key={role}>
              <div className="stat-icon">{ROLE_ICONS[role]}</div>
              <div className="stat-value">{roleCount(role)}</div>
              <div className="stat-label">{role.charAt(0).toUpperCase() + role.slice(1)}s</div>
            </div>
          ))}
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-value">{users.filter(u => u.is_active).length}</div>
            <div className="stat-label">Actifs</div>
          </div>
        </div>

        {/* Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '12px 16px' }}>
            <div className="card-title">👥 Liste des Utilisateurs</div>
            <button className="btn btn-primary btn-sm" onClick={openCreate}>+ Nouvel utilisateur</button>
          </div>
          <table className="excel-table">
            <thead>
              <tr>
                <th>Rôle</th>
                <th>Nom & Prénom</th>
                <th>Email</th>
                <th>Matricule</th>
                <th>Poste</th>
                <th>Statut</th>
                <th>Dernière connexion</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>⏳ Chargement...</td></tr>
              ) : users.map(user => (
                <tr key={user.id}>
                  <td>
                    <span style={{ fontSize: 18 }}>{ROLE_ICONS[user.role]}</span>{' '}
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{user.role}</span>
                  </td>
                  <td><strong>{user.nom} {user.prenom}</strong></td>
                  <td style={{ color: 'var(--info)' }}>{user.email}</td>
                  <td style={{ color: 'var(--leoni-gold)' }}>{user.matricule || '-'}</td>
                  <td>{user.poste || '-'}</td>
                  <td>
                    <span className={`badge badge-${user.is_active ? 'success' : 'muted'}`}>
                      {user.is_active ? '✅ Actif' : '⬛ Inactif'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    {user.last_login ? new Date(user.last_login).toLocaleString('fr-FR') : 'Jamais'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(user)}>✏️</button>
                      <button
                        className={`btn btn-sm ${user.is_active ? 'btn-warning' : 'btn-success'}`}
                        onClick={() => handleToggleActive(user)}
                        title={user.is_active ? 'Désactiver' : 'Activer'}
                      >
                        {user.is_active ? '🔒' : '🔓'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editId ? '✏️ Modifier Utilisateur' : '+ Nouvel Utilisateur'}</div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Nom *</label>
                  <input className="form-control" value={form.nom} onChange={e => setForm(f => ({ ...f, nom: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Prénom *</label>
                  <input className="form-control" value={form.prenom} onChange={e => setForm(f => ({ ...f, prenom: e.target.value }))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-control" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Matricule</label>
                  <input className="form-control" value={form.matricule} onChange={e => setForm(f => ({ ...f, matricule: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rôle *</label>
                  <select className="form-control" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                    <option value="operateur">👷 Opérateur</option>
                    <option value="technicien">🔧 Technicien</option>
                    <option value="admin">👨‍💼 Admin</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Poste</label>
                <select className="form-control" value={form.poste} onChange={e => setForm(f => ({ ...f, poste: e.target.value }))}>
                  <option value="">Sans poste</option>
                  {postes.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{editId ? 'Nouveau mot de passe (laisser vide = inchangé)' : 'Mot de passe *'}</label>
                <input className="form-control" type="password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={editId ? 'Laisser vide pour conserver' : 'Minimum 8 caractères'}
                  required={!editId} />
              </div>
              {editId && (
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <span className="form-label" style={{ margin: 0 }}>Compte actif</span>
                  </label>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowModal(false)}>Annuler</button>
                <button className="btn btn-primary flex-1" disabled={saving}>
                  {saving ? '⏳...' : editId ? '💾 Sauvegarder' : '+ Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
