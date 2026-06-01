import axios from 'axios';
import * as cheerio from 'cheerio';
import { Lead } from './base';

/**
 * Tax Delinquent Scraper for Wisconsin Counties
 * Dane, Rock, Door Counties
 * 
 * Data Sources:
 * - Dane County: https://treasurer.danecounty.gov/taxdeedauction
 * - Rock County: Tax Lien Auction (annual)
 * - Door County: To be determined
 */

interface TaxDelinquentLead extends Lead {
  parcelId: string;
  bidDue: string;
  minimumBid: string;
}

/**
 * Scrape Dane County Tax Delinquent Properties
 * Source: Dane County Treasurer Tax Deed Auction
 * Updated: June 2026
 */
export async function scrapeDaneCountyTaxDelinquent(): Promise<TaxDelinquentLead[]> {
  const leads: TaxDelinquentLead[] = [];
  
  try {
    console.log('🔍 Scraping Dane County Tax Delinquent Properties...');
    
    const url = 'https://treasurer.danecounty.gov/taxdeedauction';
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });
    
    const $ = cheerio.load(response.data);
    const table = $('table');
    
    if (!table.length) {
      console.warn('⚠️  No table found on Dane County page');
      return leads;
    }
    
    const rows = table.find('tbody tr');
    console.log(`📊 Found ${rows.length} properties`);
    
    rows.each((index, row) => {
      try {
        const cols = $(row).find('td');
        
        if (cols.length >= 4) {
          const addressRaw = cols.eq(0).text().trim();
          const parcelNumber = cols.eq(1).text().trim();
          const bidDue = cols.eq(2).text().trim();
          const minBid = cols.eq(3).text().trim();
          
          if (addressRaw && parcelNumber) {
            // Parse address to extract city
            const addressParts = addressRaw.split('(');
            const city = addressParts[0].trim();
            
            const lead: TaxDelinquentLead = {
              id: `DANE-TAX-${String(index).padStart(4, '0')}`,
              leadType: 'Tax Delinquent',
              county: 'Dane',
              state: 'WI',
              ownerName: 'Tax Delinquent Owner', // To be enriched
              address: addressRaw,
              city: city,
              zip: '53700', // To be enriched
              mailingAddress: addressRaw,
              mailingCity: city,
              mailingState: 'WI',
              mailingZip: '53700',
              caseNumber: parcelNumber,
              filingDate: new Date().toISOString().split('T')[0],
              phone: '(608) 266-4311',
              email: 'treasurer@danecounty.gov',
              sourceUrl: url,
              status: 'Active',
              description: `Tax delinquent property - ${addressRaw}`,
              parcelId: parcelNumber,
              bidDue: bidDue,
              minimumBid: minBid,
              enrichmentStatus: 'Ready for Owner Lookup'
            };
            
            leads.push(lead);
          }
        }
      } catch (error) {
        console.error(`Error parsing row ${index}:`, error);
      }
    });
    
    console.log(`✅ Scraped ${leads.length} Dane County tax delinquent properties`);
    
  } catch (error) {
    console.error('❌ Error scraping Dane County:', error);
  }
  
  return leads;
}

/**
 * Scrape Rock County Tax Delinquent Properties
 * Source: Rock County Tax Lien Auction (annual in October)
 */
export async function scrapeRockCountyTaxDelinquent(): Promise<TaxDelinquentLead[]> {
  const leads: TaxDelinquentLead[] = [];
  
  try {
    console.log('🔍 Scraping Rock County Tax Delinquent Properties...');
    
    const url = 'https://www.co.rock.wi.us/departments/treasurer/tax-lien-auction';
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000
    });
    
    const $ = cheerio.load(response.data);
    
    // Rock County holds auction once yearly in October
    // Check if PDF link is available
    const pdfLink = $('a:contains("ROCK COUNTY PROPERTIES FOR SALE NOW")').attr('href');
    
    if (pdfLink) {
      console.log('📄 Found Rock County properties PDF');
      // In production, would parse PDF for properties
      // For now, note that data is only available during October auction
    } else {
      console.log('ℹ️  Rock County auction held once yearly (typically October)');
    }
    
  } catch (error) {
    console.error('❌ Error scraping Rock County:', error);
  }
  
  return leads;
}

/**
 * Scrape Door County Tax Delinquent Properties
 * Source: Door County Treasurer
 */
export async function scrapeDoorCountyTaxDelinquent(): Promise<TaxDelinquentLead[]> {
  const leads: TaxDelinquentLead[] = [];
  
  try {
    console.log('🔍 Scraping Door County Tax Delinquent Properties...');
    
    // Door County website structure needs to be researched
    // Placeholder for future implementation
    console.log('ℹ️  Door County data source to be determined');
    
  } catch (error) {
    console.error('❌ Error scraping Door County:', error);
  }
  
  return leads;
}

/**
 * Run all tax delinquent scrapers
 */
export async function runAllTaxDelinquentScrapers(): Promise<Lead[]> {
  console.log('\n🚀 Running Tax Delinquent Scrapers for all counties...\n');
  
  let allLeads: Lead[] = [];
  
  // Dane County (primary source)
  const daneLeads = await scrapeDaneCountyTaxDelinquent();
  allLeads = allLeads.concat(daneLeads);
  
  // Rock County (annual auction)
  const rockLeads = await scrapeRockCountyTaxDelinquent();
  allLeads = allLeads.concat(rockLeads);
  
  // Door County (to be implemented)
  const doorLeads = await scrapeDoorCountyTaxDelinquent();
  allLeads = allLeads.concat(doorLeads);
  
  console.log(`\n✅ Total Tax Delinquent Leads: ${allLeads.length}`);
  console.log(`   Dane County: ${daneLeads.length}`);
  console.log(`   Rock County: ${rockLeads.length}`);
  console.log(`   Door County: ${doorLeads.length}\n`);
  
  return allLeads;
}
