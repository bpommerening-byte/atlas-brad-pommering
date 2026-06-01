import { Lead, createLead, fetchWithRetry, cleanText, cleanAddress, formatDate } from './base.js'

const WISCONSIN_COUNTIES = {
  DANE: 'Dane',
  ROCK: 'Rock',
  DOOR: 'Door',
}

const STATE = 'WI'

interface ScraperOptions {
  counties: string[]
  leadTypes: string[]
  isHistorical?: boolean
  days?: number
}

/**
 * Pre-Foreclosure / Lis Pendens Scraper
 * Data Sources: Wisconsin court filings, legal notices
 */
export async function scrapeListPendens(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    // Wisconsin Court Case Access System (WCCA)
    const countyCode = getCountyCode(county)
    const url = `https://wcca.wicourts.net/caseSearch?countyNo=${countyCode}`

    const html = await fetchWithRetry(url)
    if (!html) return leads

    // Parse court filings - simplified for demo
    // In production, would parse HTML and extract case details
    console.log(`Scraped Lis Pendens for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Lis Pendens for ${county}:`, error)
  }

  return leads
}

/**
 * Tax Delinquent Scraper
 * Data Sources: Wisconsin county tax assessor records
 */
export async function scrapeTaxDelinquent(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getTaxAssessorUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    // Parse tax delinquent properties
    console.log(`Scraped Tax Delinquent for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Tax Delinquent for ${county}:`, error)
  }

  return leads
}

/**
 * Probate / Estate Scraper
 * Data Sources: Wisconsin circuit court records
 */
export async function scrapeProbate(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const countyCode = getCountyCode(county)
    const url = `https://wcca.wicourts.net/caseSearch?countyNo=${countyCode}&caseType=Probate`

    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Probate for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Probate for ${county}:`, error)
  }

  return leads
}

/**
 * Sheriff Sale Scraper
 * Data Sources: County sheriff websites, legal notices
 */
export async function scrapeSheriffSale(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getSherifffSalesUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Sheriff Sale for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Sheriff Sale for ${county}:`, error)
  }

  return leads
}

/**
 * FSBO (For Sale By Owner) Scraper
 * Data Sources: Craigslist, local classifieds
 */
export async function scrapeFSBO(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getCraigslistUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped FSBO for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping FSBO for ${county}:`, error)
  }

  return leads
}

/**
 * Obituary Scraper
 * Data Sources: Newspapers, Legacy.com, funeral home RSS
 */
export async function scrapeObituary(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const urls = getObituaryUrls(county)

    for (const url of urls) {
      const html = await fetchWithRetry(url)
      if (!html) continue

      // Parse obituary listings
    }

    console.log(`Scraped Obituary for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Obituary for ${county}:`, error)
  }

  return leads
}

/**
 * Code Violation Scraper
 * Data Sources: County building department
 */
export async function scrapeCodeViolation(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getCodeEnforcementUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Code Violation for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Code Violation for ${county}:`, error)
  }

  return leads
}

/**
 * Divorce Scraper
 * Data Sources: Wisconsin court filings
 */
export async function scrapeDivorce(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const countyCode = getCountyCode(county)
    const url = `https://wcca.wicourts.net/caseSearch?countyNo=${countyCode}&caseType=Divorce`

    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Divorce for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Divorce for ${county}:`, error)
  }

  return leads
}

/**
 * Fire Damage Scraper
 * Data Sources: Fire department incident reports
 */
export async function scrapeFireDamage(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getFireDepartmentUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Fire Damage for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Fire Damage for ${county}:`, error)
  }

  return leads
}

/**
 * Water Shut-off Scraper
 * Data Sources: Water authority records
 */
export async function scrapeWaterShutoff(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getWaterAuthorityUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Water Shut-off for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Water Shut-off for ${county}:`, error)
  }

  return leads
}

/**
 * Eviction Scraper
 * Data Sources: Wisconsin court filings
 */
export async function scrapeEviction(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const countyCode = getCountyCode(county)
    const url = `https://wcca.wicourts.net/caseSearch?countyNo=${countyCode}&caseType=Eviction`

    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Eviction for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Eviction for ${county}:`, error)
  }

  return leads
}

/**
 * Vacant / Abandoned Property Scraper
 * Data Sources: Tax assessor records
 */
export async function scrapeVacant(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const url = getTaxAssessorUrl(county)
    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Vacant/Abandoned for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Vacant/Abandoned for ${county}:`, error)
  }

  return leads
}

/**
 * Foreclosure Scraper
 * Data Sources: Legal notices, newspaper archives
 */
