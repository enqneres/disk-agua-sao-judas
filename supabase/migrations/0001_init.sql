-- =====================================================================
-- Disk Água SaaS — schema inicial (multi-loja) com RLS e trial
-- Rode no Supabase: SQL Editor > New query > colar tudo > Run
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name text not null check (char_length(name) between 2 and 80),
  business_name text not null check (char_length(business_name) between 2 and 80),
  tagline text not null default 'Água gelada na sua porta!',
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  whatsapp_display text not null,
  instagram text,
  pix_key text not null default '',
  pix_recipient text not null default '',
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0 and delivery_fee <= 200),
  estimated_minutes text not null default '30–45 min',
  status_mode text not null default 'open' check (status_mode in ('open','closed')),
  -- Trial / plano (somente o servidor altera; ver trigger abaixo)
  plan text not null default 'trial' check (plan in ('trial','active','blocked')),
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  trial_order_limit integer not null default 100,
  orders_count integer not null default 0,
  utm jsonb,
  created_at timestamptz not null default now()
);

create table public.store_members (
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','staff')),
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);
create index store_members_user_idx on public.store_members(user_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  volume text not null default '20 Litros',
  price numeric(10,2) not null check (price >= 0 and price <= 10000),
  vasilhame_price numeric(10,2) not null default 0 check (vasilhame_price >= 0 and vasilhame_price <= 10000),
  description text not null default '',
  badge text,
  image_url text not null default '/images/galao-ouro-branco.jpg',
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index products_store_idx on public.products(store_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  code integer not null,
  public_token text not null unique default encode(gen_random_bytes(18), 'hex'),
  status text not null default 'novo'
    check (status in ('novo','preparando','em_entrega','entregue','cancelado')),
  items jsonb not null,
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  customer_name text not null,
  customer_phone text not null,
  street text not null,
  number text not null,
  neighborhood text not null,
  reference text,
  payment_method text not null check (payment_method in ('pix','dinheiro','cartao_debito','cartao_credito')),
  change_for numeric(10,2),
  notes text,
  scheduled_for text,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, code)
);
create index orders_store_created_idx on public.orders(store_id, created_at desc);
create index orders_phone_idx on public.orders(store_id, customer_phone, created_at desc);

-- ---------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------
create or replace function public.is_store_member(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.store_members m
    where m.store_id = sid and m.user_id = (select auth.uid())
  );
$$;

-- O dono NÃO pode alterar campos de plano/trial (só service_role).
create or replace function public.guard_store_billing_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.plan is distinct from old.plan
       or new.trial_ends_at is distinct from old.trial_ends_at
       or new.trial_order_limit is distinct from old.trial_order_limit
       or new.orders_count is distinct from old.orders_count
       or new.slug is distinct from old.slug
       or new.utm is distinct from old.utm then
      raise exception 'campo protegido';
    end if;
  end if;
  return new;
end;
$$;
create trigger stores_guard_billing
  before update on public.stores
  for each row execute function public.guard_store_billing_fields();

-- O dono só pode mudar o STATUS do pedido (não valores nem dados do cliente).
create or replace function public.guard_order_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('app.bypass_guard', true), '') <> '1' then
    if to_jsonb(new) - 'status' - 'updated_at'
       is distinct from to_jsonb(old) - 'status' - 'updated_at' then
      raise exception 'apenas o status do pedido pode ser alterado';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
create trigger orders_guard
  before update on public.orders
  for each row execute function public.guard_order_fields();

-- ---------------------------------------------------------------------
-- RLS (ativada em TODAS as tabelas)
-- ---------------------------------------------------------------------
alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- stores: membro lê e edita a própria loja. Sem insert/delete via cliente.
create policy stores_select_member on public.stores
  for select to authenticated using (public.is_store_member(id));
create policy stores_update_member on public.stores
  for update to authenticated
  using (public.is_store_member(id)) with check (public.is_store_member(id));

-- store_members: usuário vê apenas seus vínculos.
create policy members_select_own on public.store_members
  for select to authenticated using (user_id = (select auth.uid()));

-- products: membro faz CRUD nos produtos da própria loja.
create policy products_member_all on public.products
  for all to authenticated
  using (public.is_store_member(store_id))
  with check (public.is_store_member(store_id));

-- orders: membro lê e atualiza (apenas status, via trigger). Sem insert/delete.
create policy orders_select_member on public.orders
  for select to authenticated using (public.is_store_member(store_id));
create policy orders_update_member on public.orders
  for update to authenticated
  using (public.is_store_member(store_id))
  with check (public.is_store_member(store_id));

-- Nenhuma policy para o papel `anon`: visitante NÃO acessa tabelas diretamente.
-- Cliente final só passa pelo servidor (service_role) via funções abaixo.

