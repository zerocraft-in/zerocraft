# ZeroCraft Admin — Phase 20.2.1 Read-Only Evidence Queries

## Safety

These scripts are prepared for manual review only. They have not been executed. Every statement is a SELECT statement or a SELECT-based CTE. They contain no INSERT, UPDATE, DELETE, ALTER, DROP, TRUNCATE, migration call, RPC call, or function invocation. Do not combine them with write statements.

Run the Platform section only in the verified Platform Supabase project and the Commerce section only in the verified Commerce Supabase project. Capture aggregate results and redact identifiers before sharing.

## Platform evidence

### Platform schema/RLS inventory

    select
      n.nspname as schema_name,
      c.relname as table_name,
      c.relrowsecurity as rls_enabled,
      c.relforcerowsecurity as rls_forced
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname in (
        'profiles','workspaces','workspace_members','clients','blog_posts',
        'support_tickets','project_templates','invoices','app_settings',
        'audit_logs','notifications','media'
      )
    order by c.relname;

### NULL workspace ownership counts

    select 'clients' as table_name, count(*) as null_workspace_count from public.clients where workspace_id is null
    union all select 'blog_posts', count(*) from public.blog_posts where workspace_id is null
    union all select 'support_tickets', count(*) from public.support_tickets where workspace_id is null
    union all select 'project_templates', count(*) from public.project_templates where workspace_id is null
    union all select 'invoices', count(*) from public.invoices where workspace_id is null
    union all select 'app_settings', count(*) from public.app_settings where workspace_id is null
    union all select 'audit_logs', count(*) from public.audit_logs where workspace_id is null
    union all select 'notifications', count(*) from public.notifications where workspace_id is null
    union all select 'media', count(*) from public.media where workspace_id is null
    order by table_name;

### Workspace and membership relationships

    select
      w.slug,
      w.kind,
      count(wm.id) as membership_count,
      count(*) filter (where wm.role = 'owner') as owner_count,
      count(*) filter (where wm.role in ('admin','editor')) as manager_count,
      count(*) filter (where wm.role = 'viewer') as viewer_count,
      count(*) filter (where wm.profile_id is null) as missing_profile_count
    from public.workspaces w
    left join public.workspace_members wm on wm.workspace_id = w.id
    group by w.id, w.slug, w.kind
    order by w.slug;

### Creator/author/assignment evidence

    select 'clients' as table_name,
      count(*) as total_count,
      count(*) filter (where created_by is null) as null_creator_count,
      count(*) filter (where created_by is not null and p.id is null) as missing_profile_creator_count
    from public.clients c
    left join public.profiles p on p.id = c.created_by
    union all
    select 'invoices', count(*),
      count(*) filter (where created_by is null),
      count(*) filter (where created_by is not null and p.id is null)
    from public.invoices i
    left join public.profiles p on p.id = i.created_by
    union all
    select 'blog_posts', count(*),
      count(*) filter (where author_id is null),
      count(*) filter (where author_id is not null and p.id is null)
    from public.blog_posts b
    left join public.profiles p on p.id = b.author_id
    union all
    select 'support_tickets', count(*),
      count(*) filter (where assigned_to is null),
      count(*) filter (where assigned_to is not null and p.id is null)
    from public.support_tickets s
    left join public.profiles p on p.id = s.assigned_to
    order by table_name;

### Platform parent/workspace consistency

    select 'support_ticket_client_workspace_mismatch' as check_name, count(*) as issue_count
    from public.support_tickets t
    join public.clients c on c.id = t.client_id
    where t.workspace_id is not null
      and c.workspace_id is not null
      and t.workspace_id <> c.workspace_id
    union all
    select 'invoice_client_workspace_mismatch', count(*)
    from public.invoices i
    join public.clients c on c.id = i.client_id
    where i.workspace_id is not null
      and c.workspace_id is not null
      and i.workspace_id <> c.workspace_id;

### Project-template ambiguity summary

    select
      status,
      count(*) as row_count,
      count(*) filter (where workspace_id is null) as null_workspace_count,
      count(*) filter (where workspace_id is not null) as assigned_workspace_count
    from public.project_templates
    group by status
    order by status;

### Row-level mapping candidates

Do not run row-level queries unless aggregate results show a mapping decision is required and the authorized operator has approved the exact columns. If needed, inspect IDs locally in the SQL Editor and share only a separately redacted identifier plus the ownership evidence category. Do not share full IDs, names, slugs, descriptions, URLs, email addresses, or content. A row sample is not ownership proof.

