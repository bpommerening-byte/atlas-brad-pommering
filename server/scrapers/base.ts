import { v4 as uuidv4 } from 'uuid';

export interface Lead {
  id: string;
  county: string;
  state: string;
  lead_type: string;
  owner_name?: string | null;
  address?: string | null;
  city?: string | null;
  zip?: string | null;
  mailing_address?: string | null;
  mailing_city?: string | null;
  mailing_state?: string | null;
  mailing_zip?: string | null;
  case_number?: string | null;
  filing_date?: string | null;
  assessed_value?: string | null;
  tax_year?: string | null;
  lender?: string | null;
  loan_amount?: string | null;
  sale_date?: string | null;
  sale_amount?: string | null;
  description?: string | null;
  source_url?: string | null;
  status: string;
  notes?: string | null;
  skip_traced: boolean;
  st_phone?: string | null;
  st_email?: string | null;
  st_mailing?: string | null;
  scraped_at: string;
}

export function makeId(county: string, state: string, leadType: string, identifier: string): string {
  return `${county.toLowerCase()}_${state.toLowerCase()}_${leadType.toLowerCase()}_${identifier}`.replace(/\s+/g, '_');
}

export function formatDate(date: string | Date | null | undefined): string | null {
  if (!date) return null;
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<Response> {
  let lastError: Error | null = null;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          ...options.headers,
        },
      });

      if (response.ok) {
        return response;
      }

      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response;
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs * Math.pow(2, i)));
      }
    }
  }

  throw lastError || new Error('Failed to fetch after retries');
}

export async function proxiedFetch(url: string, proxyUrl?: string): Promise<Response> {
  if (proxyUrl) {
    return fetchWithRetry(`${proxyUrl}?url=${encodeURIComponent(url)}`);
  }
  return fetchWithRetry(url);
}

export function cleanText(text: string | null | undefined): string | null {
  if (!text) return null;
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s\-.,&'()]/g, '')
    .slice(0, 500) || null;
}

export function cleanAddress(address: string | null | undefined): string | null {
  if (!address) return null;
  return address
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
    .slice(0, 200) || null;
}

export function cleanPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 ? cleaned : null;
}

export function cleanEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const cleaned = email.toLowerCase().trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) ? cleaned : null;
}

export function createLead(
  county: string,
  state: string,
  leadType: string,
  data: Partial<Lead>
): Lead {
  const identifier = data.case_number || data.address || data.owner_name || uuidv4();
  return {
    id: makeId(county, state, leadType, identifier),
    county,
    state,
    lead_type: leadType,
    status: 'new',
    skip_traced: false,
    scraped_at: new Date().toISOString(),
    ...data,
  };
}
