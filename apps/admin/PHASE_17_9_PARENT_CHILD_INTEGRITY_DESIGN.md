# ZEROCRAFT ADMIN — PHASE 17.9 PARENT-CHILD TENANT INTEGRITY DESIGN

## Executive Summary

This document reviews parent-child ownership integrity across Commerce tables and designs possible database constraints. No schema changes are implemented in this phase. All recommendations are forward-only and require data migration before implementation.

## 1. Parent-Child Relationship Review

### 1.1 Relationship Inventory

| Parent Table | Child Table | FK Column | Both Have store_id? | Schema-Level Consistent? |
|-------------|-------------|-----------|---------------------|--------------------------|
| orders | order_items | order_items.order_id → orders.id | Yes | Yes |
| orders | payments | payments.order_id → orders.id | Yes | Yes |
| products | inventory_movements | inventory_movements.product_id → products.id | Yes | Yes |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Yes | Yes |
| stores | store_members | store_members.store_id → stores.id | Yes | Yes |

### 1.2 Schema-Level Integrity Assessment

All parent-child relationships in Commerce share `store_id` columns at both parent and child levels after migration `20261201000001_add_store_id_to_tables.sql`. This means the schema is designed to support store-scoped access control at every level.

However, **schema-level consistency does not guarantee data-level integrity**. If the default-store backfill incorrectly assigns a parent record to the wrong store, child records would inherit the same incorrect `store_id`, maintaining referential integrity but with incorrect tenant ownership.

---

## 2. Composite Foreign Key Design

### 2.1 Possible Composite FK Constraints

To enforce database-level same-store ownership, composite foreign keys can be added:

| Parent Table | Child Table | Composite FK on Child | Required Unique Parent Key | Existing FK Compatibility |
|-------------|-------------|----------------------|---------------------------|--------------------------|
| orders | order_items | (order_id, store_id) | orders(store_id, id) | order_items.order_id → orders.id exists |
| orders | payments | (order_id, store_id) | orders(store_id, id) | payments.order_id → orders.id exists |
| products | inventory_movements | (product_id, store_id) | products(store_id, id) | inventory_movements.product_id → products.id exists |
| warehouses | inventory_movements | (warehouse_id, store_id) | warehouses(store_id, id) | inventory_movements.warehouse_id → warehouses.id exists |
| stores | store_members | (store_id, ...) | stores(store_id) | store_members.store_id → stores.id exists (already) |

### 2.2 Constraint Design Details

#### 2.2.1 orders → order_items

**Current FK:**
```sql
FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE
```

**Proposed Composite FK:**
```sql
FOREIGN KEY (order_id, store_id) REFERENCES public.orders(id, store_id)
```

**Required Unique Constraint on Parent:**
```sql
CREATE UNIQUE INDEX orders_id_store_id_idx ON public.orders (id, store_id);
```

**Existing NULL Handling:** order_items.order_id is NOT NULL, orders.id is NOT NULL. Both store_id columns are nullable. If order.store_id is NULL, the composite FK would not match any parent row, and the child row would be rejected on INSERT/UPDATE.

**Required Pre-Migration Checks:**
1. Verify all order_items rows have a matching orders row with the same store_id
2. Verify no order_items rows have a NULL store_id where orders.store_id is NOT NULL
3. Create unique index on orders(id, store_id)

**Rollout Order:**
1. Add unique index on orders(id, store_id)
2. Add composite FK on order_items(order_id, store_id) REFERENCES orders(id, store_id)

#### 2.2.2 orders → payments

**Current FK:**
```sql
FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL
```

**Proposed Composite FK:**
```sql
FOREIGN KEY (order_id, store_id) REFERENCES public.orders(id, store_id)
```

**Required Unique Constraint on Parent:** Same as above — orders(id, store_id)

**Existing NULL Handling:** payments.order_id is nullable. If payments.order_id is NULL, the composite FK is satisfied (NULL matches nothing). If payments.store_id is NULL but orders.store_id is NOT NULL, the composite FK would not match.

**Required Pre-Migration Checks:**
1. Verify all payments rows with non-NULL order_id have a matching orders row with the same store_id
2. Create unique index on orders(id, store_id)

**Rollout Order:**
1. Add unique index on orders(id, store_id)
2. Add composite FK on payments(order_id, store_id) REFERENCES orders(id, store_id)

#### 2.2.3 products → inventory_movements

**Current FK:**
```sql
FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL
```

**Proposed Composite FK:**
```sql
FOREIGN KEY (product_id, store_id) REFERENCES public.products(id, store_id)
```

**Required Unique Constraint on Parent:**
```sql
CREATE UNIQUE INDEX products_id_store_id_idx ON public.products (id, store_id);
```

**Existing NULL Handling:** inventory_movements.product_id is nullable. If product_id is NULL, the composite FK is satisfied. If product.store_id is NULL but inventory_movements.store_id is NOT NULL, the composite FK would not match.

**Required Pre-Migration Checks:**
1. Verify all inventory_movements rows with non-NULL product_id have a matching products row with the same store_id
2. Create unique index on products(id, store_id)

**Rollout Order:**
1. Add unique index on products(id, store_id)
2. Add composite FK on inventory_movements(product_id, store_id) REFERENCES products(id, store_id)

#### 2.2.4 warehouses → inventory_movements

