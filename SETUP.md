# Atlas Setup Instructions - Brad Pommering

Complete setup guide for the Atlas lead aggregation platform for Brad Pommering covering Dane, Rock, and Door counties in Wisconsin.

## Project Overview

**Client**: Brad Pommering  
**Counties**: Dane, Rock, Door (Wisconsin)  
**Lead Types**: 13 (Pre-Foreclosure, Tax Delinquent, Probate, Sheriff Sale, FSBO, Obituary, Code Violation, Divorce, Fire Damage, Water Shut-off, Eviction, Vacant, Foreclosure)  
**Scrape Schedule**: Daily at 6 AM EST  
**Email Reports**: Daily CSV with new leads  
**Data Retention**: Permanent (90+ days available for backfill)

## Local Development Setup

### Prerequisites

- Node.js 18+ ([Download](https://nodejs.org/))
- npm or pnpm
- Git
- SQLite3 (included with most systems)

### Installation

```bash
# Clone the repository
git clone https://github.com/dealshub/atlas-brad-pommering.git
cd atlas-brad-pommering

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit environment variables
nano .env
```

### Environment Variables

Update `.env` with your configuration:

```bash
# Client Configuration
CLIENT_NAME=Brad Pommering
CLIENT_EMAIL=brad@example.com
CLIENT_COUNTIES=[{"name":"Dane","state":"WI"},{"name":"Rock","state":"WI"},{"name":"Door","state":"WI"}]

# SMTP Configuration (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@atlaslead.com
EMAIL_RECIPIENTS=brad@example.com

# Skip Trace API (optional)
SKIP_TRACE_KEY=your-skip-trace-api-key

# Server
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL=./data/atlas.db
```

### Initialize Database

```bash
npm run db:init
```

This creates the SQLite database schema with tables for leads, settings, and scrape runs.

### Start Development Server

```bash
# Start both frontend and backend
npm run dev

# Or start individually:
npm run server:dev    # Backend only (port 5000)
npm run client:dev    # Frontend only (port 5173)
```

Visit `http://localhost:5173` to access the dashboard.

## Production Deployment to Railway

### Step 1: Create GitHub Repository

The code is ready to push to GitHub. Use the provided token to authenticate:

```bash
git remote add origin https://github.com/dealshub/atlas-brad-pommering.git
git push -u origin master
```

**GitHub Token**: `YOUR_GITHUB_TOKEN`

### Step 2: Create Railway Project

1. Go to [Railway Dashboard](https://railway.app/dashboard)
2. Click "New Project"
3. Select "Deploy from GitHub"
4. Authorize and select `atlas-brad-pommering` repository
5. Click "Deploy"

**Railway Token**: `ecc9cba9-4eef-4f25-a0c8-05939baaed00`

### Step 3: Configure Environment Variables

In Railway project settings, add all variables from `.env.example`:

| Variable | Value | Notes |
|----------|-------|-------|
| CLIENT_NAME | Brad Pommering | Display name |
| CLIENT_EMAIL | brad@example.com | Client email |
| CLIENT_COUNTIES | [{"name":"Dane","state":"WI"},{"name":"Rock","state":"WI"},{"name":"Door","state":"WI"}] | JSON array |
| SMTP_HOST | smtp.gmail.com | Email server |
| SMTP_PORT | 587 | Standard TLS port |
| SMTP_USER | your-email@gmail.com | Gmail address |
| SMTP_PASS | your-app-password | Gmail app password |
| SMTP_FROM | noreply@atlaslead.com | From address |
| EMAIL_RECIPIENTS | brad@example.com | Daily report recipients |
| SKIP_TRACE_KEY | your-api-key | Skip trace service |
| PORT | 5000 | Server port |
| NODE_ENV | production | Environment |
| DATABASE_URL | /data/atlas.db | Database path |

### Step 4: Configure Build & Deploy

In Railway project settings:

**Build**:
- Build command: `npm run build`
- Start command: `npm start`

**Service**:
- Port: 5000
- Restart policy: Always

**Volumes**:
- Add volume mount: `/app/data` (for SQLite persistence)

### Step 5: Deploy

1. Railway will automatically build and deploy on push
2. Monitor logs in Railway dashboard
3. Once deployed, get your public URL (e.g., `atlas-brad-pommering.up.railway.app`)

### Step 6: Initialize Database

After first deployment:

```bash
# Via Railway terminal or SSH
npm run db:init
```

Or trigger via API:
```bash
curl -X POST https://atlas-brad-pommering.up.railway.app/api/scrape
```

## Testing the Deployment

### Health Checks

```bash
# Get client config
curl https://atlas-brad-pommering.up.railway.app/api/config

# Get dashboard stats
curl https://atlas-brad-pommering.up.railway.app/api/stats

# Get scrape status
curl https://atlas-brad-pommering.up.railway.app/api/scrape/status
```

### Manual Scrape

```bash
# Trigger manual scrape
curl -X POST https://atlas-brad-pommering.up.railway.app/api/scrape

# Check progress
curl https://atlas-brad-pommering.up.railway.app/api/scrape/status
```

### Email Test

```bash
# Send test email
curl -X POST https://atlas-brad-pommering.up.railway.app/api/settings/test-email
```

## Daily Operations

### Automatic Daily Scrape

- **Time**: 6 AM EST (5 AM CST)
- **Frequency**: Every day
- **Counties**: Dane, Rock, Door
- **Lead Types**: All 13 types
- **Email Report**: Sent to EMAIL_RECIPIENTS

The scrape is configured via node-cron and runs automatically. No manual intervention needed.

### Manual Scrape

Trigger anytime via dashboard or API:

```bash
curl -X POST https://atlas-brad-pommering.up.railway.app/api/scrape
```

### Historical Backfill

Pull 1-90 days of historical data:

```bash
curl -X POST https://atlas-brad-pommering.up.railway.app/api/scrape/historical \
  -H "Content-Type: application/json" \
  -d '{"days": 30}'
```

### CSV Export

Download leads with filters:

```bash
# All leads
curl https://atlas-brad-pommering.up.railway.app/api/leads/export > leads.csv

# Filtered by county
curl 'https://atlas-brad-pommering.up.railway.app/api/leads/export?county=Dane' > dane-leads.csv

# Filtered by type and status
curl 'https://atlas-brad-pommering.up.railway.app/api/leads/export?lead_type=Pre-Foreclosure&status=new' > preforeclosure.csv
```

## Monitoring & Troubleshooting

### Check Logs

In Railway dashboard:
1. Select project
2. Click "Logs" tab
3. View real-time logs

### Common Issues

**Database Not Persisting**
- Verify volume mount: `/app/data`
- Check Railway volumes settings
- Ensure `DATABASE_URL=/data/atlas.db`

**Scraper Failing**
- Check Railway logs for errors
- Verify data sources are accessible
- Test with manual scrape endpoint

**Email Not Sending**
- Verify SMTP credentials
- Test with `/api/settings/test-email`
- Check Gmail app password requirements
- Verify EMAIL_RECIPIENTS is set

**Build Failing**
- Check Node.js version (18+)
- Review build logs in Railway
- Ensure all dependencies in package.json

### Performance Optimization

- Scrapes run at 6 AM EST to avoid peak hours
- Enrichment processes in batches of 10
- Database queries use indexes on county, lead_type, date, status
- Cron jobs are restart-safe

## Maintenance

### Updates

1. Make code changes locally
2. Commit and push to GitHub
3. Railway automatically rebuilds and redeploys
4. Data persists across deployments

### Backups

- SQLite database stored in Railway volume
- Daily email reports provide CSV backups
- Historical data available for 90+ days

### Scaling

For higher volume:
- Increase scraper batch sizes
- Add additional scraper instances
- Implement caching layer
- Consider database optimization

## Support

For issues or questions:

1. Check Railway logs
2. Review troubleshooting section above
3. Test API endpoints
4. Check data source availability
5. Verify environment variables

## Next Steps

1. **Set up GitHub repository** with provided token
2. **Create Railway project** and connect GitHub
3. **Configure environment variables** in Railway
4. **Deploy** and verify
5. **Test** all endpoints
6. **Monitor** daily scrapes and email reports

## File Structure

```
atlas-brad-pommering/
├── server/
│   ├── index.ts              # Express server & API endpoints
│   ├── config.ts             # Configuration for counties
│   ├── db.ts                 # Database utilities
│   ├── enrichment.ts         # Lead enrichment layer
│   └── scrapers/
│       ├── base.ts           # Base scraper utilities
│       └── wisconsin.ts      # Wisconsin county scrapers
├── src/
│   ├── App.tsx               # React app
│   ├── main.tsx              # React entry point
│   ├── index.css             # Global styles
│   └── pages/
│       ├── Dashboard.tsx      # Dashboard page
│       ├── LeadsTable.tsx     # Leads table
│       ├── LeadDetail.tsx     # Lead detail view
│       ├── Settings.tsx       # Settings page
│       ├── ScrapeStatus.tsx   # Scrape status
│       └── HistoricalBackfill.tsx  # Historical backfill
├── scripts/
│   └── init-db.js            # Database initialization
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
├── vite.config.ts            # Vite config
├── tailwind.config.js        # Tailwind config
├── Dockerfile                # Docker build
├── nixpacks.toml             # Railway build config
├── railway.json              # Railway settings
├── .env.example              # Environment template
├── README.md                 # Project readme
├── SETUP.md                  # This file
└── DEPLOYMENT.md             # Deployment guide
```

## Success Criteria

✅ All 13 lead types scraping successfully  
✅ 80%+ enrichment rate (owner name ↔ address)  
✅ Sample CSVs generated for all lead types  
✅ Daily email reporting working  
✅ UI matches reference implementation  
✅ CSV export functionality working  
✅ Deployed to Railway and accessible  
✅ No out-of-state owners included  
✅ Data persists across deployments  

---

**Last Updated**: May 31, 2026  
**Version**: 1.0.0  
**Client**: Brad Pommering  
**Counties**: Dane, Rock, Door (WI)
