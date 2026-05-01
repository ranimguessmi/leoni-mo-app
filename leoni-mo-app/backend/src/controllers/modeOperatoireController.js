const { pool } = require('../models/db');
const XLSX = require('xlsx');

// ==========================
// Helpers
// ==========================
const cleanNumber = (val) => {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(String(val).trim());
  if (isNaN(num)) return null;
  return Math.round(num);
};

// ==========================
// Get Postes
// ==========================
exports.getPostes = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT poste 
      FROM mode_operatoire 
      WHERE poste IS NOT NULL AND status = 'publie'
      ORDER BY poste
    `);
    res.json(result.rows.map(r => r.poste));
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ==========================
// ✅ GET BY REFERENCE (FIX FINAL)
// ==========================
exports.getByReference = async (req, res) => {
  const { reference, poste } = req.query;

  if (!reference) {
    return res.status(400).json({ error: 'Référence requise' });
  }

  try {
    let query = `
      SELECT *
      FROM mode_operatoire
      WHERE status = 'publie'
      AND EXISTS (
        SELECT 1
        FROM jsonb_each_text(references_json) AS ref(key, value)
        WHERE value = $1
      )
    `;

    const params = [String(reference).trim()];

    if (poste) {
      query += ` AND poste = $2`;
      params.push(poste);
    }

    const result = await pool.query(query, params);

    console.log("SCAN REF:", reference);
    console.log("FOUND:", result.rows.length);

    res.json({
      reference,
      poste: poste || null,
      records: result.rows,
      total: result.rows.length
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM mode_operatoire
      WHERE status = 'publie'
      ORDER BY id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
exports.updateRecord = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query(`
      UPDATE mode_operatoire
      SET 
        poste = $1,
        operation = $2,
        description = $3
      WHERE id = $4
    `, [
      req.body.poste,
      req.body.operation,
      req.body.description,
      id
    ]);
    res.json({ message: '✅ Updated' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
exports.getMedia = (req, res) => {
  res.json([]);
};
// ==========================
// ✅ IMPORT EXCEL (FINAL CLEAN)
// ==========================
exports.importExcel = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Fichier Excel requis' });
  }

  try {
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    const data = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: null
    });

    const headerIndex = data.findIndex(row =>
      row && row.some(cell =>
        String(cell).toLowerCase().includes('poste')
      )
    );

    if (headerIndex === -1) {
      return res.status(400).json({ error: 'Header non trouvé' });
    }

    const headers = data[headerIndex];
    const rows = data.slice(headerIndex + 1);
    console.log("ROWS LENGTH:", rows.length);
    console.log("FIRST ROW:", rows[0]);
    let currentPoste = null;
    let currentOperation = null;

    // ✅ NEW
    let inserted = 0;
    let ignored = 0;

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const refIndexes = headers
        .map((h, i) => ({ h, i }))
        .filter(obj =>
          obj.h &&
          (
            String(obj.h).toLowerCase().includes('mhev') ||
            String(obj.h).toLowerCase().includes('ref')
          )
        );

      for (const row of rows) {
        try {
          console.log("ROW:", row);
          if (!row || row.length === 0) {
            ignored++;
            continue;
          }

          if (row[0]) currentPoste = String(row[0]).trim();
          if (row[1]) currentOperation = String(row[1]).trim();
          console.log("POSTE:", currentPoste);
          console.log("OPERATION:", currentOperation);
          if (!currentPoste && row[0]) {
            currentPoste = String(row[0]).trim();
          }
          if (!currentPoste) {
            ignored++;
            continue;
          }
          const refsJson = {};

          refIndexes.forEach(({ h, i }) => {
            const val = row[i];

            if (
              val &&
              String(val).trim().length >= 6 &&
              !isNaN(Number(val))
            ) {
              refsJson[String(h).trim()] = String(val).trim();
            }
          });
         console.log("TRY INSERT:", currentPoste, currentOperation);
          await client.query(`
            INSERT INTO mode_operatoire (
              poste, operation, boitier, description, reperes_fils,
              col, gauge, type, longueur,
              conn_from, pin_from, toufix_from,
              conn_to, pin_to, toufix_to,
              references_json, status
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'publie')
          `, [
            currentPoste,
            currentOperation,
            row[2] || null,
            row[3] || null,
            row[4] || null,
            row[5] || null,
            row[6] || null,
            row[7] || null,
            cleanNumber(row[8]),
            row[9] || null,
            cleanNumber(row[10]),
            cleanNumber(row[11]),
            row[12] || null,
            cleanNumber(row[13]),
            cleanNumber(row[14]),
            JSON.stringify(refsJson)
          ]);
          console.log("INSERT DONE");
          inserted++; // ✅ IMPORTANT

        } catch (err) {
           console.error("ROW ERROR:", err);
           ignored++;
        }
      }

      await client.query('COMMIT');
      res.json({
        message: '✅ Import réussi',
       inserted,
       ignored,
       total: rows.length
      });

    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};