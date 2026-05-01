const bcrypt = require('bcryptjs');
const { pool } = require('../models/db');
const { logAction } = require('../middleware/auth');

exports.getUsers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, nom, prenom, email, role, poste, matricule, is_active, last_login, created_at
       FROM users ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.createUser = async (req, res) => {
  const { nom, prenom, email, password, role, poste, matricule } = req.body;
  if (!nom || !prenom || !email || !password || !role) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (nom, prenom, email, password_hash, role, poste, matricule)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, nom, prenom, email, role, poste, matricule`,
      [nom, prenom, email, hash, role, poste, matricule]
    );
    await logAction(req.user.id, 'CREATE_USER', 'users', result.rows[0].id, { email, role }, req.ip);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email ou matricule déjà utilisé' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const { nom, prenom, email, role, poste, matricule, is_active, password } = req.body;

  try {
    let query, params;
    if (password) {
      const hash = await bcrypt.hash(password, 12);
      query = `UPDATE users SET nom=$1, prenom=$2, email=$3, role=$4, poste=$5, matricule=$6, is_active=$7, password_hash=$8, updated_at=NOW() WHERE id=$9 RETURNING id, nom, prenom, email, role, poste, matricule, is_active`;
      params = [nom, prenom, email, role, poste, matricule, is_active, hash, id];
    } else {
      query = `UPDATE users SET nom=$1, prenom=$2, email=$3, role=$4, poste=$5, matricule=$6, is_active=$7, updated_at=NOW() WHERE id=$8 RETURNING id, nom, prenom, email, role, poste, matricule, is_active`;
      params = [nom, prenom, email, role, poste, matricule, is_active, id];
    }

    const result = await pool.query(query, params);
    if (!result.rows[0]) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    await logAction(req.user.id, 'UPDATE_USER', 'users', id, { email, role }, req.ip);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.deleteUser = async (req, res) => {
  const { id } = req.params;
  if (id === req.user.id) return res.status(400).json({ error: 'Impossible de supprimer votre propre compte' });

  try {
    await pool.query('UPDATE users SET is_active = false WHERE id = $1', [id]);
    await logAction(req.user.id, 'DEACTIVATE_USER', 'users', id, {}, req.ip);
    res.json({ message: 'Utilisateur désactivé' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getAuditLogs = async (req, res) => {
  const { page = 1, limit = 50, user_id, action } = req.query;
  const offset = (page - 1) * limit;

  try {
    let conditions = ['1=1'];
    const params = [];
    if (user_id) { params.push(user_id); conditions.push(`a.user_id = $${params.length}`); }
    if (action) { params.push(`%${action}%`); conditions.push(`a.action ILIKE $${params.length}`); }

    const where = conditions.join(' AND ');
    params.push(limit, offset);
    
    const result = await pool.query(
      `SELECT a.*, u.nom || ' ' || u.prenom as user_nom, u.email
       FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id
       WHERE ${where} ORDER BY a.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
