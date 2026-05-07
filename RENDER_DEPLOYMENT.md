# Render.com Deployment Guide for Aquarrance

## Prerequisites
- GitHub account (with your code pushed)
- Render.com account (free at https://render.com)
- Credit card for Render (required but won't charge unless you exceed free tier)

## Step 1: Push Your Code to GitHub

```powershell
cd "C:\Users\Admin\Downloads\Aquarrance working web folder-20260325T003644Z-3-001 (2)\Aquarrance working web folder-20260325T003644Z-3-001\Aquarrance working web folder"

# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit for Render deployment"

# Push to GitHub (replace with your repo)
git remote add origin https://github.com/YOUR_USERNAME/aquarrance.git
git branch -M main
git push -u origin main
```

## Step 2: Create MySQL Database on Render

1. Go to **https://render.com** and sign in
2. Click **+ New** → **MySQL**
3. Fill in:
   - **Name**: `aquarrance-db`
   - **Database Name**: `aquarrance_db`
   - **MySQL Version**: `8.0`
4. Click **Create Database**
5. Wait 2-3 minutes for creation
6. Copy these credentials:
   - **Host** (Internal Database URL)
   - **Database Name**: `aquarrance_db`
   - **Root User** (username)
   - **Root Password**

## Step 3: Deploy Node.js Backend

1. On Render, click **+ New** → **Web Service**
2. Select your GitHub repository
3. Fill in:
   - **Name**: `aquarrance-api`
   - **Environment**: `Node`
   - **Region**: Choose closest to you
   - **Build Command**: `npm install && cd aqua && npm install`
   - **Start Command**: `cd aqua && node server.js`
4. Click **Advanced** and add **Environment Variables**:
   ```
   DB_HOST=<paste Internal Database URL from Step 2>
   DB_USER=root
   DB_PASSWORD=<paste Root Password from Step 2>
   DB_NAME=aquarrance_db
   NODE_ENV=production
   ```
5. Click **Create Web Service**
6. Wait for deployment (5-10 minutes)

## Step 4: Initialize Database Schema

1. In Render dashboard, go to your MySQL database
2. Click **Connect** → **PSQL** (or use MySQL Workbench locally)
3. Run your database setup scripts:
   - Open `aqua/database.sql`
   - Execute the SQL to create tables
   - Or use your migration scripts: `aqua/setup_database.sql`

```bash
# From terminal with access to your database:
mysql -h <your_db_host> -u root -p aquarrance_db < aqua/database.sql
```

## Step 5: Verify Deployment

1. Open your Render Web Service URL (should be like: `https://aquarrance-api.onrender.com`)
2. Test health endpoint: `https://aquarrance-api.onrender.com/health`
3. You should see: `{"status":"Server is running","port":3001,"timestamp":"..."}`

## Step 6: Update Frontend API Calls (If Needed)

If your React frontend makes API calls, update them to use your Render URL:

In your React components, change:
```javascript
// FROM:
fetch('http://localhost:3001/api/...')

// TO:
fetch('https://aquarrance-api.onrender.com/api/...')
```

Or better, use an environment variable:
```javascript
const API_URL = process.env.REACT_APP_API_URL || 'https://aquarrance-api.onrender.com';
fetch(`${API_URL}/api/...`)
```

## Useful Commands

### View logs:
```bash
# In Render dashboard → Web Service → Logs
# Auto-refreshes to show real-time logs
```

### Restart service:
```bash
# In Render dashboard → Web Service → Settings → Restart Service
```

### Update environment variables:
1. Go to Web Service → Environment
2. Edit and save
3. Service auto-restarts

## Troubleshooting

### Database connection fails
- [ ] Check DB credentials in Environment Variables are correct
- [ ] Ensure MySQL database is running on Render
- [ ] Verify `DB_HOST` is the **Internal Database URL**, not Public URL

### App won't start
- [ ] Check logs in Render dashboard
- [ ] Verify `npm install` succeeded
- [ ] Ensure database.sql was executed

### PORT 3001 error
- Render assigns `PORT` automatically. Your code already uses `process.env.PORT` ✓

## Free Tier Limits

- **Web Service**: 750 hours/month (always on = ~31 days, so you get 1 free instance)
- **MySQL Database**: Always running (free tier available)
- After free hours: ~$0.10/hour per web service

## Costs Estimation

- 1 Web Service + 1 MySQL Database = **Free tier** (up to limits)
- After: ~$7-15/month for small hobby project

---

**Need help?** Check Render docs: https://render.com/docs
