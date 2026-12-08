# Disk Água SaaS — configuração

Next.js 16 + Supabase (Auth + Postgres com RLS). Hospedagem na Vercel.

## 1. Banco (Supabase)
1. Crie um projeto em https://supabase.com.
2. SQL Editor → New query → cole `supabase/migrations/0001_init.sql` → Run.
3. Authentication → Providers → Email: mantenha ligado.
   - Para testar rápido, desligue **Confirm email** (liga de novo antes de vender).
4. Authentication → URL Configuration:
   - Site URL: a URL do app (ex.: `https://disk-agua-sao-judas.vercel.app`).
   - Redirect URLs: adicione `https://SEU-DOMINIO/auth/confirm` (e `http://localhost:3000/auth/confirm`).
5. (Opcional) Authentication → Email Templates → "Confirm signup": troque o link por
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/painel`.

## 2. Variáveis de ambiente
Copie `.env.example` → `.env.local` (local) e cadastre as mesmas na Vercel
(Settings → Environment Variables, marcando Production e Preview).

| Variável | Onde fica | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | cliente + servidor | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | cliente + servidor | chave pública; segura com RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **só servidor** | secreta; ignora RLS. Nunca commitar |
| `NEXT_PUBLIC_SITE_URL` | cliente + servidor | URL pública do app |
| `NEXT_PUBLIC_SALES_WHATSAPP` | cliente | WhatsApp de vendas da landing |
| `NEXT_PUBLIC_DEMO_SLUG` | cliente | (opcional) loja de demonstração |
| `NEXT_PUBLIC_META_PIXEL_ID` | cliente | (opcional) pixel para tráfego pago |

## 3. Rodar
```
npm install
npm run dev      # http://localhost:3000
```

## Modelo de segurança
- **RLS ligada em todas as tabelas.** Visitante (`anon`) não lê nem escreve nada direto.
- **Dono** acessa só a própria loja via `store_members` (`is_store_member`).
- **Cliente final nunca fala com o banco do navegador:** o pedido passa pela Server Action
  `placeOrder`, que valida (zod) e chama a função SQL `create_order` (service_role),
  que **recalcula preços**, aplica **trial** (7 dias ou 100 pedidos) e **limite por telefone**.
- Triggers impedem o dono de alterar plano/trial/slug e dados de pedidos (só `status`).
- Acompanhamento do pedido por token aleatório de 36 caracteres (sem dados pessoais).
- Fluxo de LGPD: consentimento no cadastro/pedido, páginas de Termos e Privacidade
  (rascunho — revisar com jurídico) e anonimização de cliente pelo painel.

## Ativar plano (pós-trial)
Por enquanto manual, no SQL Editor:
```sql
update public.stores set plan = 'active' where slug = 'nome-da-loja';
```
