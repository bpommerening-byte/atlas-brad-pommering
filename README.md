# Atlas Lead Aggregation Platform - Brad Pommering

County-specific lead aggregation and enrichment platform for motivated sellers in Dane, Rock, and Door counties, Wisconsin.

## Features

- **13+ Lead Types**: Pre-foreclosure, tax delinquent, probate, sheriff sale, FSBO, obituary, code violation, divorce, fire damage, water shut-off, eviction, vacant/abandoned, and foreclosure
- **Daily Automated Scraping**: Runs at 6 AM EST every day
- **County Record Enrichment**: Owner name ↔ address reverse lookups
- **Email Reporting**: Daily CSV with new leads sent to configured recipients
- **90-Day Historical Backfill**: Pull historical data on demand
- **CSV Export**: Download leads with all filters applied
- **Skip Trace Integration**: All data formatted for skip-tracing services
- **Modern Dashboard**: React 19 + TypeScript + TailwindCSS
- **Persistent Storage**: SQLite database with permanent data retention

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React 19 + TypeScript + TailwindCSS + Radix UI |
| Backend | Express.js + Node.js |
| Database | SQLite (persistent) |
| Automation | Node-cron (daily scrapes) |
| Scraping | Cheerio + Node-fetch |
| Deployment | Railway + Docker |
| Email | Nodemailer (SMTP) |

## Setup

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd atlas-brad-pommering

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Configure environment variables
nano .env
```

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| CLIENT_NAME | Client name | Brad Pommering |
| CLIENT_EMAIL | Client email | brad@example.com |
| CLIENT_COUNTIES | JSON array of counties | [{"name":"Dane","state":"WI"},...] |
| SMTP_HOST | Email server | smtp.gmail.com |
| SMTP_PORT | Email port | 587 |
| SMTP_USER | Email username | your-email@gmail.com |
| SMTP_PASS | Email password | your-app-password |
| SKIP_TRACE_KEY | Skip trace API key | your-api-key |
| PORT | Server port | 5000 |

## Development

```bash
# Start development server (frontend + backend)
npm run dev

# Start only backend
npm run server:dev

# Start only frontend
npm run client:dev

# Build for production
npm run build

# Start production server
npm start
```

## Database

### Initialize Database

```bash
npm run db:init
```

### Schema

The database includes three main tables:

- **leads**: All scraped leads with enrichment data
- **settings**: Configuration storage
- **scrape_runs**: Scrape execution tracking

## API Endpoints

### Lead Management
- `GET /api/leads` - List leads with filters
- `GET /api/leads/export` - Download CSV
- `PATCH /api/leads/:id` - Update lead status/notes
- `POST /api/import` - Bulk import leads

### Dashboard & Stats
- `GET /api/stats` - Dashboard statistics
- `GET /api/config` - Client configuration

### Scraping
- `POST /api/scrape` - Trigger manual scrape
- `GET /api/scrape/status` - Check scrape progress
- `POST /api/scrape/historical` - Pull historical data (1-90 days)

### Settings
- `GET /api/settings` - Get current settings
- `POST /api/settings` - Save settings
- `POST /api/settings/test-email` - Send test email

### Skip Trace
- `POST /api/leads/:id/skip-trace` - Skip trace a lead

## Deployment to Railway

1. Create a new Railway project
2. Connect your GitHub repository
3. Set environment variables in Railway dashboard
4. Configure service:
   - Build command: `npm run build`
   - Start command: `npm start`
   - Port: 5000
5. Add SQLite volume for data persistence
6. Deploy

## Lead Types

| Lead Type | Data Sources | Fields |
|-----------|--------------|--------|
| Pre-Foreclosure | Court filings, legal notices | case_number, filing_date, owner_name, lender |
| Tax Delinquent | County tax assessor records | owner_name, address, tax_year, assessed_value |
| Probate | Surrogate court records | case_number, filing_date, owner_name |
| Sheriff Sale | Sheriff civil bureau, legal notices | sale_date, sale_amount, owner_name, address |
| FSBO | Craigslist, local classifieds | owner_name, address, description, source_url |
| Obituary | Newspapers, funeral home RSS | owner_name, filing_date, description |
| Code Violation | County building department | address, description, filing_date |
| Divorce | Court filings, PACER RSS | case_number, filing_date, owner_name |
| Fire Damage | Fire department reports, insurance claims | address, description, filing_date |
| Water Shut-off | Water authority records | owner_name, address, filing_date |
| Eviction | Court filings, eviction trackers | case_number, filing_date, owner_name |
| Vacant/Abandoned | Tax assessor records, utility data | address, owner_name, assessed_value |
| Foreclosure | Legal notices, newspaper archives | case_number, filing_date, owner_name, lender |

## Key Features

### No Out-of-State Owners
All leads are filtered to exclude properties where the mailing state differs from the county state.

### Daily Scraping
Automated scraping runs at 6 AM EST every day using node-cron with restart-safe configuration.

### Email Reporting
Daily CSV reports with new leads are automatically sent to configured email recipients.

### Data Persistence
All data is saved permanently and not deleted during updates or deployments.

### Skip Trace Ready
All lead data is formatted and ready for skip-tracing services (phone, email, mailing address).

### CSV Export
Users can download leads filtered by county, lead type, date range, and status with all enrichment data included.

### Historical Backfill
Users can pull up to 90 days of historical data on demand to backfill the system.

## Success Criteria

- ✅ All 13 lead types scraping successfully
- ✅ 80%+ enrichment rate (owner name ↔ address)
- ✅ Sample CSVs generated for all lead types (last 90 days)
- ✅ Daily email reporting working
- ✅ UI matches reference implementation
- ✅ CSV export functionality working
- ✅ Deployed to Railway and accessible
- ✅ No out-of-state owners included
- ✅ Data persists across deployments

## Troubleshooting

### Scraper Failing
- Check data source URL and CAPTCHA protection
- Verify rate limiting and proxy configuration
- Check scraper API keys if using external APIs

### Enrichment Low
- Validate county record API availability
- Check data quality from sources
- Verify address parsing logic

### Email Not Sending
- Verify SMTP credentials
- Test with `/api/settings/test-email`
- Check email provider app password requirements

### Database Issues
- Check SQLite file permissions
- Ensure persistent volume is mounted on Railway
- Verify database schema initialization

### Cron Not Running
- Verify node-cron syntax
- Check Railway logs for cron execution
- Ensure server is running continuously

## Support

For issues or questions, contact the development team.

## License

Proprietary - Brad Pommering
