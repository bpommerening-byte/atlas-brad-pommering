# Atlas Quick Start - Brad Pommering

## 🚀 Deploy in 5 Minutes

### Prerequisites
- GitHub token: `YOUR_GITHUB_TOKEN`
- Railway token: `ecc9cba9-4eef-4f25-a0c8-05939baaed00`
- Gmail account for email reports (or other SMTP)

### Step 1: Create GitHub Repository
```bash
# Create new repo at https://github.com/dealshub/atlas-brad-pommering
# Then push code:
cd /home/ubuntu/atlas-brad-pommering
git push https://YOUR_GITHUB_TOKEN@github.com/dealshub/atlas-brad-pommering.git master
```

### Step 2: Create Railway Project
1. Visit https://railway.app/dashboard
2. Click "New Project" → "Deploy from GitHub"
3. Select `atlas-brad-pommering`
4. Click "Deploy"

### Step 3: Configure Environment (5 min)
In Railway dashboard, set these variables:

```
CLIENT_NAME=Brad Pommering
CLIENT_EMAIL=brad@example.com
CLIENT_COUNTIES=[{"name":"Dane","state":"WI"},{"name":"Rock","state":"WI"},{"name":"Door","state":"WI"}]
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@atlaslead.com
EMAIL_RECIPIENTS=brad@example.com
PORT=5000
NODE_ENV=production
DATABASE_URL=/data/atlas.db
```

### Step 4: Configure Build & Volume (2 min)
- Build Command: `npm run build`
- Start Command: `npm start`
- Port: 5000
- Add Volume: Mount `/app/data` for SQLite

### Step 5: Deploy & Initialize (1 min)
1. Railway auto-deploys on push
2. Once deployed, initialize DB via Railway terminal:
   ```bash
   npm run db:init
   ```
3. Visit your Railway URL (e.g., `atlas-brad-pommering.up.railway.app`)

### ✅ Done! Dashboard is live

## 📊 What You Get

- **Dashboard** with stats by lead type and county
- **Leads Table** with search, filter, and export
- **Daily Scraping** at 6 AM EST (all 13 lead types)
- **Email Reports** with new leads
- **Historical Backfill** (1-90 days)
- **Skip Trace Integration** (phone, email, mailing)
- **CSV Export** with all filters

## 🔗 API Endpoints

```bash
# Get config
curl https://atlas-brad-pommering.up.railway.app/api/config

# Get stats
curl https://atlas-brad-pommering.up.railway.app/api/stats

# Trigger manual scrape
curl -X POST https://atlas-brad-pommering.up.railway.app/api/scrape

# Export CSV
curl https://atlas-brad-pommering.up.railway.app/api/leads/export > leads.csv

# Test email
curl -X POST https://atlas-brad-pommering.up.railway.app/api/settings/test-email
```

## 📞 Support

- Check Railway logs for errors
- See SETUP.md for detailed instructions
- See DEPLOYMENT.md for troubleshooting
- See README.md for full documentation

---

**Counties**: Dane, Rock, Door (Wisconsin)  
**Lead Types**: 13 (Pre-Foreclosure, Tax Delinquent, Probate, Sheriff Sale, FSBO, Obituary, Code Violation, Divorce, Fire Damage, Water Shut-off, Eviction, Vacant, Foreclosure)  
**Status**: Ready to Deploy
