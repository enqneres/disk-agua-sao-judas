"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, signupSchema } from "@/lib/validation";

export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  notice?: string;
}

const DEFAULT_PRODUCTS = [
  { name: "Bibi", price: 7, vas: 22, badge: "Mais Econômica", img: "/images/galao-bibi.jpg", description: "Água mineral leve e econômica para o consumo diário." },
  { name: "Ouro Branco", price: 8, vas: 22, badge: "Mais Pedida", img: "/images/galao-ouro-branco.jpg", description: "Equilíbrio e sabor suave. Uma das favoritas da região." },
  { name: "Dona Mana", price: 10, vas: 25, badge: "Garrafão Cristal", img: "/images/galao-dona-mana.jpg", description: "Garrafão cristalino com frescor e pureza natural." },
  { name: "Serra Grande", price: 13, vas: 25, badge: "Premium", img: "/images/galao-serra-grande.jpg", description: "Água mineral natural premium de fonte selecionada." },
];

function formatPhone(digits: string) {
  const d = digits.startsWith("55") && digits.length > 11 ? digits.slice(2) : digits;
  return d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    ownerName: formData.get("ownerName"),
    email: formData.get("email"),
    password: formData.get("password"),
    storeName: formData.get("storeName"),
    slug: formData.get("slug"),
    phone: formData.get("phone"),
    consent: formData.get("consent"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Confira os campos destacados.", fieldErrors };
  }
  const v = parsed.data;
  const admin = createAdminClient();

  const { data: taken } = await admin.from("stores").select("id").eq("slug", v.slug).maybeSingle();
  if (taken) return { fieldErrors: { slug: "Esse endereço já está em uso." }, error: "Escolha outro endereço para a loja." };

  let utm: Record<string, string> | null = null;
  try {
    const raw = formData.get("utm");
    if (typeof raw === "string" && raw) utm = JSON.parse(raw);
  } catch {
    utm = null;
  }

  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      data: { full_name: v.ownerName },
      emailRedirectTo: `${origin}/auth/confirm?next=/painel`,
    },
  });
  if (authError || !auth.user) {
    const msg = authError?.message?.toLowerCase().includes("already")
      ? "Este e-mail já possui cadastro. Tente entrar."
      : "Não foi possível criar a conta agora. Tente novamente.";
    return { error: msg };
  }
  // E-mail já cadastrado (confirmação ligada): identities vazio, sem criar loja duplicada.
  if (auth.user.identities && auth.user.identities.length === 0) {
    return { error: "Este e-mail já possui cadastro. Tente entrar." };
  }

  const { data: store, error: storeError } = await admin
    .from("stores")
    .insert({
      slug: v.slug,
      name: v.storeName,
      business_name: v.storeName,
      whatsapp: v.phone.startsWith("55") ? v.phone : `55${v.phone}`,
      whatsapp_display: formatPhone(v.phone),
      utm,
    })
    .select("id")
    .single();
  if (storeError || !store) {
    await admin.auth.admin.deleteUser(auth.user.id);
    return { error: "Não foi possível criar a loja. Tente novamente." };
  }

  await admin.from("store_members").insert({ store_id: store.id, user_id: auth.user.id, role: "owner" });
  await admin.from("products").insert(
    DEFAULT_PRODUCTS.map((p, i) => ({
      store_id: store.id,
      name: p.name,
      price: p.price,
      vasilhame_price: p.vas,
      badge: p.badge,
      image_url: p.img,
      description: p.description,
      sort: i,
    }))
  );

  if (!auth.session) redirect("/entrar?confirme=1");
  redirect("/painel");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      error: error.message.toLowerCase().includes("confirm")
        ? "Confirme seu e-mail antes de entrar (veja sua caixa de entrada)."
        : "E-mail ou senha incorretos.",
    };
  }
  redirect("/painel");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
