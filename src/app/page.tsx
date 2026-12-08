import {
  BellRing,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Droplets,
  Instagram,
  LayoutDashboard,
  MessageCircle,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Wallet,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { CtaLink, UtmCapture } from "@/components/landing/Tracking";

const SALES_WA = process.env.NEXT_PUBLIC_SALES_WHATSAPP ?? "5586981654596";
const DEMO_SLUG = process.env.NEXT_PUBLIC_DEMO_SLUG;
const waLink = `https://wa.me/${SALES_WA}?text=${encodeURIComponent("Olá! Quero conhecer o app de pedidos para o meu disk-água.")}`;

const FEATURES = [
  { icon: Smartphone, title: "Seu app em minutos", text: "Link próprio da sua loja que o cliente instala na tela do celular. Sem baixar na Play Store." },
  { icon: BellRing, title: "Pedidos em tempo real", text: "Painel com fila de pedidos: aceitar, despachar e finalizar com um toque." },
  { icon: RotateCcw, title: "Repetir pedido em 1 toque", text: "Água é compra recorrente. O cliente refaz o último pedido sem digitar nada." },
  { icon: Droplets, title: "Recarga ou galão completo", text: "Cliente escolhe se tem vasilhame ou não. Chega de erro de entrega." },
  { icon: Wallet, title: "Pix, dinheiro e cartão", text: "Troco calculado, chave Pix copiável e cartão na entrega." },
  { icon: Clock, title: "Horário e pausa fácil", text: "Abra ou pause a loja com um botão. Fora do horário o cliente agenda." },
  { icon: MessageCircle, title: "WhatsApp integrado", text: "Avise o cliente sobre o status com mensagem pronta, em um toque." },
  { icon: QrCode, title: "QR Code no galão", text: "Imprima o QR no rótulo ou ímã de geladeira e o cliente pede sozinho." },
];

const FAQ = [
  { q: "Preciso pagar algo para testar?", a: "Não. O teste é gratuito por 7 dias ou 100 pedidos (o que acontecer primeiro), sem cartão de crédito." },
  { q: "Cobram comissão por pedido?", a: "Não. Diferente dos marketplaces, você não paga porcentagem sobre as vendas. O cliente é seu." },
  { q: "Meu cliente precisa baixar um aplicativo?", a: "Não. Ele abre o link, e se quiser instala na tela inicial em 2 toques, como um app." },
  { q: "Funciona em iPhone e Android?", a: "Sim, nos dois, com o mesmo link." },
  { q: "Posso mudar preços e marcas depois?", a: "Sim, a qualquer momento pelo painel. A alteração aparece na hora para os clientes." },
  { q: "E se meu teste acabar?", a: "Você não perde nada. Seus dados e seu painel continuam, e basta ativar o plano para voltar a receber pedidos." },
  { q: "Os dados dos meus clientes estão seguros?", a: "Sim. Seguimos a LGPD: coletamos o mínimo necessário, cada loja só enxerga os próprios dados e o acesso ao banco é protegido por regras de segurança." },
];

export default function LandingPage() {
  return (
    <div className="bg-white text-[#0B1E3B]">
      <UtmCapture />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold text-[#06266F]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#06266F] to-[#0099DB] text-white">
              <Droplets className="h-5 w-5" />
            </span>
            Disk Água
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#recursos" className="hover:text-[#06266F]">Recursos</a>
            <a href="#como-funciona" className="hover:text-[#06266F]">Como funciona</a>
            <a href="#teste" className="hover:text-[#06266F]">Teste grátis</a>
            <a href="#faq" className="hover:text-[#06266F]">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/entrar" className="hidden rounded-xl px-3 py-2 text-sm font-bold text-[#06266F] hover:bg-sky-50 sm:block">
              Entrar
            </Link>
            <CtaLink
              href="/cadastro"
              event="InitiateCheckout"
              className="rounded-xl bg-[#06266F] px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-[#0B3C96]"
            >
              Teste grátis
            </CtaLink>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#06266F] via-[#0B3C96] to-[#0099DB] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-100">
              <Sparkles className="h-3.5 w-3.5" /> Para disk-água e distribuidoras
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Receba pedidos de água <span className="text-sky-200">sem pagar comissão</span> para marketplace
            </h1>
            <p className="mt-4 max-w-xl text-lg text-sky-100">
              Tenha o app da sua loja com cardápio online, painel de pedidos em tempo real e o
              seu cliente a 2 toques de pedir de novo. Pronto em minutos.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <CtaLink
                href="/cadastro"
                event="InitiateCheckout"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-extrabold text-[#06266F] shadow-xl hover:bg-sky-50"
              >
                <Zap className="h-5 w-5" /> Começar teste grátis
              </CtaLink>
              <CtaLink
                href={waLink}
                external
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 text-base font-extrabold text-white shadow-xl hover:bg-emerald-400"
              >
                <MessageCircle className="h-5 w-5" /> Falar no WhatsApp
              </CtaLink>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-sky-100">
              {["7 dias ou 100 pedidos grátis", "Sem cartão de crédito", "Sem comissão por pedido"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-300" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Phone mockup */}
          <div className="relative mx-auto w-full max-w-[300px]">
            <div className="animate-floaty rounded-[2.4rem] border-[6px] border-slate-900 bg-[#F2F8FC] p-3 shadow-2xl">
              <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-slate-300" />
              <div className="rounded-2xl bg-gradient-to-br from-[#06266F] to-[#0099DB] p-3 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-200">Sua loja</p>
                <p className="font-display text-base font-extrabold">Disk Água Aqui</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-bold text-emerald-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Aberto agora
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { n: "Bibi", p: "R$ 7,00", i: "/images/galao-bibi.jpg" },
                  { n: "Ouro Branco", p: "R$ 8,00", i: "/images/galao-ouro-branco.jpg" },
                ].map((p) => (
                  <div key={p.n} className="overflow-hidden rounded-xl border border-sky-100 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.i} alt={`Galão ${p.n}`} className="aspect-square w-full bg-[#F4F9FD] object-contain" />
                    <div className="p-2">
                      <p className="text-xs font-extrabold text-[#06266F]">{p.n}</p>
                      <p className="font-display text-sm font-extrabold text-[#06266F]">{p.p}</p>
                      <div className="mt-1 rounded-lg bg-[#06266F] py-1 text-center text-[10px] font-bold text-white">+ Adicionar</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#06266F] px-3 py-2 text-white">
                <span className="text-xs font-bold">Ver sacola</span>
                <span className="font-display text-sm font-extrabold">R$ 15,00</span>
              </div>
            </div>
            <div className="absolute -left-6 top-24 hidden items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[#06266F] shadow-xl sm:flex">
              <BellRing className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-extrabold">Novo pedido #1043</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pain strip */}
      <section className="border-b border-sky-100 bg-[#F2F8FC]">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-3">
          {[
            { t: "Pedido perdido no WhatsApp?", d: "Mensagens soltas, endereço errado, troco esquecido. Aqui o pedido chega completo e organizado." },
            { t: "Marketplace levando comissão?", d: "Pague um valor fixo e fique com 100% das suas vendas. O cliente e os dados são seus." },
            { t: "Cliente esquece seu número?", d: "Com o app na tela inicial, ele pede de novo em 2 toques toda semana." },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs">
              <h3 className="font-display text-base font-extrabold text-[#06266F]">{c.t}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="recursos" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#0086C9]">Recursos</span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-[#06266F]">Tudo que um disk-água precisa</h2>
          <p className="mt-2 text-slate-600">Pensado para a rotina real de quem entrega água e gás todos os dias.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0086C9]">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-display text-base font-extrabold text-[#06266F]">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="bg-[#06266F] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-widest text-sky-300">Como funciona</span>
            <h2 className="mt-2 font-display text-3xl font-extrabold">No ar em 3 passos</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { n: "1", icon: Store, t: "Crie sua loja", d: "Cadastro em 1 minuto: nome da loja, WhatsApp e endereço do seu link." },
              { n: "2", icon: LayoutDashboard, t: "Ajuste seus preços", d: "Já vem com marcas de exemplo. Edite preços, vasilhame e horários no painel." },
              { n: "3", icon: Smartphone, t: "Divulgue o link", d: "Envie no WhatsApp, Instagram ou imprima o QR Code no galão. Os pedidos chegam no painel." },
            ].map((s) => (
              <div key={s.n} className="relative rounded-2xl bg-white/10 p-6 backdrop-blur">
                <span className="absolute -top-4 left-6 flex h-9 w-9 items-center justify-center rounded-full bg-white font-display text-lg font-extrabold text-[#06266F]">{s.n}</span>
                <s.icon className="mt-3 h-7 w-7 text-sky-300" />
                <h3 className="mt-3 font-display text-lg font-extrabold">{s.t}</h3>
                <p className="mt-1 text-sm text-sky-100">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trial */}
      <section id="teste" className="mx-auto max-w-4xl px-4 py-16">
        <div className="overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-white to-sky-50 shadow-lg">
          <div className="grid md:grid-cols-5">
            <div className="p-8 md:col-span-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                Oferta de lançamento
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-[#06266F]">Teste grátis, sem cartão</h2>
              <p className="mt-2 text-slate-600">
                Use por <strong>7 dias</strong> ou até <strong>100 pedidos</strong> — o que acontecer primeiro. Depois,
                escolha continuar. Se não quiser, você não perde seus dados.
              </p>
              <ul className="mt-5 space-y-2 text-sm font-semibold text-slate-700">
                {["Loja e link próprios", "Painel de pedidos em tempo real", "Catálogo e preços ilimitados", "Sem comissão por pedido", "Suporte pelo WhatsApp"].map((t) => (
                  <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-600" /> {t}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-center justify-center gap-3 bg-[#06266F] p-8 text-center text-white md:col-span-2">
              <p className="text-sm font-semibold text-sky-200">Depois do teste</p>
              <p className="font-display text-4xl font-extrabold">
                R$ 50<span className="text-base font-bold text-sky-200">/mês</span>
              </p>
              <p className="text-xs text-sky-200">Valor fixo, sem comissão por pedido e sem taxa escondida.</p>
              <CtaLink href="/cadastro" event="InitiateCheckout" className="mt-2 w-full rounded-2xl bg-white px-5 py-3.5 font-extrabold text-[#06266F] hover:bg-sky-50">
                Criar minha loja grátis
              </CtaLink>
            </div>
          </div>
        </div>
      </section>

      {/* Trust / security */}
      <section className="bg-[#F2F8FC]">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3">
          {[
            { icon: ShieldCheck, t: "Segurança de verdade", d: "Cada loja só acessa os próprios dados, com regras de segurança no banco (RLS)." },
            { icon: CreditCard, t: "LGPD em dia", d: "Coletamos só o necessário, com consentimento e opção de exclusão dos dados." },
            { icon: Instagram, t: "Sua marca em primeiro lugar", d: "Nada de concorrentes ao lado. É a sua loja, com o seu nome e o seu cliente." },
          ].map((c) => (
            <div key={c.t} className="flex gap-3 rounded-2xl bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0086C9]">
                <c.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold text-[#06266F]">{c.t}</h3>
                <p className="mt-1 text-sm text-slate-600">{c.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-extrabold text-[#06266F]">Perguntas frequentes</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-sky-100 bg-white p-5 shadow-xs open:shadow-md">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-display text-base font-extrabold text-[#06266F]">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-gradient-to-br from-[#06266F] to-[#0099DB] text-white">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Pronto para receber pedidos do seu jeito?</h2>
          <p className="mt-3 text-sky-100">Crie sua loja agora e comece a testar hoje mesmo.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href="/cadastro" event="InitiateCheckout" className="rounded-2xl bg-white px-7 py-4 font-extrabold text-[#06266F] shadow-xl hover:bg-sky-50">
              Começar teste grátis
            </CtaLink>
            {DEMO_SLUG ? (
              <Link href={`/s/${DEMO_SLUG}`} className="rounded-2xl border-2 border-white/60 px-7 py-4 font-extrabold text-white hover:bg-white/10">
                Ver loja de demonstração
              </Link>
            ) : (
              <CtaLink href={waLink} external className="rounded-2xl border-2 border-white/60 px-7 py-4 font-extrabold text-white hover:bg-white/10">
                Tirar dúvidas no WhatsApp
              </CtaLink>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-sky-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Disk Água. Todos os direitos reservados.</p>
          <div className="flex gap-4 font-semibold">
            <Link href="/termos" className="hover:text-[#06266F]">Termos de Uso</Link>
            <Link href="/privacidade" className="hover:text-[#06266F]">Política de Privacidade</Link>
            <Link href="/entrar" className="hover:text-[#06266F]">Entrar</Link>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp */}
      <CtaLink
        href={waLink}
        external
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-extrabold text-white shadow-xl hover:bg-emerald-400"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">Falar com a gente</span>
      </CtaLink>
    </div>
  );
}
