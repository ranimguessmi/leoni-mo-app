require('dotenv').config();
const bcrypt = require('bcryptjs');
const XLSX = require('xlsx');
const { pool, initDB } = require('../models/db');
const path = require('path');

const EXCEL_PATH = process.argv[2] || path.join(__dirname, '../../../MO_UPDATE.xlsx');

const seed = async () => {
  console.log('🌱 Seeding database...');
  
  await initDB();

  // Create default admin
  const adminHash = await bcrypt.hash('Admin@Leoni2025', 12);
  await pool.query(`
    INSERT INTO users (nom, prenom, email, password_hash, role, matricule)
    VALUES ('Admin', 'LEONI', 'admin@leoni.com', $1, 'admin', 'ADMIN001')
    ON CONFLICT (email) DO NOTHING
  `, [adminHash]);

  // Create default technician
  const techHash = await bcrypt.hash('Tech@Leoni2025', 12);
  await pool.query(`
    INSERT INTO users (nom, prenom, email, password_hash, role, poste, matricule)
    VALUES ('Technicien', 'Principal', 'tech@leoni.com', $1, 'technicien', 'SE7000/7005', 'TECH001')
    ON CONFLICT (email) DO NOTHING
  `, [techHash]);

  // Create default operator
  const opHash = await bcrypt.hash('Oper@Leoni2025', 12);
  await pool.query(`
    INSERT INTO users (nom, prenom, email, password_hash, role, poste, matricule)
    VALUES ('Opérateur', 'Test', 'operateur@leoni.com', $1, 'operateur', 'SE7000/7005', 'OPER001')
    ON CONFLICT (email) DO NOTHING
  `, [opHash]);

  console.log('✅ Default users created');
  console.log('  Admin: admin@leoni.com / Admin@Leoni2025');
  console.log('  Tech:  tech@leoni.com  / Tech@Leoni2025');
  console.log('  Oper:  operateur@leoni.com / Oper@Leoni2025');

  // Import Excel
  try {
    console.log(`📊 Importing Excel from: ${EXCEL_PATH}`);
    const workbook = XLSX.readFile(EXCEL_PATH);
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    const headers = data[1];
    const dataRows = data.slice(2);

    // Extract reference columns
    const refColumns = headers.slice(15).filter(h => h !== null);
    let refInserted = 0;
    for (const ref of refColumns) {
      try {
        await pool.query(
          `INSERT INTO cable_references (reference_number) VALUES ($1) ON CONFLICT DO NOTHING`,
          [String(ref)]
        );
        refInserted++;
      } catch (e) {}
    }
    console.log(`✅ ${refInserted} cable references imported`);

    let currentPoste = null;
    let currentOperation = null;
    let imported = 0;

    for (const row of dataRows) {
      if (row[0]) currentPoste = String(row[0]);
      if (row[1]) currentOperation = String(row[1]);

      if (!row[4] && !row[2]) continue;

      const refsJson = {};
      for (let i = 15; i < headers.length; i++) {
        if (headers[i] !== null && row[i] !== null && row[i] !== undefined) {
          refsJson[String(headers[i])] = row[i];
        }
      }

      try {
        await pool.query(
          `INSERT INTO mode_operatoire 
           (poste, operation, boitier, description, reperes_fils, col, gauge, type, longueur,
            conn_from, pin_from, toufix_from, conn_to, pin_to, toufix_to, references_json, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'publie')`,
          [
            currentPoste, currentOperation,
            row[2] ? String(row[2]) : null,
            row[3] ? String(row[3]) : null,
            row[4] ? String(row[4]) : null,
            row[5] ? String(row[5]) : null,
            row[6] ? String(row[6]) : null,
            row[7] ? String(row[7]) : null,
            row[8] || null,
            row[9] ? String(row[9]) : null,
            row[10] || null, row[11] || null,
            row[12] ? String(row[12]) : null,
            row[13] || null, row[14] || null,
            JSON.stringify(refsJson)
          ]
        );
        imported++;
      } catch (e) {
        // skip duplicates
      }
    }

    console.log(`✅ ${imported} mode opératoire records imported`);
  } catch (err) {
    console.log(`⚠️  Excel import skipped: ${err.message}`);
    console.log('   Run: node seed.js /path/to/MO_UPDATE.xlsx');
  }

  await pool.end();
  console.log('🎉 Seeding complete!');
};

seed().catch(console.error);
