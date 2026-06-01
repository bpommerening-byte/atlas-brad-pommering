import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { open, Database } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';
import { scrapeAll } from './scrapers/wisconsin.js';
import { enrichLeads, calculateEnrichmentRate } from './enrichment.js';
import { Lead } from './scrapers/base.js';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app: Express = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../dist/client')));

// Database initialization
let db: Database;

async function initDatabase(): Promise<Database> {
  const dbPath = process.env.DATABASE_URL || path.join(__dirname, '../data/atlas.db');

  const database = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  // Initialize schema
  await database.exec(`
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

  return database;
}

// Email configuration
function getEmailTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// Parse client counties
function getClientCounties(): string[] {
  try {
    const counties = JSON.parse(process.env.CLIENT_COUNTIES || '[]');
    return counties.map((c: any) => c.name);
  } catch {
    return ['Dane', 'Rock', 'Door'];
  }
}

// ============ API ENDPOINTS ============

/**
 * GET /api/leads - List leads with filters
 */
app.get('/api/leads', async (req: Request, res: Response) => {
  try {
    const { county, lead_type, status, from_date, to_date, search, limit = 100, offset = 0 } = req.query;

    let query = 'SELECT * FROM leads WHERE 1=1';
    const params: any[] = [];

    if (county) {
      query += ' AND county = ?';
      params.push(county);
    }

    if (lead_type) {
      query += ' AND lead_type = ?';
      params.push(lead_type);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (from_date) {
      query += ' AND created_at >= ?';
      params.push(from_date);
    }

    if (to_date) {
      query += ' AND created_at <= ?';
      params.push(to_date);
    }

    if (search) {
      query += ' AND (owner_name LIKE ? OR address LIKE ? OR case_number LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Filter out out-of-state owners
    query += ' AND (mailing_state = state OR mailing_state IS NULL)';

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const leads = await db.all(query, params);
    const countResult = await db.get('SELECT COUNT(*) as count FROM leads WHERE 1=1' + query.split('ORDER')[0].substring(25));

    res.json({
      leads,
      total: countResult?.count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

/**
 * GET /api/leads/:id - Get single lead
 */
app.get('/api/leads/:id', async (req: Request, res: Response) => {
  try {
    const lead = await db.get('SELECT * FROM leads WHERE id = ?', [req.params.id]);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    console.error('Error fetching lead:', error);
    res.status(500).json({ error: 'Failed to fetch lead' });
  }
});

/**
 * PATCH /api/leads/:id - Update lead status/notes
 */
app.patch('/api/leads/:id', async (req: Request, res: Response) => {
  try {
    const { status, notes } = req.body;
    const id = req.params.id;

    let query = 'UPDATE leads SET updated_at = CURRENT_TIMESTAMP';
    const params: any[] = [];

    if (status !== undefined) {
      query += ', status = ?';
      params.push(status);
    }

    if (notes !== undefined) {
      query += ', notes = ?';
      params.push(notes);
    }

    query += ' WHERE id = ?';
    params.push(id);

    await db.run(query, params);

    const updated = await db.get('SELECT * FROM leads WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    console.error('Error updating lead:', error);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

/**
 * POST /api/import - Bulk import leads
 */
app.post('/api/import', async (req: Request, res: Response) => {
  try {
    const { leads } = req.body;

    if (!Array.isArray(leads)) {
      return res.status(400).json({ error: 'Leads must be an array' });
    }

    let imported = 0;
    let skipped = 0;

    for (const lead of leads) {
      try {
        // Check if lead already exists
        const existing = await db.get('SELECT id FROM leads WHERE id = ?', [lead.id]);

        if (!existing) {
          await db.run(
            `INSERT INTO leads (id, county, state, lead_type, owner_name, address, city, zip, 
             mailing_address, mailing_city, mailing_state, mailing_zip, case_number, filing_date,
             assessed_value, tax_year, lender, loan_amount, sale_date, sale_amount, description,
             source_url, status, notes, skip_traced, st_phone, st_email, st_mailing, scraped_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
              lead.scraped_at || new Date().toISOString(),
            ]
          );
          imported++;
        } else {
          skipped++;
        }
      } catch (err) {
        console.error('Error importing lead:', err);
        skipped++;
      }
    }

    res.json({ imported, skipped, total: leads.length });
  } catch (error) {
    console.error('Error importing leads:', error);
    res.status(500).json({ error: 'Failed to import leads' });
  }
});

/**
 * GET /api/leads/export - Download CSV
 */
