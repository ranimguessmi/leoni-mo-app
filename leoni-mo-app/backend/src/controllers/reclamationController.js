const { pool } = require('../models/db');
const { logAction } = require('../middleware/auth');

// AI suggestion based on keywords in description
const generateAISuggestion = (description) => {
  const desc = description.toLowerCase();
  
  const rules = [
    { keywords: ['fil cassé', 'fil coupé', 'rupture', 'brisé'], suggestion: 'Vérifier la continuité du fil avec un multimètre. Remplacer le fil si rupture confirmée. Contrôler le toufix et la longueur selon le mode opératoire.' },
    { keywords: ['mauvais encliquetage', 'ne s\'enclenche pas', 'encliqueté', 'connection'], suggestion: 'Vérifier la propreté du connecteur. S\'assurer que le terminal est correctement positionné selon le Pin indiqué dans le MO. Utiliser l\'outil de déverrouillage si nécessaire.' },
    { keywords: ['couleur', 'mauvaise couleur', 'repère', 'référence incorrecte'], suggestion: 'Vérifier le repère fils dans le mode opératoire. Comparer la couleur (COL) avec la spécification. Contrôler le numéro de référence scanné.' },
    { keywords: ['longueur', 'trop court', 'trop long', 'coupe'], suggestion: 'Vérifier la longueur spécifiée dans la colonne Longueur du MO. Comparer avec la pièce actuelle. Contacter le superviseur si la longueur est non-conforme.' },
    { keywords: ['boitier', 'connector', 'connecteur', 'housing'], suggestion: 'Vérifier la référence du boîtier (Boitier/Conn.From/Conn.To). S\'assurer que le bon boîtier est utilisé selon la référence câble.' },
    { keywords: ['toufix', 'fixation', 'lâche', 'loose'], suggestion: 'Vérifier la valeur Toufix dans le MO. S\'assurer que la fixation répond aux spécifications de couple de serrage.' },
  ];

  for (const rule of rules) {
    if (rule.keywords.some(kw => desc.includes(kw))) {
      return rule.suggestion;
    }
  }

  return 'Analyser le mode opératoire correspondant au poste et à la référence. Vérifier tous les paramètres (COL, Gauge, Longueur, Toufix). Si le problème persiste, escalader au technicien responsable.';
};

// Operator creates reclamation
exports.createReclamation = async (req, res) => {
  const { poste, reference_cable, reperes_fils, description, priorite } = req.body;
  
  if (!poste || !description) {
    return res.status(400).json({ error: 'Poste et description requis' });
  }

  try {
    const aiSuggestion = generateAISuggestion(description);
    
    const result = await pool.query(
      `INSERT INTO reclamations 
       (operateur_id, poste, reference_cable, reperes_fils, description, priorite, ai_suggestion)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.user.id, poste, reference_cable, reperes_fils, description, priorite || 'normale', aiSuggestion]
    );

    await logAction(req.user.id, 'CREATE_RECLAMATION', 'reclamations', result.rows[0].id, { poste, reference_cable }, req.ip);

    // Emit via socket.io
    req.app.get('io')?.to('techniciens').emit('new_reclamation', {
      reclamation: result.rows[0],
      operateur: req.user
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Technician gets all reclamations
exports.getReclamations = async (req, res) => {
  const { statut, priorite, poste, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let conditions = ['1=1'];
    const params = [];

    if (req.user.role === 'operateur') {
      params.push(req.user.id);
      conditions.push(`r.operateur_id = $${params.length}`);
    }
    if (statut) { params.push(statut); conditions.push(`r.statut = $${params.length}`); }
    if (priorite) { params.push(priorite); conditions.push(`r.priorite = $${params.length}`); }
    if (poste) { params.push(poste); conditions.push(`r.poste = $${params.length}`); }

    const where = conditions.join(' AND ');
    const countResult = await pool.query(`SELECT COUNT(*) FROM reclamations r WHERE ${where}`, params);
    
    params.push(limit, offset);
    const result = await pool.query(
      `SELECT r.*, 
              u1.nom || ' ' || u1.prenom AS operateur_nom,
              u2.nom || ' ' || u2.prenom AS technicien_nom
       FROM reclamations r
       LEFT JOIN users u1 ON r.operateur_id = u1.id
       LEFT JOIN users u2 ON r.technicien_id = u2.id
       WHERE ${where}
       ORDER BY 
         CASE r.priorite WHEN 'critique' THEN 1 WHEN 'haute' THEN 2 WHEN 'normale' THEN 3 ELSE 4 END,
         r.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      data: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Technician responds to reclamation
exports.respondToReclamation = async (req, res) => {
  const { id } = req.params;
  const { solution, statut } = req.body;

  if (!solution) return res.status(400).json({ error: 'Solution requise' });

  try {
    const result = await pool.query(
      `UPDATE reclamations SET
        technicien_id = $1, solution = $2, statut = $3,
        updated_at = NOW(),
        resolved_at = CASE WHEN $3 = 'resolue' THEN NOW() ELSE resolved_at END
       WHERE id = $4 RETURNING *`,
      [req.user.id, solution, statut || 'resolue', id]
    );

    if (!result.rows[0]) return res.status(404).json({ error: 'Réclamation non trouvée' });

    await logAction(req.user.id, 'RESPOND_RECLAMATION', 'reclamations', id, { solution, statut }, req.ip);

    // Notify operator
    req.app.get('io')?.to(`user_${result.rows[0].operateur_id}`).emit('reclamation_resolved', {
      reclamation: result.rows[0]
    });

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Dashboard stats
exports.getStats = async (req, res) => {
  try {
    const [open, resolved, byPoste, byPriorite, recent] = await Promise.all([
      pool.query(`SELECT COUNT(*) FROM reclamations WHERE statut = 'ouverte'`),
      pool.query(`SELECT COUNT(*) FROM reclamations WHERE statut = 'resolue'`),
      pool.query(`SELECT poste, COUNT(*) as count FROM reclamations GROUP BY poste ORDER BY count DESC LIMIT 10`),
      pool.query(`SELECT priorite, COUNT(*) as count FROM reclamations GROUP BY priorite`),
      pool.query(`SELECT r.*, u1.nom || ' ' || u1.prenom as operateur_nom 
                  FROM reclamations r LEFT JOIN users u1 ON r.operateur_id = u1.id
                  ORDER BY r.created_at DESC LIMIT 5`)
    ]);

    res.json({
      open: parseInt(open.rows[0].count),
      resolved: parseInt(resolved.rows[0].count),
      byPoste: byPoste.rows,
      byPriorite: byPriorite.rows,
      recent: recent.rows
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
