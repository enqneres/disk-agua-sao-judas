import Link from "next/link";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm font-bold text-[#0086C9] hover:underline">← Voltar</Link>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-[#06266F]">{title}</h1>
      <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
        Versão preliminar para validação. Este texto deve ser revisado por um profissional jurídico antes do lançamento comercial.
      </p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-[#06266F] [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </main>
  );
}
