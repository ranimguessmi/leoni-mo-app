import { useState, useRef ,useEffect} from 'react';
import toast from 'react-hot-toast';
import { moAPI, mediaAPI } from '../services/api';
import TopBar from '../components/shared/TopBar';

export default function AdminImportPage() {
  const [excelFile, setExcelFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaForm, setMediaForm] = useState({ poste: '', operation: '', description: '', type: 'image' });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [postes, setPostes] = useState([]);
  const excelRef = useRef();
  const mediaRef = useRef();

  useEffect(() => {
    moAPI.getPostes().then(res => setPostes(res.data));
  }, []);

  const handleExcelImport = async (e) => {
    e.preventDefault();
    if (!excelFile) return toast.error('Sélectionnez un fichier Excel');
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('excel', excelFile);
      const res = await moAPI.importExcel(formData);
      setImportResult(res.data);
      toast.success(`✅ Import réussi: ${res.data.inserted} enregistrements`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur d\'import');
    } finally {
      setImporting(false);
    }
  };

  const handleMediaUpload = async (e) => {
    e.preventDefault();
    if (!mediaFile) return toast.error('Sélectionnez un fichier média');
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', mediaFile);
      Object.entries(mediaForm).forEach(([k, v]) => formData.append(k, v));
      await mediaAPI.upload(formData);
      toast.success('✅ Média uploadé avec succès');
      setMediaFile(null);
      setMediaForm({ poste: '', operation: '', description: '', type: 'image' });
      if (mediaRef.current) mediaRef.current.value = '';
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur d\'upload');
    } finally {
      setUploadingMedia(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar title="Import & Gestion des Fichiers" />
      <div className="page-content">
        <div className="page-title">📁 Import Excel & Médias</div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

          {/* Excel Import */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">📊 Importer un fichier Excel</div>
            </div>
            <div style={{ background: 'rgba(33,115,70,0.08)', border: '1px solid rgba(33,115,70,0.3)', borderRadius: 6, padding: 12, marginBottom: 16, fontSize: 13 }}>
              <strong>ℹ️ Format attendu:</strong><br />
              Le fichier Excel doit correspondre à la structure du MO LEONI:<br />
              <code style={{ fontSize: 11 }}>Ligne 1: Titre • Ligne 2: En-têtes (Poste, Opérations, Boitier...) • Ligne 3+: Données</code>
            </div>

            <form onSubmit={handleExcelImport}>
              <div className="form-group">
                <label className="form-label">Fichier Excel (.xlsx, .xls)</label>
                <div
                  style={{
                    border: '2px dashed var(--border)', borderRadius: 8, padding: 32,
                    textAlign: 'center', cursor: 'pointer',
                    background: excelFile ? 'rgba(33,115,70,0.06)' : 'transparent',
                    transition: 'all 0.15s'
                  }}
                  onClick={() => excelRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--info)'; }}
                  onDragLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                  onDrop={e => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = 'var(--border)';
                    const f = e.dataTransfer.files[0];
                    if (f) setExcelFile(f);
                  }}
                >
                  <div style={{ fontSize: 40, marginBottom: 8 }}>📊</div>
                  {excelFile ? (
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--success)' }}>✅ {excelFile.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(excelFile.size / 1024).toFixed(0)} KB</div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontWeight: 600 }}>Glisser-déposer ou cliquer</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Fichiers .xlsx ou .xls</div>
                    </div>
                  )}
                  <input ref={excelRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }}
                    onChange={e => setExcelFile(e.target.files[0])} />
                </div>
              </div>

              <button className="btn btn-primary w-full" disabled={importing || !excelFile}>
                {importing ? '⏳ Import en cours...' : '📥 Importer dans PostgreSQL'}
              </button>
            </form>

            {importResult && (
              <div style={{ marginTop: 16, background: 'rgba(63,185,80,0.08)', border: '1px solid rgba(63,185,80,0.3)', borderRadius: 6, padding: 16 }}>
                <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 8 }}>✅ Import réussi</div>
                <div style={{ fontSize: 13 }}>Importés: <strong>{importResult.imported}</strong></div>
                <div style={{ fontSize: 13 }}>Ignorés: <strong>{importResult.skipped}</strong></div>
              </div>
            )}
          </div>

          {/* Media Upload */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">🎬 Ajouter Média (Image / Vidéo)</div>
            </div>

            <form onSubmit={handleMediaUpload}>
              <div className="form-group">
                <label className="form-label">Poste associé</label>
                <select className="form-control" value={mediaForm.poste}
                  onChange={e => setMediaForm(f => ({ ...f, poste: e.target.value }))}>
                  <option value="">Sélectionner un poste...</option>
                  {postes.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Opération associée (optionnel)</label>
                <input className="form-control" value={mediaForm.operation}
                  onChange={e => setMediaForm(f => ({ ...f, operation: e.target.value }))}
                  placeholder="Ex: Prendre et encliqueter Fil..." />
              </div>
              <div className="form-group">
                <label className="form-label">Type de média</label>
                <select className="form-control" value={mediaForm.type}
                  onChange={e => setMediaForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="image">🖼️ Image</option>
                  <option value="video">🎥 Vidéo</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description (optionnel)</label>
                <input className="form-control" value={mediaForm.description}
                  onChange={e => setMediaForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Description du média..." />
              </div>
              <div className="form-group">
                <label className="form-label">Fichier</label>
                <input ref={mediaRef} type="file"
                  accept={mediaForm.type === 'image' ? 'image/*' : 'video/*'}
                  className="form-control"
                  onChange={e => setMediaFile(e.target.files[0])}
                  style={{ cursor: 'pointer' }} />
                {mediaFile && (
                  <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 4 }}>
                    ✅ {mediaFile.name} ({(mediaFile.size / 1024 / 1024).toFixed(1)} MB)
                  </div>
                )}
              </div>

              <button className="btn btn-primary w-full" disabled={uploadingMedia || !mediaFile}>
                {uploadingMedia ? '⏳ Upload...' : '📤 Uploader le média'}
              </button>
            </form>
          </div>
        </div>

        {/* Instructions */}
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>📖 Guide d'utilisation</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
            {[
              { step: '1', title: 'Préparer l\'Excel', desc: 'Le fichier doit avoir la même structure que MO_UPDATE.xlsx. Ligne 2 = en-têtes, Ligne 3+ = données.' },
              { step: '2', title: 'Importer', desc: 'Glissez le fichier et cliquez "Importer". Les données sont synchronisées avec PostgreSQL.' },
              { step: '3', title: 'Vérifier', desc: 'Consultez la page Modes Opératoires pour confirmer l\'import.' },
              { step: '4', title: 'Ajouter des médias', desc: 'Uploadez des images ou vidéos pour chaque poste/opération pour guider les opérateurs.' },
            ].map(item => (
              <div key={item.step} style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--leoni-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                  {item.step}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{item.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
