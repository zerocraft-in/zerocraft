-- Store-scoped public catalog RPC.
-- Raw products remain private to authenticated store members. This endpoint
-- intentionally exposes only public catalog fields for one requested store.
begin;

create or replace function public.list_public_products(p_store_id uuid)
returns table (
  id uuid,
  name text,
  slug text,
  description text,
  price_paise integer,
  compare_at_price_paise integer,
  images text[],
  category text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.name,
    p.slug,
    p.description,
    p.price_paise,
    p.compare_at_price_paise,
    p.images,
    p.category
  from public.products p
  where p.store_id = p_store_id
    and p.status = 'active';
$$;

revoke all on function public.list_public_products(uuid) from public;
grant execute on function public.list_public_products(uuid) to anon, authenticated, service_role;

commit;
