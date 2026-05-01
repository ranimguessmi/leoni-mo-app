const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../models/db');
const { logAction } = require('../middleware/auth');

const MAX_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 3;
const LOCK_DURATION_MINUTES = 15;

// Generate random 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Identifiants incorrects', showForgotPassword: false });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Compte désactivé. Contactez l\'administrateur.' });
    }

    // Check if account is locked
    if (user.locked_until && new Date() < new Date(user.locked_until)) {
      const remaining = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      return res.status(429).json({
        error: `Compte verrouillé. Réessayez dans ${remaining} minute(s).`,
        showForgotPassword: true
      });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      const newAttempts = (user.login_attempts || 0) + 1;
      const showForgotPassword = newAttempts >= MAX_ATTEMPTS;
      
      let updateQuery = 'UPDATE users SET login_attempts = $1';
      let params = [newAttempts, user.id];
      
      if (newAttempts >= MAX_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOCK_DURATION_MINUTES * 60000);
        updateQuery += ', locked_until = $2 WHERE id = $3';
        params = [newAttempts, lockedUntil, user.id];
      } else {
        updateQuery += ' WHERE id = $2';
      }

      await pool.query(updateQuery, params);
      
      await logAction(null, 'LOGIN_FAILED', 'users', user.id, { email, attempts: newAttempts }, req.ip);

      return res.status(401).json({
        error: 'Identifiants incorrects',
        showForgotPassword,
        attemptsRemaining: Math.max(0, MAX_ATTEMPTS - newAttempts)
      });
    }

    // Reset attempts on success
    await pool.query(
      'UPDATE users SET login_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1',
      [user.id]
    );

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await logAction(user.id, 'LOGIN_SUCCESS', 'users', user.id, {}, req.ip);

    res.json({
      token,
      user: {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        poste: user.poste,
        matricule: user.matricule
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};

exports.requestPasswordReset = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email requis' });

  try {
    const result = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (!result.rows[0]) {
      // Don't reveal if email exists
      return res.json({ message: 'Si cet email existe, un OTP sera envoyé.' });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60000); // 10 minutes

    await pool.query(
      'INSERT INTO otp_codes (email, code, expires_at) VALUES ($1, $2, $3)',
      [email, otp, expiresAt]
    );

    // In production: send email with nodemailer
    // For development, return OTP in response
    if (process.env.NODE_ENV === 'development') {
      return res.json({ message: 'OTP généré', otp, expiresAt });
    }

    // TODO: sendEmail(email, otp)
    res.json({ message: 'OTP envoyé par email' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.verifyOTPAndReset = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Email, OTP et nouveau mot de passe requis' });
  }

  try {
    const result = await pool.query(
      `SELECT * FROM otp_codes 
       WHERE email = $1 AND code = $2 AND used = false AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [email, otp]
    );

    if (!result.rows[0]) {
      return res.status(400).json({ error: 'OTP invalide ou expiré' });
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password_hash = $1, login_attempts = 0, locked_until = NULL WHERE email = $2', [hash, email]);
    await pool.query('UPDATE otp_codes SET used = true WHERE id = $1', [result.rows[0].id]);

    res.json({ message: 'Mot de passe réinitialisé avec succès' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
