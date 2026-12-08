-- =====================================================================
-- Permissões da Data API (necessárias em projetos Supabase que não
-- concedem GRANT automático em tabelas novas). A RLS continua sendo
-- quem decide QUAIS LINHAS cada papel enxerga.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Servidor (service_role): acesso total (ignora RLS).
grant select, insert, update, delete on public.stores to service_role;
grant select, insert, update, delete on public.store_members to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.orders to service_role;

-- Dono logado (authenticated): somente o mínimo; RLS filtra por loja.
grant select, update on public.stores to authenticated;
grant select on public.store_members to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, update on public.orders to authenticated;

-- Visitante (anon): nenhuma permissão em tabelas.
revoke all on public.stores, public.store_members, public.products, public.orders from anon;

-- Funções auxiliares usadas pelas policies/triggers.
grant execute on function public.is_store_member(uuid) to authenticated, service_role;
