const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL error:', err);
});

// init DB (schema)
const initDB = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nom VARCHAR(100) NOT NULL,
        prenom VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'technicien', 'operateur')),
        poste VARCHAR(100),
        matricule VARCHAR(50) UNIQUE,
        is_active BOOLEAN DEFAULT true,
        login_attempts INTEGER DEFAULT 0,
        locked_until TIMESTAMP,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS mode_operatoire (
        id SERIAL PRIMARY KEY,
        poste VARCHAR(100),
        operation TEXT,
        boitier VARCHAR(200),
        description TEXT,
        reperes_fils VARCHAR(100),
        col VARCHAR(100),
        gauge VARCHAR(20),
        type VARCHAR(50),
        longueur INTEGER,
        conn_from VARCHAR(100),
        pin_from INTEGER,
        toufix_from INTEGER,
        conn_to VARCHAR(100),
        pin_to INTEGER,
        toufix_to INTEGER,
        references_json JSONB DEFAULT '{}',
        version INTEGER DEFAULT 1,
        status VARCHAR(20) DEFAULT 'publie',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS cable_references (
        id SERIAL PRIMARY KEY,
        reference_number VARCHAR(50) UNIQUE NOT NULL,
        description VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS media (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        poste VARCHAR(100),
        operation TEXT,
        type VARCHAR(10),
        filename VARCHAR(255),
        file_path VARCHAR(500),
        uploaded_by UUID,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS reclamations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        operateur_id UUID,
        technicien_id UUID,
        poste VARCHAR(100),
        description TEXT,
        statut VARCHAR(20) DEFAULT 'ouverte',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        user_id UUID,
        action VARCHAR(100),
        table_name VARCHAR(50),
        record_id VARCHAR(100),
        details JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS otp_codes (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255),
        code VARCHAR(6),
        expires_at TIMESTAMP,
        used BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await client.query('COMMIT');
    console.log('✅ Database schema initialized');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ DB init error:', err);
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { pool, initDB };