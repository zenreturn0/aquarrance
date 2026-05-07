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

## Step 2: Create PostgreSQL Database on Render

1. Go to **https://render.com** and sign in
2. Click **+ New** → **PostgreSQL**
3. Fill in:
   - **Name**: `aquarrance-db`
   - **Database Name**: `aquarrance_db`
   - **User**: `aquarrance_user` (or any username you prefer)
   - **Region**: Choose closest to you
4. Click **Create Database**
5. Wait 2-3 minutes for creation
6. Copy these credentials:
   - **Host** (Internal Database URL)
   - **Database Name**: `aquarrance_db`
   - **User** (username)
   - **Password**
   - **Port**: `5432` (default PostgreSQL port)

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
   DATABASE_URL=postgresql://aquarrance_user:PASSWORD@HOST:5432/aquarrance_db
   DB_HOST=<paste Internal Database URL from Step 2>
   DB_PORT=5432
   DB_USER=aquarrance_user
   DB_PASSWORD=<paste Password from Step 2>
   DB_NAME=aquarrance_db
   NODE_ENV=production
   ```
   Or simply use the `DATABASE_URL` format for PostgreSQL.
5. Click **Create Web Service**
6. Wait for deployment (5-10 minutes)

## Step 4: Initialize Database Schema

1. In Render dashboard, go to your PostgreSQL database
2. Click **Connect** → **PSQL** to get connection string
3. Run your database setup scripts locally or via Render console:

```bash
# Option 1: Use psql command line
psql postgresql://aquarrance_user:PASSWORD@HOST:5432/aquarrance_db < aqua/init_postgres.sql

# Option 2: From terminal with Render database access
psql -h <your_db_host> -U aquarrance_user -d aquarrance_db -f aqua/init_postgres.sql
# When prompted, enter your PostgreSQL password
```

### Converting Existing Data (If migrating from MySQL)

If you have existing MySQL data, use the conversion script:

```bash
# 1. Export your MySQL database
mysqldump -u root -p aquarrance_db > aquarrance_backup.sql

# 2. Convert MySQL syntax to PostgreSQL
node aqua/convert_mysql_to_postgres.js aquarrance_backup.sql > aquarrance_postgres.sql

# 3. Import into PostgreSQL
psql -h <your_db_host> -U aquarrance_user -d aquarrance_db -f aquarrance_postgres.sql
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
- [ ] Ensure PostgreSQL database is running on Render
- [ ] Verify `DB_HOST` is the **Internal Database URL**, not Public URL
- [ ] Check that `DB_PORT=5432` (PostgreSQL default port)

### App won't start
- [ ] Check logs in Render dashboard
- [ ] Verify `npm install` succeeded
- [ ] Ensure `init_postgres.sql` was executed successfully
- [ ] Check that database credentials in Environment Variables are correct

### PORT 3001 error
- Render assigns `PORT` automatically. Your code already uses `process.env.PORT` ✓

## Free Tier Limits

- **Web Service**: 750 hours/month (always on = ~31 days, so you get 1 free instance)
- **PostgreSQL Database**: 90 days free after creation, then $15/month minimum
- After free hours: ~$0.10/hour per web service

## Costs Estimation

- **1 Web Service + 1 PostgreSQL Database**:
  - First 90 days: $0 (free tier)
  - After 90 days: ~$15/month (database) + $0 (web service stays free)
  - Example: ~$15/month for small hobby project

**Note**: Render's PostgreSQL is more cost-effective than MySQL for this use case.

---

**Need help?** Check Render docs: https://render.com/docs
