# 🚀 Aquarrance Deployment Checklist

## Pre-Deployment
- [ ] All code committed and pushed to GitHub
- [ ] `.env.example` created with all required variables
- [ ] `Procfile` configured with correct start command
- [ ] `.nvmrc` specifies Node version
- [ ] `server.js` updated to use environment variables for database

## Render.com Deployment Steps

### 1️⃣ Create GitHub Repository
- [ ] Push your code to GitHub
- [ ] Make sure repository is **public** or connected to Render

### 2️⃣ Create MySQL Database (2-3 minutes)
- [ ] Go to https://render.com → New → MySQL
- [ ] Name: `aquarrance-db`
- [ ] Database: `aquarrance_db`
- [ ] **Copy and save**: Host, User, Password
- [ ] ⏱️ Wait for database to be ready

### 3️⃣ Deploy Web Service (5-10 minutes)
- [ ] Render → New → Web Service
- [ ] Select your GitHub repo
- [ ] Name: `aquarrance-api`
- [ ] Build Command: `npm install && cd aqua && npm install`
- [ ] Start Command: `cd aqua && node server.js`
- [ ] Add Environment Variables:
  ```
  DB_HOST = [from database]
  DB_USER = root
  DB_PASSWORD = [from database]
  DB_NAME = aquarrance_db
  NODE_ENV = production
  ```
- [ ] Click "Create Web Service"
- [ ] ⏱️ Wait for deployment to complete

### 4️⃣ Initialize Database
- [ ] Connect to your MySQL database on Render
- [ ] Run `aqua/database.sql` to create tables
- [ ] Or run `aqua/setup_database.sql`

### 5️⃣ Verify Everything Works
- [ ] Visit your Render Web Service URL
- [ ] Test: `https://YOUR_SERVICE.onrender.com/health`
- [ ] Should return: `{"status":"Server is running",...}`
- [ ] Test an API endpoint: `https://YOUR_SERVICE.onrender.com/api/sensors`

### 6️⃣ Update Frontend (if needed)
- [ ] Replace `localhost:3001` with your Render API URL
- [ ] Test all API calls work

## ✅ Deployment Complete!

Your app is live at: **https://YOUR_SERVICE_NAME.onrender.com**

### Ongoing Maintenance
- View logs: Render → Web Service → Logs
- Restart service: Render → Settings → Restart
- Update vars: Render → Environment (auto-restarts)
- Database management: Render → Database → Connect

---

**Questions?** See `RENDER_DEPLOYMENT.md` for detailed instructions.