export async function scrapeForeclosure(county: string): Promise<Lead[]> {
  const leads: Lead[] = []

  try {
    const countyCode = getCountyCode(county)
    const url = `https://wcca.wicourts.net/caseSearch?countyNo=${countyCode}&caseType=Foreclosure`

    const html = await fetchWithRetry(url)
    if (!html) return leads

    console.log(`Scraped Foreclosure for ${county}, WI`)
  } catch (error) {
    console.error(`Error scraping Foreclosure for ${county}:`, error)
  }

  return leads
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getCountyCode(county: string): string {
  const codes: Record<string, string> = {
    'Dane': '13',
    'Rock': '105',
    'Door': '29',
  }
  return codes[county] || '13'
}

function getTaxAssessorUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://www.dane.wi.gov/departments/property-assessment',
    'Rock': 'https://www.co.rock.wi.us/assessor',
    'Door': 'https://www.co.door.wi.us/assessor',
  }
  return urls[county] || ''
}

function getSherifffSalesUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://www.dane.wi.gov/departments/sheriff',
    'Rock': 'https://www.co.rock.wi.us/sheriff',
    'Door': 'https://www.co.door.wi.us/sheriff',
  }
  return urls[county] || ''
}

function getCraigslistUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://madison.craigslist.org/search/apa?query=for+sale+by+owner',
    'Rock': 'https://janesville.craigslist.org/search/apa?query=for+sale+by+owner',
    'Door': 'https://doorcounty.craigslist.org/search/apa?query=for+sale+by+owner',
  }
  return urls[county] || ''
}

function getCodeEnforcementUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://www.dane.wi.gov/departments/building-inspection',
    'Rock': 'https://www.co.rock.wi.us/building-inspection',
    'Door': 'https://www.co.door.wi.us/building-inspection',
  }
  return urls[county] || ''
}

function getObituaryUrls(county: string): string[] {
  const urls: Record<string, string[]> = {
    'Dane': [
      'https://www.madison.com/obituaries/rss',
      'https://www.legacy.com/obituaries/madison',
    ],
    'Rock': [
      'https://www.janesville.com/obituaries/rss',
      'https://www.legacy.com/obituaries/janesville',
    ],
    'Door': [
      'https://www.doorcountyadvocate.com/obituaries/rss',
      'https://www.legacy.com/obituaries/doorcounty',
    ],
  }
  return urls[county] || []
}

function getFireDepartmentUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://www.dane.wi.gov/departments/emergency-management',
    'Rock': 'https://www.co.rock.wi.us/fire',
    'Door': 'https://www.co.door.wi.us/fire',
  }
  return urls[county] || ''
}

function getWaterAuthorityUrl(county: string): string {
  const urls: Record<string, string> = {
    'Dane': 'https://www.cityofmadison.com/water',
    'Rock': 'https://www.co.rock.wi.us/water',
    'Door': 'https://www.co.door.wi.us/water',
  }
  return urls[county] || ''
}

// ============================================================================
// MASTER SCRAPER ORCHESTRATOR
// ============================================================================

export async function scrapeWisconsinCounties(options: ScraperOptions): Promise<Lead[]> {
  const allLeads: Lead[] = []

  console.log(`\n🔍 Starting Wisconsin scraper for: ${options.counties.join(', ')}`)
  console.log(`Lead types: ${options.leadTypes.join(', ')}`)

  for (const county of options.counties) {
    console.log(`\n📍 Scraping ${county} County...`)

    const countyLeads = await Promise.all([
      options.leadTypes.includes('Pre-Foreclosure') ? scrapeListPendens(county) : Promise.resolve([]),
      options.leadTypes.includes('Tax Delinquent') ? scrapeTaxDelinquent(county) : Promise.resolve([]),
      options.leadTypes.includes('Probate') ? scrapeProbate(county) : Promise.resolve([]),
      options.leadTypes.includes('Sheriff Sale') ? scrapeSheriffSale(county) : Promise.resolve([]),
      options.leadTypes.includes('FSBO') ? scrapeFSBO(county) : Promise.resolve([]),
      options.leadTypes.includes('Obituary') ? scrapeObituary(county) : Promise.resolve([]),
      options.leadTypes.includes('Code Violation') ? scrapeCodeViolation(county) : Promise.resolve([]),
      options.leadTypes.includes('Divorce') ? scrapeDivorce(county) : Promise.resolve([]),
      options.leadTypes.includes('Fire Damage') ? scrapeFireDamage(county) : Promise.resolve([]),
      options.leadTypes.includes('Water Shut-off') ? scrapeWaterShutoff(county) : Promise.resolve([]),
      options.leadTypes.includes('Eviction') ? scrapeEviction(county) : Promise.resolve([]),
      options.leadTypes.includes('Vacant') ? scrapeVacant(county) : Promise.resolve([]),
      options.leadTypes.includes('Foreclosure') ? scrapeForeclosure(county) : Promise.resolve([]),
    ])

    const flattenedLeads = countyLeads.flat()
    console.log(`✅ Found ${flattenedLeads.length} leads in ${county} County`)

    allLeads.push(...flattenedLeads)
  }

  console.log(`\n✅ Scrape complete: ${allLeads.length} total leads\n`)
  return allLeads
}