app.get('/api/leads/export', async (req: Request, res: Response) => {
  try {
    const { county, lead_type, status, from_date, to_date } = req.query;

    let query = 'SELECT * FROM leads WHERE 1=1';
    const params: any[] = [];

    if (county) {
      query += ' AND county = ?';
      params.push(county);
    }

    if (lead_type) {
      query += ' AND lead_type = ?';
      params.push(lead_type);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (from_date) {
      query += ' AND created_at >= ?';
      params.push(from_date);
    }

    if (to_date) {
      query += ' AND created_at <= ?';
      params.push(to_date);
    }

    query += ' AND (mailing_state = state OR mailing_state IS NULL)';
    query += ' ORDER BY created_at DESC';

    const leads = await db.all(query, params);

    // Generate CSV
    const headers = [
      'Lead Type',
      'County',
      'State',
      'Owner Name',
      'Property Address',
      'City',
      'Zip',
      'Mailing Address',
      'Mailing City',
      'Mailing State',
      'Mailing Zip',
      'Case Number',
      'Filing Date',
      'Assessed Value',
      'Tax Year',
      'Lender',
      'Loan Amount',
      'Sale Date',
      'Sale Amount',
      'Description',
      'Source URL',
      'Status',
      'Skip Traced',
      'Phone',
      'Email',
      'Mailing',
    ];

    let csv = headers.join(',') + '\n';

    for (const lead of leads) {
      const row = [
        lead.lead_type,
        lead.county,
        lead.state,
        lead.owner_name || '',
        lead.address || '',
        lead.city || '',
        lead.zip || '',
        lead.mailing_address || '',
        lead.mailing_city || '',
        lead.mailing_state || '',
        lead.mailing_zip || '',
        lead.case_number || '',
        lead.filing_date || '',
        lead.assessed_value || '',
        lead.tax_year || '',
        lead.lender || '',
        lead.loan_amount || '',
        lead.sale_date || '',
        lead.sale_amount || '',
        lead.description || '',
        lead.source_url || '',
        lead.status || '',
        lead.skip_traced ? 'Yes' : 'No',
        lead.st_phone || '',
        lead.st_email || '',
        lead.st_mailing || '',
      ];

      csv += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="atlas-leads-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error exporting leads:', error);
    res.status(500).json({ error: 'Failed to export leads' });
  }
});

/**
 * GET /api/stats - Dashboard statistics
 */
app.get('/api/stats', async (req: Request, res: Response) => {
  try {
    const totalLeads = await db.get('SELECT COUNT(*) as count FROM leads');
    const newLeads = await db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'new'");
    const contactedLeads = await db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'contacted'");
    const qualifiedLeads = await db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'qualified'");
    const closedLeads = await db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'closed'");

    const leadsByType = await db.all('SELECT lead_type, COUNT(*) as count FROM leads GROUP BY lead_type ORDER BY count DESC');
    const leadsByCounty = await db.all('SELECT county, COUNT(*) as count FROM leads GROUP BY county ORDER BY count DESC');

    const lastScrape = await db.get('SELECT * FROM scrape_runs ORDER BY started_at DESC LIMIT 1');

    res.json({
      total: totalLeads?.count || 0,
      new: newLeads?.count || 0,
      contacted: contactedLeads?.count || 0,
      qualified: qualifiedLeads?.count || 0,
      closed: closedLeads?.count || 0,
      by_type: leadsByType,
      by_county: leadsByCounty,
      last_scrape: lastScrape,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/config - Client configuration
 */
app.get('/api/config', async (req: Request, res: Response) => {
  try {
    res.json({
      name: process.env.CLIENT_NAME || 'Atlas',
      email: process.env.CLIENT_EMAIL,
      counties: getClientCounties(),
    });
  } catch (error) {
    console.error('Error fetching config:', error);
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

/**
 * POST /api/scrape - Trigger manual scrape
 */
app.post('/api/scrape', async (req: Request, res: Response) => {
  try {
    const runId = uuidv4();
    const startTime = new Date().toISOString();

    await db.run(
      'INSERT INTO scrape_runs (id, started_at, leads_found, errors) VALUES (?, ?, ?, ?)',
      [runId, startTime, 0, '']
    );

    // Run scrape in background
    (async () => {
      try {
        const counties = getClientCounties();
        const today = new Date().toISOString().split('T')[0];
        const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        let totalLeads = 0;
        const errors: string[] = [];

        for (const county of counties) {
          try {
            const leads = await scrapeAll(county, ninetyDaysAgo, today);
            totalLeads += leads.length;

            // Enrich leads
            const enrichedLeads = await enrichLeads(leads);

            // Import leads
            await db.run('BEGIN TRANSACTION');
            for (const lead of enrichedLeads) {
              const existing = await db.get('SELECT id FROM leads WHERE id = ?', [lead.id]);
              if (!existing) {
                await db.run(
                  `INSERT INTO leads (id, county, state, lead_type, owner_name, address, city, zip,
                   mailing_address, mailing_city, mailing_state, mailing_zip, case_number, filing_date,
                   assessed_value, tax_year, lender, loan_amount, sale_date, sale_amount, description,
                   source_url, status, notes, skip_traced, st_phone, st_email, st_mailing, scraped_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
                    'new',
                    null,
                    0,
                    lead.st_phone || null,
                    lead.st_email || null,
                    lead.st_mailing || null,
                    lead.scraped_at,
                  ]
                );
              }
            }
            await db.run('COMMIT');
          } catch (err) {
            await db.run('ROLLBACK');
            errors.push(`${county}: ${String(err)}`);
          }
        }

        const endTime = new Date().toISOString();
        await db.run(
          'UPDATE scrape_runs SET completed_at = ?, leads_found = ?, errors = ? WHERE id = ?',
          [endTime, totalLeads, errors.join('; '), runId]
        );

        // Send email report
        if (process.env.SMTP_HOST && process.env.EMAIL_RECIPIENTS) {
          try {
            const transporter = getEmailTransporter();
            await transporter.sendMail({
              from: process.env.SMTP_FROM || 'noreply@atlas.local',
              to: process.env.EMAIL_RECIPIENTS,
              subject: `Atlas Daily Report - ${totalLeads} New Leads`,
              text: `Daily scrape completed. ${totalLeads} new leads found.\n\nErrors: ${errors.length > 0 ? errors.join('\n') : 'None'}`,
            });
          } catch (err) {
            console.error('Error sending email:', err);
          }
        }
      } catch (err) {
        console.error('Error during scrape:', err);
        await db.run(
          'UPDATE scrape_runs SET completed_at = ?, errors = ? WHERE id = ?',
          [new Date().toISOString(), String(err), runId]
        );
      }
    })();

    res.json({ runId, status: 'Scrape started' });
  } catch (error) {
    console.error('Error triggering scrape:', error);
    res.status(500).json({ error: 'Failed to trigger scrape' });
  }
});

/**
 * GET /api/scrape/status - Check scrape progress
 */
app.get('/api/scrape/status', async (req: Request, res: Response) => {
  try {
    const lastRun = await db.get('SELECT * FROM scrape_runs ORDER BY started_at DESC LIMIT 1');
    res.json(lastRun || { status: 'No scrapes yet' });
  } catch (error) {
    console.error('Error fetching scrape status:', error);
    res.status(500).json({ error: 'Failed to fetch scrape status' });
  }
});

/**
 * POST /api/scrape/historical - Pull historical data
 */
app.post('/api/scrape/historical', async (req: Request, res: Response) => {
  try {
    const { days = 30 } = req.body;

    if (days < 1 || days > 90) {
      return res.status(400).json({ error: 'Days must be between 1 and 90' });
    }

    const runId = uuidv4();
    const startTime = new Date().toISOString();

    await db.run(
      'INSERT INTO scrape_runs (id, started_at, leads_found, errors) VALUES (?, ?, ?, ?)',
      [runId, startTime, 0, '']
    );

    // Run historical scrape in background
    (async () => {
      try {
        const counties = getClientCounties();
        const today = new Date().toISOString().split('T')[0];
        const fromDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        let totalLeads = 0;
        const errors: string[] = [];

        for (const county of counties) {
          try {
            const leads = await scrapeAll(county, fromDate, today);
            totalLeads += leads.length;

            const enrichedLeads = await enrichLeads(leads);

            await db.run('BEGIN TRANSACTION');
            for (const lead of enrichedLeads) {
              const existing = await db.get('SELECT id FROM leads WHERE id = ?', [lead.id]);
              if (!existing) {
                await db.run(
                  `INSERT INTO leads (id, county, state, lead_type, owner_name, address, city, zip,
                   mailing_address, mailing_city, mailing_state, mailing_zip, case_number, filing_date,
                   assessed_value, tax_year, lender, loan_amount, sale_date, sale_amount, description,
                   source_url, status, notes, skip_traced, st_phone, st_email, st_mailing, scraped_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
                    'new',
                    null,
                    0,
                    lead.st_phone || null,
                    lead.st_email || null,
                    lead.st_mailing || null,
                    lead.scraped_at,
                  ]
                );
              }
            }
            await db.run('COMMIT');
          } catch (err) {
            await db.run('ROLLBACK');
            errors.push(`${county}: ${String(err)}`);
          }
        }

        const endTime = new Date().toISOString();
        await db.run(
          'UPDATE scrape_runs SET completed_at = ?, leads_found = ?, errors = ? WHERE id = ?',
          [endTime, totalLeads, errors.join('; '), runId]
        );
      } catch (err) {
        console.error('Error during historical scrape:', err);
        await db.run(
          'UPDATE scrape_runs SET completed_at = ?, errors = ? WHERE id = ?',
          [new Date().toISOString(), String(err), runId]
        );
      }
    })();

    res.json({ runId, status: 'Historical scrape started', days });
  } catch (error) {
    console.error('Error triggering historical scrape:', error);
    res.status(500).json({ error: 'Failed to trigger historical scrape' });
  }
});

/**
 * GET /api/settings - Get current settings
 */
app.get('/api/settings', async (req: Request, res: Response) => {
  try {
    const settings = await db.all('SELECT key, value FROM settings');
    const settingsObj: any = {};

    for (const setting of settings) {
      settingsObj[setting.key] = setting.value;
    }

    res.json({
      smtp_host: process.env.SMTP_HOST,
      smtp_port: process.env.SMTP_PORT,
      smtp_user: process.env.SMTP_USER ? process.env.SMTP_USER.substring(0, 3) + '***' : '',
      skip_trace_key: process.env.SKIP_TRACE_KEY ? '***' : '',
      email_recipients: process.env.EMAIL_RECIPIENTS,
      ...settingsObj,
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

/**
 * POST /api/settings - Save settings
 */
app.post('/api/settings', async (req: Request, res: Response) => {
  try {
    const { key, value } = req.body;

    await db.run(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error saving settings:', error);
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

/**
 * POST /api/settings/test-email - Send test email
 */
app.post('/api/settings/test-email', async (req: Request, res: Response) => {
  try {
    const transporter = getEmailTransporter();

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@atlas.local',
      to: process.env.EMAIL_RECIPIENTS || process.env.CLIENT_EMAIL,
      subject: 'Atlas Test Email',
      text: 'This is a test email from Atlas Lead Aggregation Platform.',
    });

    res.json({ success: true, message: 'Test email sent' });
  } catch (error) {
    console.error('Error sending test email:', error);
    res.status(500).json({ error: 'Failed to send test email: ' + String(error) });
  }
});

/**
 * POST /api/leads/:id/skip-trace - Skip trace a lead
 */
app.post('/api/leads/:id/skip-trace', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await db.run(
      'UPDATE leads SET skip_traced = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    const updated = await db.get('SELECT * FROM leads WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    console.error('Error skip tracing lead:', error);
    res.status(500).json({ error: 'Failed to skip trace lead' });
  }
});

// Serve frontend index.html for all other routes (SPA)
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, '../dist/client/index.html'));
});

// ============ STARTUP ============

async function start() {
  try {
    db = await initDatabase();
    console.log('✅ Database initialized');

    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📊 Dashboard: http://localhost:${PORT}`);
    });

    // Schedule daily scrape at 6 AM EST
    cron.schedule('0 6 * * *', async () => {
      console.log('\n⏰ Running scheduled daily scrape...');
      try {
        const counties = getClientCounties();
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        let totalLeads = 0;

        for (const county of counties) {
          const leads = await scrapeAll(county, yesterday, today);
          totalLeads += leads.length;

          const enrichedLeads = await enrichLeads(leads);

          for (const lead of enrichedLeads) {
            const existing = await db.get('SELECT id FROM leads WHERE id = ?', [lead.id]);
            if (!existing) {
              await db.run(
                `INSERT INTO leads (id, county, state, lead_type, owner_name, address, city, zip,
                 mailing_address, mailing_city, mailing_state, mailing_zip, case_number, filing_date,
                 assessed_value, tax_year, lender, loan_amount, sale_date, sale_amount, description,
                 source_url, status, notes, skip_traced, st_phone, st_email, st_mailing, scraped_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
                  'new',
                  null,
                  0,
                  lead.st_phone || null,
                  lead.st_email || null,
                  lead.st_mailing || null,
                  lead.scraped_at,
                ]
              );
            }
          }
        }

        console.log(`✅ Daily scrape complete: ${totalLeads} new leads`);

        // Send email report
        if (process.env.SMTP_HOST && process.env.EMAIL_RECIPIENTS) {
          try {
            const transporter = getEmailTransporter();
            await transporter.sendMail({
              from: process.env.SMTP_FROM || 'noreply@atlas.local',
              to: process.env.EMAIL_RECIPIENTS,
              subject: `Atlas Daily Report - ${totalLeads} New Leads`,
              text: `Daily scrape completed at ${new Date().toISOString()}.\n${totalLeads} new leads found.`,
            });
          } catch (err) {
            console.error('Error sending daily email:', err);
          }
        }
      } catch (err) {
        console.error('Error during scheduled scrape:', err);
      }
    });

    console.log('⏰ Daily scrape scheduled for 6 AM EST');
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();
