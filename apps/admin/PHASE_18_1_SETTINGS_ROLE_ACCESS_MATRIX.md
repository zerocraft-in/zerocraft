# ZEROCRAFT ADMIN — PHASE 18.1 SETTINGS ROLE ACCESS MATRIX

## Executive Summary

This document defines role-based access control for all settings across Platform and Commerce databases. It separates read, create, update, and delete permissions by role (Owner, Manager, Staff) and setting category.

## 1. Role Definitions

| Role | Description | Typical Assignment |
|------|-------------|-------------------|
| Owner | Full control including billing and deletion | Workspace owner |
| Manager | Manage members and every setting | Workspace manager |
| Staff | Read-only and operational access | Workspace staff member |

---

## 2. Platform Settings Access Matrix

### 2.1 Platform Settings Keys

| Setting Key | Workspace | Sensitivity | Description |
|-------------|-----------|-------------|-------------|
| studio.general | Studio | No | Studio workspace general settings |
| studio.branding | Studio | No | Studio branding settings |
| studio.integrations | Studio | No — key IDs only | Studio integration key IDs (not secrets) |
| store.general | Store | No | Store general settings |
| store.inventory | Store | No | Store inventory settings |
| store.payments | Store | No | Payment method configuration text |
| store.shipping | Store | No | Store shipping settings |
| store.integrations | Store | No — key IDs only | Store integration key IDs (not secrets) |
| account.notifications.<userId> | Personal | No | User notification preferences |

### 2.2 Platform Settings Access Matrix

| Role | studio.general | studio.branding | studio.integrations | store.general | store.inventory | store.payments | store.shipping | store.integrations | account.notifications.<ownId> |
|------|---------------|----------------|-------------------|---------------|-----------------|----------------|----------------|----------------|------------------------------|
| Owner | R/W/D | R/W/D | R/W/D | R | R | R | R | R | R/W/D (own only) |
| Manager | R | R | R | R | R | R | R | R | R/W/D (own only) |
| Staff | R | R | R | R | R | R | R | R | R/W/D (own only) |

**Notes:**
- Owner has full read/write/delete on all workspace settings they are a member of
- Manager has read-only on all settings in their workspace
- Staff has read-only on all settings in their workspace
- All users can read/write/delete their own notification preferences
- No role can access settings from another workspace

---

## 3. Commerce Settings Access Matrix

### 3.1 Commerce Settings Keys

| Setting Key | Store | Sensitivity | Description |
|-------------|-------|-------------|-------------|
| store.general | Store | No | Store general settings |
| store.inventory | Store | No | Store inventory settings |
| store.payments | Store | No | Payment method configuration text |
| store.shipping | Store | No | Store shipping settings |
| store.integrations | Store | No — key IDs only | Store integration key IDs (not secrets) |

### 3.2 Commerce Settings Access Matrix

| Role | store.general | store.inventory | store.payments | store.shipping | store.integrations |
|------|---------------|-----------------|----------------|----------------|-------------------|
| Owner | R/W/D | R/W/D | R/W/D | R/W/D | R/W/D |
| Manager | R | R | R | R | R |
| Staff | R | R | R | R | R |

---

## 4. Access Control Rules

### 4.1 Platform Settings

| Operation | Required Role | Required Condition |
|-----------|---------------|-------------------|
| Read workspace settings | Any authenticated member of workspace | Must be a member of the workspace containing the setting |
| Write workspace settings | Owner | Must be an owner of the workspace containing the setting |
| Delete workspace settings | Owner | Must be an owner of the workspace containing the setting |
| Read own notification preferences | Any authenticated user | Must match `auth.uid()` in key |
| Write own notification preferences | Any authenticated user | Must match `auth.uid()` in key |
| Delete own notification preferences | Any authenticated user | Must match `auth.uid()` in key |

**Key rule:** `key = 'account.notifications.' || auth.uid()::text` — A user can only access their own notification preferences.

### 4.2 Commerce Settings

| Operation | Required Role | Required Condition |
|-----------|---------------|-------------------|
| Read store settings | Any authenticated member of store | Must be a member of the store |
| Write store settings | Owner | Must be an owner of the store |
| Delete store settings | Owner | Must be an owner of the store |

**Key rule:** `store_id IS NOT NULL` AND `store_id` must match caller's store membership.

---

## 5. Integration Credential Access Boundaries

### 5.1 Platform Integrations

| Setting Key | Contains | Sensitivity | Required Role |
|-------------|----------|-------------|---------------|
| studio.integrations | `ga4MeasurementId`, `metaPixelId`, `whatsappPhoneNumberId`, `razorpayKeyId` | No — key IDs only | Owner |

### 5.2 Commerce Integrations

| Setting Key | Contains | Sensitivity | Required Role |
|-------------|----------|-------------|---------------|
| store.integrations | `razorpayKeyId`, `stripePublishableKey`, `whatsappPhoneNumberId` | No — key IDs and publishable keys only | Owner |

**Finding:** No payment-provider private keys or access tokens are stored in `app_settings`. Integration settings contain only non-secret identifiers (key IDs and publishable keys).

---

## 6. Role-Based Access Summary

### 6.1 Owner

| Capability | Platform Settings | Commerce Settings | Notification Preferences |
|------------|-------------------|-------------------|-------------------------|
| Read all workspace settings | ✅ | ✅ | ✅ (own only) |
| Write workspace settings | ✅ | ✅ | ✅ (own only) |
| Delete workspace settings | ✅ | ✅ | ✅ (own only) |
| Read other workspace settings | ❌ | ❌ | ❌ |
| Write other workspace settings | ❌ | ❌ | ❌ |

### 6.2 Manager

| Capability | Platform Settings | Commerce Settings | Notification Preferences |
|------------|-------------------|-------------------|-------------------------|
| Read all workspace settings | ✅ | ✅ | ✅ (own only) |
| Write workspace settings | ❌ | ❌ | ✅ (own only) |
| Delete workspace settings | ❌ | ❌ | ✅ (own only) |
| Read other workspace settings | ❌ | ❌ | ❌ |

### 6.3 Staff

| Capability | Platform Settings | Commerce Settings | Notification Preferences |
|------------|-------------------|-------------------|-------------------------|
| Read all workspace settings | ✅ | ✅ | ✅ (own only) |
| Write workspace settings | ❌ | ❌ | ✅ (own only) |
| Delete workspace settings | ❌ | ❌ | ✅ (own only) |
| Read other workspace settings | ❌ | ❌ | ❌ |

---

## 7. Cross-Workspace Access Prevention

| Scenario | Result | Enforced By |
|----------|--------|-------------|
| Studio member reads Store settings | DENIED | RLS policy (`workspace_id IS NOT NULL` AND workspace membership) |
| Store member reads Studio settings | DENIED | RLS policy (`workspace_id IS NOT NULL` AND workspace membership) |
| Studio member writes Studio settings (not owner) | DENIED | RLS policy (ALL — owner/admin only) |
| Staff writes Studio settings | DENIED | RLS policy (ALL — owner/admin only) |
| User reads another user's notification preferences | DENIED | RLS policy (`key = 'account.notifications.' || auth.uid()::text`) |
| User writes another user's notification preferences | DENIED | RLS policy (`key = 'account.notifications.' || auth.uid()::text`) |

---

## 8. Conclusion

The settings access model is secure:
- No secret values are stored in `app_settings`
- All settings writes require appropriate role-based authorization
- Notification preferences are correctly user-scoped
- Cross-workspace access is prevented by RLS policies
- Integration settings contain only non-secret identifiers

**Database-level verification:** NOT performed (no database access). All findings are based on static source inspection of migration files and application code.
