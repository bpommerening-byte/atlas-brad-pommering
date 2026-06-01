import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../data/atlas.db');

async function initDb() {
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  console.log('Initializing database...');

  // Create leads table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      county TEXT NOT NULL,
      state TEXT NOT NULL,
      lead_type TEXT NOT NULL,
      owner_name TEXT,
      address TEXT,
      city TEXT,
      zip TEXT,
      mailing_address TEXT,
      mailing_city TEXT,
      mailing_state TEXT,
      mailing_zip TEXT,
      case_number TEXT,
      filing_date TEXT,
      assessed_value TEXT,
      tax_year TEXT,
      lender TEXT,
      loan_amount TEXT,
      sale_date TEXT,
      sale_amount TEXT,
      description TEXT,
      source_url TEXT,
      status TEXT DEFAULT 'new',
      notes TEXT,
      skip_traced BOOLEAN DEFAULT 0,
      st_phone TEXT,
      st_email TEXT,
      st_mailing TEXT,
      scraped_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS scrape_runs (
      id TEXT PRIMARY KEY,
      started_at TEXT,
      completed_at TEXT,
      leads_found INTEGER,
      errors TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_leads_county ON leads(county);
    CREATE INDEX IF NOT EXISTS idx_leads_lead_type ON leads(lead_type);
    CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
  `);

  console.log('✅ Database initialized successfully at:', dbPath);

  await db.close();
}

initDb().catch(err => {
  console.error('❌ Database initialization failed:', err);
  process.exit(1);
});
