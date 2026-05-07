# Data Isolation Fix: New User Signup Workflow

## Problem
When a new user signed up as a superadmin, they were seeing existing data (aquariums, tasks, etc.) instead of starting with a clean/empty account.

## Root Cause
The `setup_database.sql` file contained hardcoded test data that was being inserted every time the database was initialized. When new superadmins signed up, they could inherit this test data if database IDs matched.

## Solution
Test data has been **removed from `setup_database.sql`**. Now:

1. **Database setup** (`setup_database.sql`) - Creates ONLY empty tables, NO test data
2. **New user signup** - Superadmins start with completely empty accounts (zero aquariums, tasks, reports)
3. **Test data** - Available in separate `seed_test_data.sql` for development/testing only

---

## How to Use

### Production/Clean Database Setup
```bash
# 1. Reset database (drop all tables)
mysql -u root aquarrance_db < /path/to/reset.sql  # Create this if needed

# 2. Initialize database schema (empty tables only)
mysql -u root aquarrance_db < setup_database.sql

# 3. Start the server and create accounts via signup
npm run dev
```

New users will have:
- ✅ Empty aquariums list
- ✅ Empty tasks list  
- ✅ Empty reports list
- ✅ Clean dashboard

### Development/Testing with Test Data
```bash
# 1. Setup database (creates empty schema)
mysql -u root aquarrance_db < setup_database.sql

# 2. Seed test data (optional, for manual testing)
mysql -u root aquarrance_db < seed_test_data.sql

# 3. Now you have test accounts:
#    - boss@aquarrance.com / password123
#    - lucas@aquarrance.com / password123
#    - And test aquariums, tasks, etc.
```

---

## Data Isolation Logic

### Current Implementation
When a superadmin logs in, they only see:
```javascript
// /api/aquariums endpoint
if (userRole === 'superadmin') {
  query += ' AND created_by_superadmin = ?';  // Only their aquariums
}
```

When an admin/staff member logs in:
```javascript
if (userRole === 'admin') {
  query += ' AND aquarium_id IN (
    SELECT aquarium_id FROM admin_aquariums WHERE admin_id = ?
  )';  // Only assigned aquariums
}
```

### Result: Data Isolation Guaranteed
- **Superadmin A** sees only aquariums they created
- **Superadmin B** sees only aquariums they created  
- **Staff Member** sees only aquariums they were assigned to
- **New Signup** starts with zero data → empty dashboard

---

## Testing Data Isolation

### Test Case 1: New Superadmin Signup (CLEAN START)
```
1. Delete database: mysql -u root -e "DROP DATABASE aquarrance_db"
2. Create database: mysql -u root -e "CREATE DATABASE aquarrance_db"
3. Setup schema: mysql -u root aquarrance_db < setup_database.sql
4. Signup new superadmin: email=test@example.com, password=test123
5. Login with new account
6. Check dashboard → Should be EMPTY (no aquariums, no tasks)
✅ PASS: Dashboard is empty
```

### Test Case 2: Multiple Superadmins Don't See Each Other's Data
```
1. Setup database (clean schema)
2. Signup: Superadmin A (alice@example.com)
3. Signup: Superadmin B (bob@example.com)
4. Superadmin A creates Aquarium 1
5. Login as Superadmin B → Cannot see Aquarium 1
6. Login as Superadmin A → Can see Aquarium 1
✅ PASS: Data is isolated per superadmin
```

### Test Case 3: Staff Members See Only Assigned Aquariums
```
1. Login as Superadmin A
2. Create Aquarium 1, Aquarium 2
3. Create Staff Member: john@example.com
4. Assign john to Aquarium 1 only
5. Login as john → Sees only Aquarium 1
6. john cannot access Aquarium 2 endpoint
✅ PASS: Staff isolation working
```

---

## Files Changed

| File | Change | Reason |
|------|--------|--------|
| `setup_database.sql` | Removed test data INSERTs | Prevents test data from polluting new user accounts |
| `seed_test_data.sql` | NEW - Created | Provides optional test data for development |

---

## Deployment Checklist

Before deploying to production:

- [ ] Confirm `setup_database.sql` has NO INSERT statements (only table definitions)
- [ ] Test new user signup → empty dashboard  
- [ ] Test existing users still see their data
- [ ] Delete `seed_test_data.sql` from production or ensure it's never run
- [ ] Monitor audit trail to verify user isolation is working
- [ ] Update development documentation with proper setup steps

---

## FAQ

**Q: How do I add test data if I need it for development?**  
A: Run `mysql -u root aquarrance_db < seed_test_data.sql` after setup. This creates test accounts and aquariums.

**Q: What if I accidentally ran the test data on production?**  
A: Those test accounts will still follow data isolation rules. Delete them manually:
```sql
DELETE FROM superadmins WHERE email = 'boss@aquarrance.com';
DELETE FROM admins WHERE email = 'john@aquarrance.com';
-- Then delete associated data (aquariums, tasks, etc.)
```

**Q: Will existing users lose their data?**  
A: No, this fix only affects NEW signups. Existing data is not touched.

**Q: Can I re-enable test data permanently?**  
A: Not recommended. Instead, document test accounts in a separate seed file that's run manually.
