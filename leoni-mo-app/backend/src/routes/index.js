const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { auth, requireRole } = require('../middleware/auth');

const authCtrl = require('../controllers/authController');
const moCtrl = require('../controllers/modeOperatoireController');
const reclCtrl = require('../controllers/reclamationController');
const userCtrl = require('../controllers/userController');

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowed = /\.(xlsx|xls|jpg|jpeg|png|gif|mp4|avi|mov|mkv|webm)$/i;
    allowed.test(path.extname(file.originalname)) ? cb(null, true) : cb(new Error('Type de fichier non autorisé'));
  }
});

// ===== Auth routes =====
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', auth, authCtrl.me);
router.post('/auth/forgot-password', authCtrl.requestPasswordReset);
router.post('/auth/reset-password', authCtrl.verifyOTPAndReset);

// ===== Mode Opératoire routes =====
router.get('/mo/postes', auth, moCtrl.getPostes);
router.get('/mo/scan', auth, moCtrl.getByReference);              // Operator: scan reference
router.get('/mo', auth, requireRole('admin', 'technicien'), moCtrl.getAll);
router.put('/mo/:id', auth, requireRole('admin'), moCtrl.updateRecord);
router.post('/mo/import', auth, requireRole('admin'), upload.single('excel'), moCtrl.importExcel);
router.get('/mo/media', auth, moCtrl.getMedia);

// ===== Media upload =====
router.post('/media/upload', auth, requireRole('admin', 'technicien'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Fichier requis' });
  const { pool } = require('../models/db');
  const { poste, operation, description, type } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO media (poste, operation, type, filename, original_name, file_path, description, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [poste, operation, type || (req.file.mimetype.startsWith('video') ? 'video' : 'image'),
       req.file.filename, req.file.originalname,
       `/uploads/${req.file.filename}`, description, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ===== Reclamations routes =====
router.post('/reclamations', auth, requireRole('operateur', 'technicien', 'admin'), reclCtrl.createReclamation);
router.get('/reclamations', auth, reclCtrl.getReclamations);
router.put('/reclamations/:id', auth, requireRole('technicien', 'admin'), reclCtrl.respondToReclamation);
router.get('/reclamations/stats', auth, requireRole('admin', 'technicien'), reclCtrl.getStats);

// ===== User management routes (Admin only) =====
router.get('/users', auth, requireRole('admin'), userCtrl.getUsers);
router.post('/users', auth, requireRole('admin'), userCtrl.createUser);
router.put('/users/:id', auth, requireRole('admin'), userCtrl.updateUser);
router.delete('/users/:id', auth, requireRole('admin'), userCtrl.deleteUser);
router.get('/audit-logs', auth, requireRole('admin'), userCtrl.getAuditLogs);

module.exports = router;
