import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(null);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState(1); // 1=email, 2=otp+newpw
  const [forgotEmail, setForgotEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    console.log("LOGIN CLICKED");
    console.log("FORM:", form); 
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      console.log("USER:", user);
      toast.success(`Bienvenue, ${user.prenom} !`);
      // Redirect based on role
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'technicien') navigate('/technicien');
      else navigate('/operateur');
    } catch (err) {
      const data = err.response?.data;
      
      if (data?.showForgotPassword) setShowForgot(true);
      if (data?.attemptsRemaining !== undefined) setAttemptsLeft(data.attemptsRemaining);
      toast.error(data?.error || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotStep1 = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const res = await authAPI.forgotPassword(forgotEmail);
      toast.success('OTP envoyé !');
      if (res.data.otp) toast(`🔑 OTP (dev): ${res.data.otp}`, { duration: 30000 });
      setForgotStep(2);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotStep2 = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) return toast.error('Mot de passe trop court (min 8 caractères)');
    setForgotLoading(true);
    try {
      await authAPI.resetPassword(forgotEmail, otp, newPassword);
      toast.success('Mot de passe réinitialisé !');
      setShowForgot(false);
      setForgotStep(1);
      setForm({ email: forgotEmail, password: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'OTP invalide');
    } finally {
      setForgotLoading(false);
    }
  };

  if (showForgot) {
    return (
      <div className="login-page">
        <div className="login-card fade-in">
          <div className="login-logo">
            <h1>🔑 LEONI</h1>
            <p>Réinitialisation du mot de passe</p>
          </div>

          {forgotStep === 1 ? (
            <form onSubmit={handleForgotStep1}>
              <div className="form-group">
                <label className="form-label">Adresse email</label>
                <input
                  className="form-control"
                  type="email"
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  placeholder="votre@email.com"
                  required
                  autoFocus
                />
              </div>
              <button className="btn btn-primary w-full" disabled={forgotLoading}>
                {forgotLoading ? '⏳ Envoi...' : '📨 Envoyer OTP'}
              </button>
              <button type="button" className="btn btn-secondary w-full" style={{ marginTop: 8 }} onClick={() => setShowForgot(false)}>
                ← Retour à la connexion
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotStep2}>
              <div className="form-group">
                <label className="form-label">Code OTP</label>
                <input
                  className="form-control"
                  type="text"
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nouveau mot de passe</label>
                <input
                  className="form-control"
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 caractères"
                  required
                />
              </div>
              <button className="btn btn-primary w-full" disabled={forgotLoading}>
                {forgotLoading ? '⏳...' : '✅ Réinitialiser'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card fade-in">
        <div className="login-logo">
          <div style={{ fontSize: 48, marginBottom: 8 }}>🏭</div>
          <h1>LEONI</h1>
          <p>Modes Opératoires — Câblages</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">Email / Matricule</label>
            <input
              className="form-control"
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="email@leoni.com"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe</label>
            <input
              className="form-control"
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              required
            />
          </div>

          {attemptsLeft !== null && attemptsLeft > 0 && (
            <div style={{ background: 'rgba(248,81,73,0.1)', border: '1px solid rgba(248,81,73,0.3)', borderRadius: 6, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: 'var(--danger)' }}>
              ⚠️ {attemptsLeft} tentative(s) restante(s) avant verrouillage
            </div>
          )}

 <button 
  type="submit"
  className="btn btn-primary w-full"
  style={{ marginTop: 8, padding: '12px' }}
  disabled={loading}
>
  {loading ? '⏳ Connexion...' : '🔐 Se connecter'}
</button>
          <button
            type="button"
            className="btn btn-secondary w-full"
            style={{ marginTop: 8, fontSize: 12 }}
            onClick={() => setShowForgot(true)}
          >
            Mot de passe oublié ?
          </button>
        </form>

        <div style={{ marginTop: 24, padding: '12px', background: 'rgba(255,255,255,0.04)', borderRadius: 6, fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
          🔒 Accès sécurisé — Système interne LEONI
        </div>
      </div>
    </div>
  );
}