## Commerce evidence

### Commerce schema/RLS inventory

    select
      n.nspname as schema_name,
      c.relname as table_name,
      c.relrowsecurity as rls_enabled,
      c.relforcerowsecurity as rls_forced
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname in (
        'stores','store_members','products','orders','order_items',
        'store_customers','warehouses','app_settings',
        'inventory_movements','payments'
      )
    order by c.relname;

### NULL store ownership counts

    select 'products' as table_name, count(*) as null_store_count from public.products where store_id is null
    union all select 'orders', count(*) from public.orders where store_id is null
    union all select 'store_customers', count(*) from public.store_customers where store_id is null
    union all select 'warehouses', count(*) from public.warehouses where store_id is null
    union all select 'store_members', count(*) from public.store_members where store_id is null
    union all select 'inventory_movements', count(*) from public.inventory_movements where store_id is null
    union all select 'payments', count(*) from public.payments where store_id is null
    union all select 'app_settings', count(*) from public.app_settings where store_id is null
    order by table_name;

### Store/default assignment summary

    select
      s.slug,
      count(distinct p.id) as product_count,
      count(distinct o.id) as order_count,
      count(distinct sc.id) as customer_count,
      count(distinct sm.id) as member_count,
      count(distinct w.id) as warehouse_count
    from public.stores s
    left join public.products p on p.store_id = s.id
    left join public.orders o on o.store_id = s.id
    left join public.store_customers sc on sc.store_id = s.id
    left join public.store_members sm on sm.store_id = s.id
    left join public.warehouses w on w.store_id = s.id
    group by s.id, s.slug
    order by s.slug;

### Store membership relationships

    select
      s.slug,
      count(sm.id) as membership_count,
      count(*) filter (where sm.role = 'owner') as owner_count,
      count(*) filter (where sm.role = 'admin') as admin_count,
      count(*) filter (where sm.role in ('editor','viewer')) as staff_count,
      count(*) filter (where sm.auth_user_id is null) as missing_auth_user_count
    from public.stores s
    left join public.store_members sm on sm.store_id = s.id
    group by s.id, s.slug
    order by s.slug;

### Order/order-item consistency

    select 'order_items_missing_order' as check_name, count(*) as issue_count
    from public.order_items oi
    left join public.orders o on o.id = oi.order_id
    where o.id is null
    union all
    select 'order_items_product_store_mismatch', count(*)
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    join public.products p on p.id = oi.product_id
    where o.store_id is not null
      and p.store_id is not null
      and o.store_id <> p.store_id
    union all
    select 'orders_customer_store_mismatch', count(*)
    from public.orders o
    join public.store_customers c on c.id = o.customer_id
    where o.store_id is not null
      and c.store_id is not null
      and o.store_id <> c.store_id;

### Payment/order consistency

    select
      count(*) as payment_order_mismatch_count
    from public.payments p
    join public.orders o on o.id = p.order_id
    where p.store_id is not null
      and o.store_id is not null
      and p.store_id <> o.store_id;

### Inventory movement consistency

    select 'movement_product_store_mismatch' as check_name, count(*) as issue_count
    from public.inventory_movements m
    join public.products p on p.id = m.product_id
    where m.store_id is not null
      and p.store_id is not null
      and m.store_id <> p.store_id
    union all
    select 'movement_warehouse_store_mismatch', count(*)
    from public.inventory_movements m
    join public.warehouses w on w.id = m.warehouse_id
    where m.store_id is not null
      and w.store_id is not null
      and m.store_id <> w.store_id;

### Scoped uniqueness and default-warehouse evidence

    select 'product_slug_duplicates_global' as check_name, count(*) as duplicate_group_count
    from (
      select slug from public.products group by slug having count(*) > 1
    ) q
    union all
    select 'product_sku_duplicates_global', count(*)
    from (
      select sku from public.products where sku is not null group by sku having count(*) > 1
    ) q
    union all
    select 'warehouse_code_duplicates_global', count(*)
    from (
      select code from public.warehouses group by code having count(*) > 1
    ) q
    union all
    select 'default_warehouse_count', count(*)
    from public.warehouses
    where is_default;

## Static safety review

These scripts intentionally do not reference customer names/emails, auth emails, payment provider IDs, raw payment responses, addresses, notes, product descriptions, or order contents. Counts and redacted IDs are not ownership decisions. The operator must review the scripts before manual execution.
