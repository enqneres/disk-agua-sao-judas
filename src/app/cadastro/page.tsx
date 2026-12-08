import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Teste grátis — Disk Água" };

export default function CadastroPage() {
  return <SignupForm />;
}
