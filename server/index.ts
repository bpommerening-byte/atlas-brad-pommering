import express, { Request, Response } from 'express'
import cors from 'cors'
import cron from 'node-cron'
import nodemailer from 'nodemailer'
import { v4 as uuidv4 } from 'uuid'
import { getDatabase, getLeads, insertLeads, getLead, updateLead, getStats, recordScrapeRun, getLastScrapeRun, setSetting, getSetting } from './db.js'
import { CLIENT_CONFIG, EMAIL_CONFIG, API_CONFIG, LEAD_TYPES, getAllCounties } from './config.js'
import { scrapeWisconsinCounties } from './scrapers/wisconsin.js'
import { enrichLeads } from './enrichment.js'
import type { Lead } from './scrapers/base.js'

const app = express()

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.static('dist'))

// Email transporter
const transporter = nodemailer.createTransport({
  host: EMAIL_CONFIG.host,
  port: EMAIL_CONFIG.port,
  secure: EMAIL_CONFIG.secure,
  auth: EMAIL_CONFIG.auth,
})

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

async function sendEmailReport(leads: Lead[], scrapeRunId: string): Promise<void> {
  if (!EMAIL_CONFIG.recipients.length || !EMAIL_CONFIG.auth.user) {
    console.log('Email not configured, skipping report')
    return
  }

  try {
    const leadsByType: Record<string, number> = {}
    const leadsByCounty: Record<string, number> = {}

    leads.forEach(lead => {
      leadsByType[lead.lead_type] = (leadsByType[lead.lead_type] || 0) + 1
      leadsByCounty[lead.county] = (leadsByCounty[lead.county] || 0) + 1
    })

    const emailBody = `
Atlas Daily Report - ${new Date().toLocaleDateString()}

New Leads Found: ${leads.length}

By Type:
${Object.entries(leadsByType)
  .map(([type, count]) => `  ${type}: ${count}`)
  .join('\n')}

By County:
${Object.entries(leadsByCounty)
  .map(([county, count]) => `  ${county}: ${count}`)
  .join('\n')}

Dashboard: ${process.env.DASHBOARD_URL || 'https://atlas.local'}
Scrape Run ID: ${scrapeRunId}

---
Atlas Lead Aggregation Platform
Brad Pommering - Dane, Rock, Door Counties, WI
    `

    await transporter.sendMail({
      from: EMAIL_CONFIG.from,
      to: EMAIL_CONFIG.recipients.join(','),
      subject: `Atlas Daily Report - ${leads.length} New Leads`,
      text: emailBody,
    })

    console.log(`Email report sent to ${EMAIL_CONFIG.recipients.join(', ')}`)
  } catch (error) {
    console.error('Error sending email report:', error)
  }
}

async function performScrape(isHistorical: boolean = false, days?: number): Promise<{ leads: Lead[]; errors: string[] }> {
  const scrapeRunId = uuidv4()
  const startedAt = new Date().toISOString()
  const errors: string[] = []

  try {
    console.log(`Starting scrape (ID: ${scrapeRunId}, Historical: ${isHistorical})...`)

    // Scrape leads from all counties
    const scrapedLeads = await scrapeWisconsinCounties({
      counties: CLIENT_CONFIG.counties,
      leadTypes: LEAD_TYPES,
      isHistorical,
      days,
    })

    console.log(`Scraped ${scrapedLeads.length} leads`)

    // Enrich leads
    console.log('Enriching leads...')
    const enrichedLeads = await enrichLeads(scrapedLeads)

    console.log(`Enriched ${enrichedLeads.filter(l => l.owner_name && l.address).length} leads`)

    // Insert into database
    const db = await getDatabase()
    const { inserted, skipped } = await insertLeads(enrichedLeads)

    console.log(`Inserted ${inserted} new leads, skipped ${skipped} duplicates`)

    // Record scrape run
    const completedAt = new Date().toISOString()
    await recordScrapeRun(scrapeRunId, startedAt, completedAt, inserted, errors.join('\n'))

    // Send email report if new leads found
    if (inserted > 0) {
      await sendEmailReport(enrichedLeads.slice(0, inserted), scrapeRunId)
    }

    return { leads: enrichedLeads, errors }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    errors.push(errorMsg)
    console.error('Scrape error:', errorMsg)

    const completedAt = new Date().toISOString()
    await recordScrapeRun(scrapeRunId, startedAt, completedAt, 0, errors.join('\n'))

    return { leads: [], errors }
  }
}

// ============================================================================
// API ENDPOINTS - CONFIGURATION
// ============================================================================

app.get('/api/config', async (req: Request, res: Response) => {
  try {
    res.json({
      name: CLIENT_CONFIG.name,
      email: CLIENT_CONFIG.email,
      counties: CLIENT_CONFIG.counties,
      state: CLIENT_CONFIG.state,
      timezone: CLIENT_CONFIG.timezone,
      lead_types: LEAD_TYPES,
      scrape_time: CLIENT_CONFIG.scrapeTime,
      scrape_frequency: CLIENT_CONFIG.scrapeFrequency,
    })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get config' })
  }
})

// ============================================================================
// API ENDPOINTS - LEADS
// ============================================================================

