import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Entrar — Disk Água" };

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ confirme?: string; erro?: string }>;
}) {
  const sp = await searchParams;
  return <LoginForm confirm={sp.confirme === "1"} linkError={sp.erro === "link"} />;
}
