import { Database, open } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { DATABASE_CONFIG } from './config.js';
import { Lead } from './scrapers/base.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db: Database | null = null;

export async function getDatabase(): Promise<Database> {
  if (db) {
    return db;
  }

  const dbPath = DATABASE_CONFIG.filename.startsWith('/')
    ? DATABASE_CONFIG.filename
    : path.join(__dirname, '..', DATABASE_CONFIG.filename);

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await initializeSchema();
  return db;
}

async function initializeSchema(): Promise<void> {
  if (!db) return;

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
    CREATE INDEX IF NOT EXISTS idx_leads_owner ON leads(owner_name);
    CREATE INDEX IF NOT EXISTS idx_leads_address ON leads(address);
  `);
}

export async function insertLead(lead: Lead): Promise<void> {
  const database = await getDatabase();

  await database.run(
    `INSERT OR IGNORE INTO leads (
      id, county, state, lead_type, owner_name, address, city, zip,
      mailing_address, mailing_city, mailing_state, mailing_zip,
      case_number, filing_date, assessed_value, tax_year, lender,
      loan_amount, sale_date, sale_amount, description, source_url,
      status, notes, skip_traced, st_phone, st_email, st_mailing, scraped_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lead.id,
      lead.county,
      lead.state,
      lead.lead_type,
      lead.owner_name || null,
      lead.address || null,
      lead.city || null,
      lead.zip || null,
      lead.mailing_address || null,
      lead.mailing_city || null,
      lead.mailing_state || null,
      lead.mailing_zip || null,
      lead.case_number || null,
      lead.filing_date || null,
      lead.assessed_value || null,
      lead.tax_year || null,
      lead.lender || null,
      lead.loan_amount || null,
      lead.sale_date || null,
      lead.sale_amount || null,
      lead.description || null,
      lead.source_url || null,
      lead.status || 'new',
      lead.notes || null,
      lead.skip_traced ? 1 : 0,
      lead.st_phone || null,
      lead.st_email || null,
      lead.st_mailing || null,
      lead.scraped_at,
    ]
  );
}

export async function insertLeads(leads: Lead[]): Promise<{ inserted: number; skipped: number }> {
  const database = await getDatabase();

  let inserted = 0;
  let skipped = 0;

  await database.run('BEGIN TRANSACTION');

  try {
    for (const lead of leads) {
      const existing = await database.get('SELECT id FROM leads WHERE id = ?', [lead.id]);

      if (!existing) {
        await insertLead(lead);
        inserted++;
      } else {
        skipped++;
      }
    }

    await database.run('COMMIT');
  } catch (error) {
    await database.run('ROLLBACK');
    throw error;
  }

  return { inserted, skipped };
}

export async function getLeads(filters: {
  county?: string;
  lead_type?: string;
  status?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ leads: Lead[]; total: number }> {
  const database = await getDatabase();

  let query = 'SELECT * FROM leads WHERE 1=1';
  const params: any[] = [];

  if (filters.county) {
    query += ' AND county = ?';
    params.push(filters.county);
  }

  if (filters.lead_type) {
    query += ' AND lead_type = ?';
    params.push(filters.lead_type);
  }

  if (filters.status) {
    query += ' AND status = ?';
    params.push(filters.status);
  }

  if (filters.from_date) {
    query += ' AND created_at >= ?';
    params.push(filters.from_date);
  }

  if (filters.to_date) {
    query += ' AND created_at <= ?';
    params.push(filters.to_date);
  }

  if (filters.search) {
    query += ' AND (owner_name LIKE ? OR address LIKE ? OR case_number LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  // Filter out out-of-state owners
  query += ' AND (mailing_state = state OR mailing_state IS NULL)';

  const countQuery = query;
  const countResult = await database.get(`SELECT COUNT(*) as count FROM leads WHERE 1=1${countQuery.substring(25)}`);

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(filters.limit || 100, filters.offset || 0);

  const leads = await database.all(query, params);

  return {
    leads,
    total: countResult?.count || 0,
  };
}

export async function getLead(id: string): Promise<Lead | undefined> {
  const database = await getDatabase();
  return database.get('SELECT * FROM leads WHERE id = ?', [id]);
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<Lead | undefined> {
  const database = await getDatabase();

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (key !== 'id') {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) {
    return getLead(id);
  }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(id);

  await database.run(`UPDATE leads SET ${fields.join(', ')} WHERE id = ?`, values);

  return getLead(id);
}

export async function getStats(): Promise<{
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  closed: number;
  by_type: Array<{ lead_type: string; count: number }>;
  by_county: Array<{ county: string; count: number }>;
}> {
  const database = await getDatabase();

  const total = await database.get('SELECT COUNT(*) as count FROM leads');
  const newLeads = await database.get("SELECT COUNT(*) as count FROM leads WHERE status = 'new'");
  const contacted = await database.get("SELECT COUNT(*) as count FROM leads WHERE status = 'contacted'");
  const qualified = await database.get("SELECT COUNT(*) as count FROM leads WHERE status = 'qualified'");
  const closed = await database.get("SELECT COUNT(*) as count FROM leads WHERE status = 'closed'");

  const by_type = await database.all(
    'SELECT lead_type, COUNT(*) as count FROM leads GROUP BY lead_type ORDER BY count DESC'
  );

  const by_county = await database.all(
    'SELECT county, COUNT(*) as count FROM leads GROUP BY county ORDER BY count DESC'
  );

  return {
    total: total?.count || 0,
    new: newLeads?.count || 0,
    contacted: contacted?.count || 0,
    qualified: qualified?.count || 0,
    closed: closed?.count || 0,
    by_type,
    by_county,
  };
}

export async function getSetting(key: string): Promise<string | undefined> {
  const database = await getDatabase();
  const result = await database.get('SELECT value FROM settings WHERE key = ?', [key]);
  return result?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}

export async function recordScrapeRun(
  id: string,
  startedAt: string,
  completedAt: string | null,
  leadsFound: number,
  errors: string
): Promise<void> {
  const database = await getDatabase();

  if (completedAt) {
    await database.run(
      'UPDATE scrape_runs SET completed_at = ?, leads_found = ?, errors = ? WHERE id = ?',
      [completedAt, leadsFound, errors, id]
    );
  } else {
    await database.run(
      'INSERT INTO scrape_runs (id, started_at, leads_found, errors) VALUES (?, ?, ?, ?)',
      [id, startedAt, leadsFound, errors]
    );
  }
}

export async function getLastScrapeRun(): Promise<any> {
  const database = await getDatabase();
  return database.get('SELECT * FROM scrape_runs ORDER BY started_at DESC LIMIT 1');
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.close();
    db = null;
  }
}
