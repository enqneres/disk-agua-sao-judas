import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadPanel } from "./actions";
import { PanelClient } from "@/components/panel/PanelClient";

export const metadata: Metadata = { title: "Painel da loja — Disk Água", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PainelPage() {
  const data = await loadPanel();
  if (!data) redirect("/entrar");
  return <PanelClient initial={data} />;
}
