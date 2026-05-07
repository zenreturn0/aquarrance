# PostgreSQL Migration Checklist

**Timeline**: ~30-45 minutes total  
**Difficulty**: Medium  
**Risk**: Low (can rollback to MySQL if needed)

---

## Pre-Migration (5 minutes)

- [ ] Backup your current MySQL database
  ```bash
  mysqldump -u root -p aquarrance_db > aquarrance_backup_$(date +%Y%m%d).sql
  ```

- [ ] Save Render credentials in a secure location

---

## Migration (20-30 minutes)

### 1. Export & Convert Data (10 minutes)

```bash
# Terminal - From project root directory
cd "C:\Users\Admin\Downloads\Aquarrance working web folder-20260325T003644Z-3-001 (2)\Aquarrance working web folder-20260325T003644Z-3-001\Aquarrance working web folder"

# Export current MySQL data
mysqldump -u root -p aquarrance_db > aquarrance_mysql_backup.sql

# Convert to PostgreSQL syntax
node aqua/convert_mysql_to_postgres.js aquarrance_mysql_backup.sql > aquarrance_postgres_converted.sql
```

- [ ] MySQL dump created: `aquarrance_mysql_backup.sql`
- [ ] PostgreSQL converted: `aquarrance_postgres_converted.sql`
- [ ] Verify converted file looks correct (no MySQL-specific syntax)

### 2. Create Render Database (5 minutes)

- [ ] Go to https://render.com/dashboard
- [ ] Click **+ New** → **PostgreSQL**
- [ ] Configure:
  - Name: `aquarrance-db`
  - Database: `aquarrance_db`
  - User: `aquarrance_user`
  - Region: (your choice)
- [ ] Click **Create**
- [ ] **Copy and save connection details** (shown once!)
  - Host: `_____________`
  - Port: `5432`
  - User: `aquarrance_user`
  - Password: `_____________`

### 3. Import Schema & Data (5 minutes)

```bash
# From terminal
$host = "your-render-host"
$user = "aquarrance_user"
$db = "aquarrance_db"

# Create base schema
psql -h $host -U $user -d $db -f aqua/init_postgres.sql

# Import your data
psql -h $host -U $user -d $db -f aquarrance_postgres_converted.sql

# You'll be prompted for password - enter the one from Render
```

- [ ] Schema created successfully
- [ ] Data imported without errors

---

## Post-Migration (5-10 minutes)

### 1. Update Render Web Service (5 minutes)

In Render Dashboard → Web Service → Environment:

```
DATABASE_URL=postgresql://aquarrance_user:PASSWORD@HOST:5432/aquarrance_db
DB_HOST=<render-host>
DB_PORT=5432
DB_USER=aquarrance_user
DB_PASSWORD=<password>
DB_NAME=aquarrance_db
NODE_ENV=production
```

- [ ] Environment variables saved

### 2. Restart & Verify (5 minutes)

- [ ] Web Service restarted
- [ ] Test health endpoint: `https://aquarrance-api.onrender.com/health`
- [ ] Check logs for errors: Dashboard → Logs
- [ ] Test main features (login, create aquarium, etc.)
- [ ] Verify data appears correctly

---

## Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| `Connection refused` | Use Internal URL (not public), verify port 5432 |
| `Permission denied` | Check username/password in Environment Variables |
| `Schema doesn't exist` | Run `init_postgres.sql` before data import |
| `Import failed` | Check `aquarrance_postgres_converted.sql` for syntax errors |
| `App won't start` | Check Web Service logs, verify DATABASE_URL format |

---

## Files Created/Modified

✓ `aqua/convert_mysql_to_postgres.js` - Conversion script  
✓ `RENDER_DEPLOYMENT.md` - Updated for PostgreSQL  
✓ `MYSQL_TO_POSTGRES_MIGRATION.md` - Detailed migration guide  
✓ `POSTGRES_MIGRATION_CHECKLIST.md` - This file  

---

## Rollback Plan (If Needed)

```bash
# Revert to MySQL in Render environment variables
DB_HOST=<old-mysql-host>
DB_USER=root
DB_PASSWORD=<old-password>
DB_NAME=aquarrance_db

# Delete PostgreSQL database from Render Dashboard
# Restart Web Service
```

---

## Next Steps

1. Follow the steps in this checklist
2. Reference [MYSQL_TO_POSTGRES_MIGRATION.md](MYSQL_TO_POSTGRES_MIGRATION.md) for detailed explanations
3. Monitor application for 24 hours
4. Delete old MySQL database if everything works

**Questions?** Check [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md) for deployment docs.
