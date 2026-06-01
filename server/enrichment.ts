import { Lead } from './scrapers/base.js';

/**
 * Enrichment Layer
 * Performs reverse lookups to enrich lead data with owner name and address information
 */

export interface EnrichmentResult {
  owner_name?: string | null;
  address?: string | null;
  city?: string | null;
  zip?: string | null;
  mailing_address?: string | null;
  mailing_city?: string | null;
  mailing_state?: string | null;
  mailing_zip?: string | null;
}

/**
 * Enrich owner information by address
 * Performs reverse lookup to find owner name and mailing address from property address
 */
export async function enrichOwnerByAddress(
  address: string,
  city: string,
  state: string,
  county: string
): Promise<EnrichmentResult> {
  const result: EnrichmentResult = {};

  try {
    // Integration points for owner enrichment APIs:
    // 1. County property appraiser/assessor websites
    // 2. Zillow/Realtor.com APIs
    // 3. Data aggregator APIs (Bright Data, ScraperAPI, etc.)
    // 4. Public records databases

    // Example: Query county assessor API
    // const response = await fetch(`https://assessor.${county.toLowerCase()}.wi.gov/api/property?address=${encodeURIComponent(address)}`);
    // const data = await response.json();
    // result.owner_name = data.owner;
    // result.mailing_address = data.mailing_address;

    console.log(`Enriching owner for address: ${address}, ${city}, ${state}`);
  } catch (error) {
    console.error('Error enriching owner by address:', error);
  }

  return result;
}

/**
 * Enrich address information by owner name
 * Performs reverse lookup to find property address from owner name
 */
export async function enrichAddressByOwner(
  owner_name: string,
  county: string,
  state: string
): Promise<EnrichmentResult> {
  const result: EnrichmentResult = {};

  try {
    // Integration points for address enrichment APIs:
    // 1. County property records databases
    // 2. Public records aggregators
    // 3. Real estate data providers
    // 4. Tax assessor records

    // Example: Query county property records
    // const response = await fetch(`https://records.${county.toLowerCase()}.wi.gov/api/owner?name=${encodeURIComponent(owner_name)}`);
    // const data = await response.json();
    // result.address = data.address;
    // result.city = data.city;
    // result.zip = data.zip;

    console.log(`Enriching address for owner: ${owner_name}, ${county}, ${state}`);
  } catch (error) {
    console.error('Error enriching address by owner:', error);
  }

  return result;
}

/**
 * Enrich property data with additional details
 * Gets property characteristics, value, tax info, etc.
 */
export async function enrichPropertyData(
  address: string,
  city: string,
  state: string,
  county: string
): Promise<EnrichmentResult> {
  const result: EnrichmentResult = {};

  try {
    // Integration points for property enrichment:
    // 1. County assessor property records
    // 2. Tax assessor databases
    // 3. Real estate data APIs
    // 4. Public records databases

    // Example: Query county assessor API
    // const response = await fetch(`https://assessor.${county.toLowerCase()}.wi.gov/api/property?address=${encodeURIComponent(address)}`);
    // const data = await response.json();
    // result.assessed_value = data.assessed_value;
    // result.tax_year = data.tax_year;

    console.log(`Enriching property data for: ${address}, ${city}, ${state}`);
  } catch (error) {
    console.error('Error enriching property data:', error);
  }

  return result;
}

/**
 * Enrich a lead with all available data
 */
export async function enrichLead(lead: Lead): Promise<Lead> {
  try {
    // Determine what enrichment to perform based on available data
    let enrichment: EnrichmentResult = {};

    if (lead.address && lead.city) {
      // Try to enrich owner by address
      enrichment = await enrichOwnerByAddress(lead.address, lead.city, lead.state, lead.county);
    } else if (lead.owner_name) {
      // Try to enrich address by owner
      enrichment = await enrichAddressByOwner(lead.owner_name, lead.county, lead.state);
    }

    // Also enrich property data if we have address
    if (lead.address && lead.city) {
      const propertyData = await enrichPropertyData(lead.address, lead.city, lead.state, lead.county);
      enrichment = { ...enrichment, ...propertyData };
    }

    // Merge enrichment data into lead
    return {
      ...lead,
      ...enrichment,
      updated_at: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error enriching lead:', error);
    return lead;
  }
}

/**
 * Batch enrich multiple leads
 */
export async function enrichLeads(leads: Lead[]): Promise<Lead[]> {
  console.log(`Enriching ${leads.length} leads...`);

  // Process in batches to avoid rate limiting
  const batchSize = 10;
  const enrichedLeads: Lead[] = [];

  for (let i = 0; i < leads.length; i += batchSize) {
    const batch = leads.slice(i, i + batchSize);
    const enrichedBatch = await Promise.all(batch.map(lead => enrichLead(lead)));
    enrichedLeads.push(...enrichedBatch);

    // Add delay between batches
    if (i + batchSize < leads.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`✅ Enrichment complete: ${enrichedLeads.length} leads enriched`);
  return enrichedLeads;
}

/**
 * Calculate enrichment rate (percentage of leads with owner name AND address)
 */
export function calculateEnrichmentRate(leads: Lead[]): number {
  if (leads.length === 0) return 0;

  const enriched = leads.filter(lead => lead.owner_name && lead.address).length;
  return Math.round((enriched / leads.length) * 100);
}
