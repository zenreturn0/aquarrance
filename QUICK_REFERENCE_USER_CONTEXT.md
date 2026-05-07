# Quick Reference: User Context in API Calls

## ⚠️ CRITICAL: Always Pass User Context

Every API call that fetches user-specific data MUST include `userId` and `userRole` parameters.

---

## Required Parameters by Endpoint

### Backend Query Parameters (Required)

| Endpoint | Required Params | What It Does |
|----------|---|---|
| `/api/aquariums` | `userId`, `userRole` | Return user's aquariums |
| `/api/sensors/latest` | `userId`, `userRole`, `aquarium_id` | Return sensor data (validates access) |
| `/api/analytics/readings` | `userId`, `userRole`, `aquarium_id` | Return analytics (validates access) |
| `/api/maintenance/tasks` | `userId`, `role` | Return user's tasks |

### Frontend Function Signatures (Updated)

```javascript
// ✅ Correct - Includes user context
fetchAquariums(includeInactive, user)
fetchLatestSensorData(aquariumId, user)
fetchMaintenanceTasks(user)

// ❌ WRONG - Missing user context
fetchAquariums() // No user param!
fetchLatestSensorData(aquariumId) // No user param!
fetchMaintenanceTasks() // No user param!
```

---

## How to Update an API Call

### Before (Data Leakage Vulnerable ❌)
```javascript
const response = await fetch(`/api/sensors/latest?aquarium_id=${aquariumId}`);
```

### After (Secure ✅)
```javascript
let url = `/api/sensors/latest?aquarium_id=${encodeURIComponent(aquariumId)}`;
if (user && user.id) {
  url += `&userId=${encodeURIComponent(user.id)}&userRole=${encodeURIComponent(user.role || 'admin')}`;
}
const response = await fetch(url);
```

---

## User Object Structure

```javascript
{
  id: 5,                    // Admin ID or Superadmin ID
  role: 'admin',            // 'admin' or 'superadmin'
  name: 'John Doe',
  email: 'john@example.com'
}
```

---

## Backend Authorization Check Pattern

Every protected endpoint should follow this pattern:

```javascript
app.get('/api/some-endpoint', async (req, res) => {
  const { userId, userRole, aquariumId } = req.query;
  
  // 1️⃣ Validate parameters exist
  if (!userId || !userRole) {
    return res.status(403).json({ 
      ok: false, 
      message: 'Unauthorized - userId and userRole required' 
    });
  }
  
  // 2️⃣ Validate user has permission to resource
  const hasAccess = await userCanAccessAquarium(conn, userId, userRole, aquariumId);
  if (!hasAccess) {
    return res.status(403).json({ 
      ok: false, 
      message: 'Unauthorized - no access to this resource' 
    });
  }
  
  // 3️⃣ Safe to return user-specific data
  // ... fetch and return data ...
});
```

---

## Common Mistakes to Avoid

❌ **WRONG:**
```javascript
// Missing user context entirely
fetch('/api/aquariums')

// Only checking role, not user ID
fetch(`/api/sensors/latest?aquarium_id=${id}&role=${role}`)

// Passing userId but not validating user owns the resource
fetch(`/api/sensors/latest?aquarium_id=${id}&userId=${userId}`)  // No access check!
```

✅ **RIGHT:**
```javascript
// Pass both userId and userRole
let url = `/api/aquariums?userId=${user.id}&userRole=${user.role}`;
fetch(url);

// Include aquariumId AND user context
let url = `/api/sensors/latest?aquarium_id=${aquariumId}&userId=${user.id}&userRole=${user.role}`;
fetch(url);

// Backend validates user actually owns the aquarium
const hasAccess = await userCanAccessAquarium(conn, userId, userRole, aquariumId);
if (!hasAccess) return res.status(403).json(...);
```

---

## Testing User Context

### Test 1: Missing Parameters
```javascript
// Should return 403
fetch('/api/aquariums')
fetch('/api/sensors/latest?aquarium_id=1')
fetch('/api/maintenance/tasks')
```

### Test 2: Cross-User Access
```javascript
// Logged in as User A (id=1)
fetch(`/api/sensors/latest?aquarium_id=999&userId=2&userRole=admin`)
// Should return 403 (User 2 doesn't own aquarium 999)
```

### Test 3: New User Data Isolation
```
1. Create User X
2. Login as User X
3. Check /api/aquariums → Should be EMPTY
4. Check /api/maintenance/tasks → Should be EMPTY
5. Check /api/sensors/latest for any aquarium → Should get 403
```

---

## Deployment Checklist

Before deploying these changes:

- [ ] All frontend API calls pass user context
- [ ] Backend endpoints return 403 for missing parameters
- [ ] Backend validates user owns/can access resources
- [ ] Test new user signup → empty dashboard
- [ ] Test existing users still see their data
- [ ] Test cross-user access attempts → blocked
- [ ] Monitor logs for authorization failures

---

## Contact / Questions

If you're adding a new endpoint that accesses user data:
1. Require `userId` and `userRole` parameters
2. Validate using `userCanAccessAquarium()` helper
3. Always return 403 for unauthorized access
4. Test with multiple users to ensure isolation

See `DATA_ISOLATION_FIXES.md` for complete details.