app.get('/api/leads', async (req: Request, res: Response) => {
  try {
    const { county, lead_type, status, from_date, to_date, search, limit, offset } = req.query

    const { leads, total } = await getLeads({
      county: county as string,
      lead_type: lead_type as string,
      status: status as string,
      from_date: from_date as string,
      to_date: to_date as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : 100,
      offset: offset ? parseInt(offset as string) : 0,
    })

    res.json({ leads, total })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get leads' })
  }
})

app.get('/api/leads/:id', async (req: Request, res: Response) => {
  try {
    const lead = await getLead(req.params.id)
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' })
    }
    res.json(lead)
  } catch (error) {
    res.status(500).json({ error: 'Failed to get lead' })
  }
})

app.patch('/api/leads/:id', async (req: Request, res: Response) => {
  try {
    const { status, notes } = req.body
    const lead = await updateLead(req.params.id, { status, notes })
    res.json(lead)
  } catch (error) {
    res.status(500).json({ error: 'Failed to update lead' })
  }
})

app.get('/api/leads/export', async (req: Request, res: Response) => {
  try {
    const { county, lead_type, status } = req.query

    const { leads } = await getLeads({
      county: county as string,
      lead_type: lead_type as string,
      status: status as string,
      limit: 10000,
    })

    // Generate CSV
    const headers = [
      'ID',
      'County',
      'Lead Type',
      'Owner Name',
      'Address',
      'City',
      'ZIP',
      'Mailing Address',
      'Mailing City',
      'Mailing State',
      'Mailing ZIP',
      'Case Number',
      'Filing Date',
      'Assessed Value',
      'Tax Year',
      'Lender',
      'Loan Amount',
      'Sale Date',
      'Sale Amount',
      'Description',
      'Status',
      'Notes',
      'Phone',
      'Email',
      'Mailing Info',
      'Created Date',
    ]

    const rows = leads.map(lead => [
      lead.id,
      lead.county,
      lead.lead_type,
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
      lead.status,
      lead.notes || '',
      lead.st_phone || '',
      lead.st_email || '',
      lead.st_mailing || '',
      lead.created_at,
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="leads-${new Date().toISOString().split('T')[0]}.csv"`)
    res.send(csv)
  } catch (error) {
    res.status(500).json({ error: 'Failed to export leads' })
  }
})

// ============================================================================
// API ENDPOINTS - STATISTICS
// ============================================================================

app.get('/api/stats', async (req: Request, res: Response) => {
  try {
    const stats = await getStats()
    const lastScrape = await getLastScrapeRun()

    res.json({
      ...stats,
      last_scrape: lastScrape,
    })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats' })
  }
})

// ============================================================================
// API ENDPOINTS - SCRAPING
// ============================================================================

app.post('/api/scrape', async (req: Request, res: Response) => {
  try {
    const result = await performScrape(false)
    res.json({
      success: true,
      leads_found: result.leads.length,
      errors: result.errors,
    })
  } catch (error) {
    res.status(500).json({ error: 'Failed to perform scrape' })
  }
})

app.get('/api/scrape/status', async (req: Request, res: Response) => {
  try {
    const lastScrape = await getLastScrapeRun()
    res.json(lastScrape || { status: 'no_runs' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to get scrape status' })
  }
})

app.post('/api/scrape/historical', async (req: Request, res: Response) => {
  try {
    const { days } = req.body

    if (!days || days < 1 || days > 90) {
      return res.status(400).json({ error: 'Days must be between 1 and 90' })
    }

    const result = await performScrape(true, days)
    res.json({
      success: true,
      leads_found: result.leads.length,
      errors: result.errors,
    })
  } catch (error) {
    res.status(500).json({ error: 'Failed to perform historical scrape' })
  }
})

// ============================================================================
// API ENDPOINTS - SETTINGS
// ============================================================================

app.get('/api/settings', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const settings = await db.all('SELECT * FROM settings')
    res.json(Object.fromEntries(settings.map((s: any) => [s.key, s.value])))
  } catch (error) {
    res.status(500).json({ error: 'Failed to get settings' })
  }
})

app.post('/api/settings/test-email', async (req: Request, res: Response) => {
  try {
    await transporter.sendMail({
      from: EMAIL_CONFIG.from,
      to: EMAIL_CONFIG.recipients.join(','),
      subject: 'Atlas Test Email',
      text: 'This is a test email from Atlas Lead Aggregation Platform.',
    })

    res.json({ success: true, message: 'Test email sent' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to send test email' })
  }
})

// ============================================================================
// CRON JOBS
// ============================================================================

// Daily scrape at 6 AM EST (5 AM CST)
const dailyScrapeJob = cron.schedule('0 6 * * *', async () => {
  console.log('Starting scheduled daily scrape...')
  await performScrape(false)
  console.log('Daily scrape completed')
})

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = API_CONFIG.port

app.listen(PORT, () => {
  console.log(`\n${'='.repeat(60)}`)
  console.log(`Atlas Lead Aggregation Platform`)
  console.log(`Client: ${CLIENT_CONFIG.name}`)
  console.log(`Counties: ${CLIENT_CONFIG.counties.join(', ')}`)
  console.log(`Server running on port ${PORT}`)
  console.log(`Environment: ${API_CONFIG.nodeEnv}`)
  console.log(`Daily scrape scheduled for 6 AM EST`)
  console.log(`${'='.repeat(60)}\n`)
})

export default app
