"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Droplets, Loader2 } from "lucide-react";
import { login, signup, type FormState } from "@/app/auth/actions";
import { UtmField } from "@/components/landing/Tracking";

const initial: FormState = {};

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#06266F] via-[#0B3C96] to-[#0099DB] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <Link href="/" className="mb-5 flex items-center gap-2 font-display text-lg font-extrabold text-[#06266F]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#06266F] to-[#0099DB] text-white">
            <Droplets className="h-5 w-5" />
          </span>
          Disk Água
        </Link>
        <h1 className="font-display text-2xl font-extrabold text-[#06266F]">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        <div className="mt-5">{children}</div>
      </div>
    </main>
  );
}

function Field({
  label, name, type = "text", error, ...rest
}: {
  label: string; name: string; type?: string; error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-600">{label}</span>
      <input
        name={name}
        type={type}
        {...rest}
        className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
          error ? "border-rose-300 focus:ring-rose-100" : "border-slate-200 focus:border-[#0099DB] focus:ring-sky-100"
        }`}
      />
      {error && <span className="mt-1 block text-xs font-semibold text-rose-600">{error}</span>}
    </label>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#06266F] to-[#0086C9] py-3.5 text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function LoginForm({ confirm, linkError }: { confirm?: boolean; linkError?: boolean }) {
  const [state, action, pending] = useActionState(login, initial);
  return (
    <Shell title="Entrar no painel" subtitle="Acesse a área do dono da loja.">
      {confirm && (
        <p className="mb-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre aqui.
        </p>
      )}
      {linkError && (
        <p className="mb-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
          Link inválido ou expirado. Tente entrar com e-mail e senha.
        </p>
      )}
      <form action={action} className="space-y-3.5">
        <Field label="E-mail" name="email" type="email" autoComplete="email" required />
        <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
        {state.error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">{state.error}</p>}
        <Submit pending={pending}>Entrar</Submit>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Ainda não tem loja?{" "}
        <Link href="/cadastro" className="font-extrabold text-[#0086C9] hover:underline">Teste grátis</Link>
      </p>
    </Shell>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, initial);
  const [slug, setSlug] = useState("");
  const fe = state.fieldErrors ?? {};

  return (
    <Shell title="Crie sua loja grátis" subtitle="7 dias ou 100 pedidos grátis. Sem cartão de crédito.">
      <form action={action} className="space-y-3.5">
        <UtmField />
        <Field label="Seu nome" name="ownerName" autoComplete="name" error={fe.ownerName} required />
        <Field label="Nome da loja" name="storeName" placeholder="Ex.: Disk Água Aqui" error={fe.storeName} required />
        <div>
          <Field
            label="Endereço do seu link"
            name="slug"
            placeholder="minha-loja"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            error={fe.slug}
            required
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Seu link: <strong>/s/{slug || "minha-loja"}</strong>
          </p>
        </div>
        <Field label="WhatsApp da loja (com DDD)" name="phone" type="tel" inputMode="tel" placeholder="(86) 9xxxx-xxxx" error={fe.phone} required />
        <Field label="E-mail" name="email" type="email" autoComplete="email" error={fe.email} required />
        <Field label="Senha (mín. 8 caracteres)" name="password" type="password" autoComplete="new-password" minLength={8} error={fe.password} required />

        <label className="flex items-start gap-2.5 text-xs text-slate-600">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 rounded border-slate-300" />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" target="_blank" className="font-bold text-[#0086C9] underline">Termos de Uso</Link> e a{" "}
            <Link href="/privacidade" target="_blank" className="font-bold text-[#0086C9] underline">Política de Privacidade</Link>.
          </span>
        </label>
        {fe.consent && <p className="text-xs font-semibold text-rose-600">{fe.consent}</p>}

        {state.error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">{state.error}</p>}
        <Submit pending={pending}>Criar minha loja</Submit>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-extrabold text-[#0086C9] hover:underline">Entrar</Link>
      </p>
    </Shell>
  );
}