-- ---------------------------------------------------------------------
-- Criar pedido (atômico, valida preços e trial no servidor)
-- ---------------------------------------------------------------------
create or replace function public.create_order(
  p_slug text,
  p_items jsonb,
  p_customer jsonb,
  p_payment text,
  p_change_for numeric,
  p_notes text,
  p_scheduled text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores%rowtype;
  v_items jsonb := '[]'::jsonb;
  v_item jsonb;
  v_prod public.products%rowtype;
  v_qty integer;
  v_vas boolean;
  v_unit numeric;
  v_subtotal numeric := 0;
  v_total numeric;
  v_code integer;
  v_token text;
  v_recent integer;
  v_phone text;
begin
  select * into v_store from public.stores where slug = p_slug for update;
  if not found then raise exception 'store_not_found'; end if;

  if v_store.plan = 'blocked'
     or (v_store.plan = 'trial'
         and (now() > v_store.trial_ends_at or v_store.orders_count >= v_store.trial_order_limit)) then
    raise exception 'trial_expired';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'invalid_items';
  end if;

  v_phone := regexp_replace(coalesce(p_customer->>'phone',''), '\D', '', 'g');
  if char_length(v_phone) not between 10 and 13 then raise exception 'invalid_phone'; end if;

  select count(*) into v_recent from public.orders
   where store_id = v_store.id and customer_phone = v_phone
     and created_at > now() - interval '10 minutes';
  if v_recent >= 5 then raise exception 'rate_limited'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    v_vas := coalesce((v_item->>'include_vasilhame')::boolean, false);
    if v_qty is null or v_qty not between 1 and 50 then raise exception 'invalid_quantity'; end if;

    select * into v_prod from public.products
     where id = (v_item->>'product_id')::uuid and store_id = v_store.id and active;
    if not found then raise exception 'product_unavailable'; end if;

    v_unit := v_prod.price + case when v_vas then v_prod.vasilhame_price else 0 end;
    v_subtotal := v_subtotal + v_unit * v_qty;
    v_items := v_items || jsonb_build_object(
      'product_id', v_prod.id,
      'name', v_prod.name || ' ' || v_prod.volume,
      'unit_price', v_prod.price,
      'vasilhame_price', v_prod.vasilhame_price,
      'include_vasilhame', v_vas,
      'quantity', v_qty,
      'image_url', v_prod.image_url
    );
  end loop;

  v_total := v_subtotal + v_store.delivery_fee;
  if p_change_for is not null and p_change_for < v_total then raise exception 'invalid_change'; end if;

  v_code := v_store.orders_count + 1;

  insert into public.orders (
    store_id, code, items, subtotal, delivery_fee, total,
    customer_name, customer_phone, street, number, neighborhood, reference,
    payment_method, change_for, notes, scheduled_for
  ) values (
    v_store.id, v_code, v_items, v_subtotal, v_store.delivery_fee, v_total,
    left(trim(p_customer->>'name'), 80), v_phone,
    left(trim(p_customer->>'street'), 120), left(trim(p_customer->>'number'), 15),
    left(trim(p_customer->>'neighborhood'), 80), left(nullif(trim(coalesce(p_customer->>'reference','')), ''), 160),
    p_payment, p_change_for, left(nullif(trim(coalesce(p_notes,'')), ''), 200),
    left(nullif(trim(coalesce(p_scheduled,'')), ''), 60)
  ) returning public_token into v_token;

  update public.stores set orders_count = orders_count + 1 where id = v_store.id;

  return jsonb_build_object('code', v_code, 'token', v_token, 'total', v_total);
end;
$$;

-- Consulta pública (sem dados pessoais) pelo token do pedido
create or replace function public.get_public_order(p_token text)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'code', o.code, 'status', o.status, 'total', o.total, 'items', o.items,
    'payment_method', o.payment_method, 'scheduled_for', o.scheduled_for,
    'created_at', o.created_at, 'updated_at', o.updated_at
  )
  from public.orders o where o.public_token = p_token;
$$;

-- Somente o servidor (service_role) chama essas funções.
revoke all on function public.create_order(text, jsonb, jsonb, text, numeric, text, text) from public, anon, authenticated;
revoke all on function public.get_public_order(text) from public, anon, authenticated;
grant execute on function public.create_order(text, jsonb, jsonb, text, numeric, text, text) to service_role;
grant execute on function public.get_public_order(text) to service_role;

-- Exclusão de dados do cliente (LGPD): anonimiza pedidos de um telefone numa loja.
create or replace function public.anonymize_customer(p_store uuid, p_phone text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  if not public.is_store_member(p_store) then raise exception 'forbidden'; end if;
  perform set_config('app.bypass_guard', '1', true);
  update public.orders
     set customer_name = 'Removido (LGPD)', customer_phone = '0000000000',
         street = '-', number = '-', neighborhood = '-', reference = null, notes = null
   where store_id = p_store and customer_phone = regexp_replace(p_phone, '\D', '', 'g');
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.anonymize_customer(uuid, text) from public, anon;
grant execute on function public.anonymize_customer(uuid, text) to authenticated, service_role;
