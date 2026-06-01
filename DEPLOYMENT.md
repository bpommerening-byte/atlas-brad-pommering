# Atlas Deployment Guide - Brad Pommering

This guide walks through deploying the Atlas lead aggregation platform to Railway.

## Prerequisites

- GitHub repository created and pushed (https://github.com/dealshub/atlas-brad-pommering)
- Railway account (https://railway.app)
- Railway API token: `ecc9cba9-4eef-4f25-a0c8-05939baaed00`
- GitHub token: `YOUR_GITHUB_TOKEN`

## Step 1: Create Railway Project

1. Go to https://railway.app/dashboard
2. Click "New Project"
3. Select "Deploy from GitHub"
4. Connect your GitHub account
5. Select the `atlas-brad-pommering` repository
6. Click "Deploy"

## Step 2: Configure Environment Variables

In the Railway dashboard, add the following environment variables:

```bash
# Client Configuration
CLIENT_NAME=Brad Pommering
CLIENT_EMAIL=brad@example.com
CLIENT_COUNTIES=[{"name":"Dane","state":"WI"},{"name":"Rock","state":"WI"},{"name":"Door","state":"WI"}]

# SMTP Configuration (for email reporting)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@atlaslead.com
EMAIL_RECIPIENTS=brad@example.com

# Skip Trace API (optional)
SKIP_TRACE_KEY=your-skip-trace-api-key

# Server Configuration
PORT=5000
NODE_ENV=production

# Database
DATABASE_URL=/data/atlas.db
```

## Step 3: Configure Build Settings

1. In Railway project settings, set:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Port**: 5000

2. Add a **Volume** for data persistence:
   - Mount path: `/app/data`
   - This ensures SQLite database persists across deployments

## Step 4: Deploy

1. Railway will automatically build and deploy when you push to GitHub
2. Monitor the deployment in the Railway dashboard
3. Once deployed, you'll get a public URL (e.g., `atlas-brad-pommering.up.railway.app`)

## Step 5: Initialize Database

After deployment:

1. SSH into the Railway container (or use the terminal in Railway dashboard)
2. Run: `npm run db:init`
3. This creates the SQLite schema

## Step 6: Verify Deployment

1. Visit your Railway URL in a browser
2. You should see the Atlas dashboard
3. Test the API endpoints:
   - `GET /api/config` - Should return client configuration
   - `GET /api/stats` - Should return dashboard stats
   - `POST /api/scrape` - Trigger a manual scrape

## Step 7: Configure Cron Jobs

The daily scrape at 6 AM EST is configured in the Node.js server using node-cron. It will run automatically once the server is deployed.

To verify cron is working:
1. Check Railway logs for "Daily scrape scheduled for 6 AM EST"
2. Monitor the scrape status in the dashboard

## Troubleshooting

### Database Not Persisting
- Ensure the volume is mounted at `/app/data`
- Check Railway volume settings
- Verify `DATABASE_URL=/data/atlas.db` is set

### Scraper Failing
- Check Railway logs for error messages
- Verify data sources are accessible
- Check for CAPTCHA protection on county websites

### Email Not Sending
- Verify SMTP credentials in environment variables
- Test with `/api/settings/test-email` endpoint
- Check Gmail app password requirements

### Build Failing
- Ensure all dependencies are in `package.json`
- Check Node.js version compatibility (18+)
- Review build logs in Railway dashboard

## Updating the Deployment

1. Make changes locally
2. Commit and push to GitHub
3. Railway will automatically rebuild and redeploy
4. Data persists across deployments due to volume mount

## Monitoring

Monitor your deployment through:
- Railway dashboard (logs, metrics, deployments)
- Atlas dashboard (`/api/stats`)
- Scrape status (`/api/scrape/status`)
- Email reports (daily at 6 AM EST)

## Support

For issues or questions about the deployment, check:
1. Railway documentation: https://docs.railway.app
2. Application logs in Railway dashboard
3. Troubleshooting section above
