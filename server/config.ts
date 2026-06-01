/**
 * Configuration for Brad Pommering's Atlas Platform
 * Counties: Dane, Rock, Door (Wisconsin)
 */

export interface CountyConfig {
  name: string;
  state: string;
  fipsCode: string;
  timeZone: string;
  dataSourceUrls: {
    [key: string]: string[];
  };
}

export const COUNTIES: Record<string, CountyConfig> = {
  DANE: {
    name: 'Dane',
    state: 'WI',
    fipsCode: '55025',
    timeZone: 'America/Chicago',
    dataSourceUrls: {
      court_filings: [
        'https://www.dane.wi.gov/departments/register-deeds',
        'https://wcca.wicourts.net/',
      ],
      tax_assessor: [
        'https://www.dane.wi.gov/departments/property-assessment',
        'https://www.dane.wi.gov/departments/treasurer',
      ],
      sheriff_sales: [
        'https://www.dane.wi.gov/departments/sheriff',
      ],
      code_enforcement: [
        'https://www.dane.wi.gov/departments/building-inspection',
      ],
    },
  },
  ROCK: {
    name: 'Rock',
    state: 'WI',
    fipsCode: '55105',
    timeZone: 'America/Chicago',
    dataSourceUrls: {
      court_filings: [
        'https://www.co.rock.wi.us/register-of-deeds',
        'https://wcca.wicourts.net/',
      ],
      tax_assessor: [
        'https://www.co.rock.wi.us/assessor',
        'https://www.co.rock.wi.us/treasurer',
      ],
      sheriff_sales: [
        'https://www.co.rock.wi.us/sheriff',
      ],
      code_enforcement: [
        'https://www.co.rock.wi.us/building-inspection',
      ],
    },
  },
  DOOR: {
    name: 'Door',
    state: 'WI',
    fipsCode: '55029',
    timeZone: 'America/Chicago',
    dataSourceUrls: {
      court_filings: [
        'https://www.co.door.wi.us/register-of-deeds',
        'https://wcca.wicourts.net/',
      ],
      tax_assessor: [
        'https://www.co.door.wi.us/assessor',
        'https://www.co.door.wi.us/treasurer',
      ],
      sheriff_sales: [
        'https://www.co.door.wi.us/sheriff',
      ],
      code_enforcement: [
        'https://www.co.door.wi.us/building-inspection',
      ],
    },
  },
};

export const CLIENT_CONFIG = {
  name: 'Brad Pommering',
  email: process.env.CLIENT_EMAIL || 'brad@example.com',
  counties: ['Dane', 'Rock', 'Door'],
  state: 'WI',
  timezone: 'America/Chicago',
  scrapeTime: '06:00', // 6 AM EST = 5 AM CST
  scrapeFrequency: 'daily',
  emailReporting: true,
  dataRetention: 90, // days
  skipTraceEnabled: true,
};

export const LEAD_TYPES = [
  'Pre-Foreclosure',
  'Tax Delinquent',
  'Probate',
  'Sheriff Sale',
  'FSBO',
  'Obituary',
  'Code Violation',
  'Divorce',
  'Fire Damage',
  'Water Shut-off',
  'Eviction',
  'Vacant',
  'Foreclosure',
];

export const LEAD_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'closed',
];

export const ENRICHMENT_SOURCES = {
  owner_by_address: [
    'county_assessor_api',
    'property_records_database',
    'zillow_api',
  ],
  address_by_owner: [
    'county_property_records',
    'tax_assessor_records',
    'real_estate_data_api',
  ],
  property_data: [
    'county_assessor',
    'tax_assessor',
    'real_estate_data',
  ],
};

export const SCRAPER_CONFIG = {
  maxRetries: 3,
  retryDelayMs: 1000,
  requestTimeoutMs: 30000,
  batchSize: 10,
  enrichmentBatchSize: 10,
  enrichmentDelayMs: 1000,
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

export const DATABASE_CONFIG = {
  filename: process.env.DATABASE_URL || './data/atlas.db',
  timeout: 5000,
  verbose: process.env.NODE_ENV === 'development' ? console.log : undefined,
};

export const EMAIL_CONFIG = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  from: process.env.SMTP_FROM || 'noreply@atlas.local',
  recipients: (process.env.EMAIL_RECIPIENTS || '').split(',').filter(Boolean),
};

export const API_CONFIG = {
  port: parseInt(process.env.PORT || '5000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

export function getCountyConfig(countyName: string): CountyConfig | null {
  const key = Object.keys(COUNTIES).find(
    k => COUNTIES[k].name.toLowerCase() === countyName.toLowerCase()
  );
  return key ? COUNTIES[key] : null;
}

export function getAllCounties(): CountyConfig[] {
  return Object.values(COUNTIES);
}