**Current FK:**
```sql
FOREIGN KEY (warehouse_id) REFERENCES public.warehouses(id) ON DELETE SET NULL
```

**Proposed Composite FK:**
```sql
FOREIGN KEY (warehouse_id, store_id) REFERENCES public.warehouses(id, store_id)
```

**Required Unique Constraint on Parent:**
```sql
CREATE UNIQUE INDEX warehouses_id_store_id_idx ON public.warehouses (id, store_id);
```

**Existing NULL Handling:** inventory_movements.warehouse_id is nullable. If warehouse_id is NULL, the composite FK is satisfied. If warehouses.store_id is NULL but inventory_movements.store_id is NOT NULL, the composite FK would not match.

**Required Pre-Migration Checks:**
1. Verify all inventory_movements rows with non-NULL warehouse_id have a matching warehouses row with the same store_id
2. Create unique index on warehouses(id, store_id)

**Rollout Order:**
1. Add unique index on warehouses(id, store_id)
2. Add composite FK on inventory_movements(warehouse_id, store_id) REFERENCES warehouses(id, store_id)

#### 2.2.5 stores → store_members

**Current FK:**
```sql
FOREIGN KEY (store_id) REFERENCES public.stores(id) ON DELETE SET NULL
```

**Proposed Composite FK:** Not needed — stores.id is already unique (PK), and store_members.store_id references stores.id. Adding store_id to the composite key would not add value since stores.id is already unique.

**Existing NULL Handling:** store_members.store_id is nullable. If store_id is NULL, the FK is satisfied.

**Required Pre-Migration Checks:** None beyond existing FK validation.

**Rollout Order:** No changes needed.

---

## 3. Data-Level Integrity Risks

### 3.1 Default-Store Backfill Risk

Migration `20261201000001_add_store_id_to_tables.sql` backfills ALL existing commerce rows to the default store (slug='store'). This means:

1. All existing orders, products, warehouses, etc. have store_id = default_store_id
2. If the business actually had multiple stores before this migration, the backfill incorrectly assigns all records to one store
3. Composite FKs would not detect this error — they would only enforce that child and parent have the same store_id

**Mitigation:** Manual review of existing records is required before applying composite FKs.

### 3.2 NULL store_id Handling

After migration, all existing commerce rows have store_id set to the default store. New rows may have store_id = NULL if not explicitly set. Composite FKs with nullable store_id columns:

- If child.store_id is NULL and parent.store_id is NOT NULL → FK violated (no match)
- If child.store_id is NULL and parent.store_id is NULL → FK satisfied (NULL matches nothing)
- If child.store_id is NOT NULL and parent.store_id is NULL → FK violated (no match)

**Recommendation:** Application code must always set store_id explicitly when creating records.

---

## 4. Recommended Constraint Rollout Plan

### Phase 1: Data Audit (Pre-Migration)
1. Count records per store_id per table
2. Identify records with NULL store_id
3. Verify default-store backfill assumption against business context
4. Manually assign correct store_id to any misassigned records

### Phase 2: Add Unique Indexes
```sql
CREATE UNIQUE INDEX orders_id_store_id_idx ON public.orders (id, store_id);
CREATE UNIQUE INDEX products_id_store_id_idx ON public.products (id, store_id);
CREATE UNIQUE INDEX warehouses_id_store_id_idx ON public.warehouses (id, store_id);
```

### Phase 3: Add Composite FKs
```sql
-- orders → order_items
ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_order_id_store_id_fkey
  FOREIGN KEY (order_id, store_id) REFERENCES public.orders (id, store_id);

-- orders → payments
ALTER TABLE public.payments
  ADD CONSTRAINT payments_order_id_store_id_fkey
  FOREIGN KEY (order_id, store_id) REFERENCES public.orders (id, store_id);

-- products → inventory_movements
ALTER TABLE public.inventory_movements
  ADD CONSTRAINT inventory_movements_product_id_store_id_fkey
  FOREIGN KEY (product_id, store_id) REFERENCES public.products (id, store_id);

-- warehouses → inventory_movements
ALTER TABLE public.inventory_movements
  ADD CONSTRAINT inventory_movements_warehouse_id_store_id_fkey
  FOREIGN KEY (warehouse_id, store_id) REFERENCES public.warehouses (id, store_id);
```

### Phase 4: Application-Level Validation
1. All server actions must set store_id explicitly when creating child records
2. All reads must filter by store_id
3. Cross-store access must be rejected at the application layer

---

## 5. Constraints Not Implemented in This Phase

No schema changes are made in Phase 17.9. The following constraints are recommended but NOT implemented:

| Constraint | Reason for Deferral |
|------------|--------------------|
| order_items(order_id, store_id) → orders(id, store_id) | Requires data migration and unique index creation first |
| payments(order_id, store_id) → orders(id, store_id) | Requires data migration and unique index creation first |
| inventory_movements(product_id, store_id) → products(id, store_id) | Requires data migration and unique index creation first |
| inventory_movements(warehouse_id, store_id) → warehouses(id, store_id) | Requires data migration and unique index creation first |

---

## 6. Conclusion

- **Schema-level parent-child integrity is consistent** — all relationships share store_id columns
- **Data-level integrity depends on the default-store backfill** — unverified assumption
- **Composite FKs are recommended but not implemented** — require manual data review first
- **Application-level validation remains the primary enforcement mechanism**
