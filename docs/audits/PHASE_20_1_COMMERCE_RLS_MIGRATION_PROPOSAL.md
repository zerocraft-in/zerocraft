# Phase 20.1 — Commerce RLS Migration Proposal

## Status

**PROPOSED — HUMAN APPROVAL REQUIRED**

No SQL was executed.

## Core store predicate

For every store-owned row, bind the row's store_id to the caller's membership:

    exists (
      select 1 from public.store_members sm
      where sm.store_id = <row>.store_id
        and sm.auth_user_id = (select auth.uid())
    )

Role predicates must be added for writes. A store member alone is not automatically allowed to manage products, orders, payments, inventory, or members.

## Table proposals

| Table | SELECT | INSERT/UPDATE/DELETE | Parent consistency |
|---|---|---|---|
| stores | Exact store membership | Owner/admin lifecycle policy | owner_id requires an approved FK and meaning. |
| store_members | Same-store members | Owner/admin only; self-role escalation denied; final owner protected atomically | Membership cardinality must support approved multi-store semantics. |
| products | Same-store members; public active catalog only if explicitly global | Owner/manager product permission; immutable store ID | Scoped uniqueness for SKU/slug if multiple stores are supported. |
| orders | Same-store staff/manager/owner; customer self-view must include store ID | Server-only order/payment workflow or approved role permission | Add customer FK and ensure customer/store equality. |
| order_items | Through same-store parent order | Parent order authorization; do not trust client store IDs | Enforce product/store equality through composite key or trusted trigger. |
| store_customers | Same-store members; customer self-view includes store ID | Approved server/customer workflow | Scope auth/email uniqueness if multi-store customers are allowed. |
| warehouses | Same-store members | Manager/owner inventory permission | Unique code and default index must be per store. |
| inventory_movements | Same-store members | Server/inventory permission; immutable ledger policy | Product and warehouse must both belong to the same store. |
| payments | Same-store staff/manager/owner only; never public | Webhook/server-only path | Payment store_id must equal order store_id. |
| app_settings | Same-store members and exact store_id | Owner/admin only; store ID required | No NULL legacy settings after approved inventory/mapping. |

## Required policy corrections

1. Add store_id to customer-owned orders and store_customers predicates.
2. Decide whether active products are globally public; if not, remove the unscoped public policy.
3. Add WITH CHECK role and tenant predicates to every write policy.
4. Replace global auth_user_id uniqueness if a user may belong to multiple stores.
5. Add composite parent constraints or trusted constraint triggers for order items, payments, and inventory movements.
6. Make application settings require an explicit verified store ID.
7. Fix the final-owner function before granting production use.

Classification: **PROPOSED — HUMAN APPROVAL REQUIRED**. Ownership values and multi-store semantics are not inferred.
