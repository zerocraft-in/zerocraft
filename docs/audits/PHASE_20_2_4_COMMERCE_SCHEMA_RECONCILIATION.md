# ZeroCraft Admin — Phase 20.2.4 Commerce Schema Reconciliation

## Scope

This is a source-only reconciliation of Commerce migrations against the sanitized live evidence recorded in `PHASE_20_2_3_COMPUTER_USE_EXECUTION_REPORT.md`. No Supabase connection, SQL execution, migration, or browser interaction occurred in this phase.

Verified project identity: `zerocraft-commerce` / `kaadbsbcvcmcvzgbnjkz`.

## Expected Commerce schema from migrations

| Table | Defining migration | Ownership / relationship fields relevant to the approved evidence |
|---|---|---|
| `products` | `20261127000001_products.sql` | `store_id` added later |
| `orders` | `20261127000002_orders.sql` | `customer_id`; `store_id` added later |
| `order_items` | `20261127000002_orders.sql` | `order_id`, `product_id`; ownership inherited from order |
| `store_customers` | `20261127000003_customers.sql` | `auth_user_id`; `store_id` added later |
| `app_settings` | `20261128000004_store_settings.sql` | `key`; `store_id` added by `20261203000001_add_store_id_to_commerce_app_settings.sql` |
| `warehouses` | `20261128000004_store_settings.sql` | `store_id` added later |
| `store_members` | `20261128000004_store_settings.sql` | global base member fields; `store_id` added later |
| `inventory_movements` | `20261129000001_inventory_movements.sql` | `product_id`, `warehouse_id`; `store_id` added later |
| `payments` | `20261129000002_payments.sql` | `order_id`; `store_id` added later |
| `stores` | `20261201000001_add_store_id_to_tables.sql` | `owner_id`, `slug` |

The migration `20261201000001_add_store_id_to_tables.sql` creates `stores`, adds nullable `store_id` foreign keys to seven existing tables, and contains explicit updates assigning NULL rows to the default store slug. That is a material ownership decision and is not evidence that the assignment is correct. `20261203000001_add_store_id_to_commerce_app_settings.sql` adds the settings ownership column without a backfill.

## Live evidence comparison

| Evidence/query | Observed live result | Source expectation | Classification |
|---|---|---|---|
| `C-SCHEMA-01` | 7 rows: `app_settings`, `order_items`, `orders`, `products`, `store_customers`, `store_members`, `warehouses`; returned rows showed RLS enabled and not forced | 10 expected tables | **Migration not applied / history uncertain**; also possible schema drift |
| `C-OWN-01` | `products.store_id` missing | Added by `20261201000001_add_store_id_to_tables.sql` | **Missing from live schema** |
| `C-STORE-01` | `public.stores` missing | Created by `20261201000001_add_store_id_to_tables.sql` | **Missing from live schema** |
| `C-MEM-01` | `public.stores` missing | Required for store membership joins | **Missing from live schema** |
| `C-ORDER-01` | `orders.store_id` missing | Added by `20261201000001_add_store_id_to_tables.sql` | **Missing from live schema** |
| `C-PAYMENT-01` | `public.payments` missing | Created by `20261129000002_payments.sql` | **Missing from live schema** |
| `C-INVENTORY-01` | `public.inventory_movements` missing | Created by `20261129000001_inventory_movements.sql` | **Missing from live schema** |
| `C-UNIQUE-01` | Four aggregate rows, all duplicate/default counts 0 | Base products/warehouses fields exist in the seven returned tables | **PASS for this narrow aggregate check**; it does not prove store ownership |

The live set is consistent with a database that has the initial migrations through the 20261128 family but not the 20261129 inventory/payment migrations or later store migrations. This is a hypothesis, not an applied-history finding.

## Migration dependency and ordering review

1. Base products/orders/customers/settings must exist before later store-scoping migrations.
2. `20261129000001_inventory_movements.sql` depends on products and warehouses.
3. `20261129000002_payments.sql` depends on orders.
4. `20261130000001_workspace_scoped_rls.sql` references `store_members` and the later scoped relationships; its name is misleading for the Commerce model and should not be used as applied-history proof.
5. `20261201000001_add_store_id_to_tables.sql` creates `stores`, adds the `store_id` columns, and performs the default-store backfill updates. It must precede `20261201000002_commerce_rls_policies.sql`.
6. `20261202000001_store_members_security.sql` replaces member policies after store scoping.
7. `20261203000001_add_store_id_to_commerce_app_settings.sql` must precede `20261203000002_commerce_app_settings_rls.sql`.
8. The atomic owner migration `20261203000003_atomic_last_owner_protection.sql` depends on scoped store membership. Source review confirms `remove_store_member_atomic` selects into `v_target_role` without declaring it; this is a migration defect, not evidence that the migration was applied.
9. `20261204000003_store_members_rls_limit1_removal.sql` depends on the prior store member security policies.

No source file proves which migrations were applied to the live project. The exact ledger, checksum/history, and failure status are missing.

## Required human evidence

- Read-only migration ledger for `kaadbsbcvcmcvzgbnjkz`, including applied timestamps and failed/pending status.
- Read-only catalog evidence for the 10 expected tables and the eight expected `store_id`/store ownership fields.
- If the ledger says applied but objects are absent, migration failure/rollback or schema-drift investigation by the database operator.
- Explicit decisions for NULL store ownership, default-store assignments, multi-store membership, and parent-child enforcement before any backfill or RLS remediation.

## Decision

Commerce reconciliation is **PARTIALLY COMPLETE — EVIDENCE MISSING**. Source expectations and live failures are reconciled, but applied migration history and authoritative live catalog evidence are unavailable.
