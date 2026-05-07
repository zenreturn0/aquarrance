# MySQL to PostgreSQL Migration Guide for Aquarrance

## Overview

This guide walks you through migrating your Aquarrance database from MySQL to PostgreSQL on Render.com. PostgreSQL offers better performance and reliability for this application.

## Prerequisites

- Local MySQL database with your current data (or a dump file)
- PostgreSQL installed locally (optional, but recommended for testing)
- Render.com account
- Node.js and npm installed

## Step 1: Export Your MySQL Database

Export your current MySQL database as a dump file:

```bash
cd "C:\Users\Admin\Downloads\Aquarrance working web folder-20260325T003644Z-3-001 (2)\Aquarrance working web folder-20260325T003644Z-3-001\Aquarrance working web folder"

# Export MySQL database
mysqldump -u root -p aquarrance_db > aquarrance_mysql_backup.sql
# When prompted, enter your MySQL root password
```

Save this file somewhere safe as a backup.

## Step 2: Convert MySQL Dump to PostgreSQL Format

Use the conversion script to transform the MySQL dump:

```bash
node aqua/convert_mysql_to_postgres.js aquarrance_mysql_backup.sql > aquarrance_postgres_converted.sql
```

This script handles:
- ✓ AUTO_INCREMENT → SERIAL
- ✓ Backticks (`) → Double quotes (")
- ✓ ENUM types → PostgreSQL ENUM
- ✓ TIMESTAMP handling
- ✓ Removes MySQL-specific syntax (ENGINE, CHARSET, etc.)

## Step 3: Test Conversion Locally (Optional but Recommended)

### Option A: Using PostgreSQL Locally

If you have PostgreSQL installed:

```bash
# Create a test database
createdb aquarrance_test

# Import the converted SQL
psql aquarrance_test < aquarrance_postgres_converted.sql

# Verify tables were created
psql aquarrance_test -c "\dt"
```

### Option B: Review the Converted File

Open `aquarrance_postgres_converted.sql` and check:
- [ ] CREATE TABLE statements look correct
- [ ] No MySQL-specific syntax remains
- [ ] All foreign keys are present
- [ ] ENUM types are properly defined at the top

## Step 4: Create PostgreSQL Database on Render

1. Go to **https://render.com** → Dashboard
2. Click **+ New** → **PostgreSQL**
3. Configure:
   - **Name**: `aquarrance-db`
   - **Database Name**: `aquarrance_db`
   - **User**: `aquarrance_user`
   - **Region**: Your preferred region
4. Click **Create Database**
5. Wait 2-3 minutes for provisioning
6. Save the connection details:
   ```
   Host: <internal-url>
   Port: 5432
   Database: aquarrance_db
   User: aquarrance_user
   Password: <shown once>
   ```

## Step 5: Import Data into Render PostgreSQL

### Option A: Using psql from Terminal (Recommended)

```bash
# Set your connection details
$host = "<your-render-host>"
$user = "aquarrance_user"
$db = "aquarrance_db"

# First, create the schema
psql -h $host -U $user -d $db -f aqua/init_postgres.sql

# Then import your converted data
psql -h $host -U $user -d $db -f aquarrance_postgres_converted.sql
```

### Option B: Using Render Console

1. Go to your PostgreSQL database in Render
2. Click **Connect** → **PSQL**
3. Paste the entire contents of `aquarrance_postgres_converted.sql`
4. Run the query

## Step 6: Update Application Code

### Update Database Connection

Check [aqua/server.js](aqua/server.js) and ensure it connects to PostgreSQL:

```javascript
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
```

### Update Environment Variables

In Render Web Service settings, add:

```
DATABASE_URL=postgresql://aquarrance_user:PASSWORD@HOST:5432/aquarrance_db
DB_HOST=<render-host>
DB_PORT=5432
DB_USER=aquarrance_user
DB_PASSWORD=<your-password>
DB_NAME=aquarrance_db
NODE_ENV=production
```

## Step 7: Verify Migration

1. Restart your Render Web Service
2. Test API endpoints:
   ```bash
   curl https://aquarrance-api.onrender.com/health
   ```
3. Check application logs for any database errors
4. Verify data integrity by testing key features

## Troubleshooting

### Connection Refused
- Verify you're using the **Internal Database URL** (not public)
- Check that port is `5432`
- Ensure database user has proper permissions

### Import Failed
- Check for syntax errors in `aquarrance_postgres_converted.sql`
- Run conversion script again with fresh MySQL dump
- Review Render PostgreSQL logs

### Data Not Showing Up
- Verify you ran `init_postgres.sql` first
- Check that user/password are correct in Environment Variables
- Ensure the import completed without errors

### Application Won't Start
- Check Render logs: Dashboard → Web Service → Logs
- Verify `DATABASE_URL` or individual DB variables are set
- Test connection locally: `psql -h HOST -U USER -d DB`

## Rollback Plan

If something goes wrong:

1. Keep your original MySQL database running
2. Revert Render environment variables to point to MySQL
3. Delete the problematic PostgreSQL database on Render
4. Create a new PostgreSQL database and retry

## Performance Tips

PostgreSQL vs MySQL improvements:
- ✓ Better support for complex queries
- ✓ JSONB for future data flexibility
- ✓ Superior transaction handling
- ✓ Better indexing capabilities

## Next Steps

After successful migration:
- [ ] Backup your old MySQL database
- [ ] Update team documentation
- [ ] Monitor Render logs for 24-48 hours
- [ ] Delete MySQL database if no longer needed (saves costs)
- [ ] Update [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md) with final details

## References

- [Render PostgreSQL Docs](https://render.com/docs/databases)
- [PostgreSQL vs MySQL](https://www.postgresql.org/about/advantages/)
- [Node.js PostgreSQL Driver](https://node-postgres.com/)
