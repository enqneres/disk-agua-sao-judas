import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTrialState, type Product } from "@/lib/types";
import { slugSchema } from "@/lib/validation";
import { StoreClient, type PublicStore } from "@/components/store/StoreClient";

export const dynamic = "force-dynamic";

async function loadStore(slugParam: string) {
  const slug = slugSchema.safeParse(slugParam);
  if (!slug.success) return null;
  const admin = createAdminClient();
  const { data: store } = await admin
    .from("stores")
    .select("id, slug, name, business_name, tagline, whatsapp, whatsapp_display, instagram, pix_key, pix_recipient, delivery_fee, estimated_minutes, status_mode, plan, trial_ends_at, trial_order_limit, orders_count")
    .eq("slug", slug.data)
    .maybeSingle();
  if (!store) return null;
  const { data: products } = await admin
    .from("products")
    .select("id, store_id, name, volume, price, vasilhame_price, description, badge, image_url, active, sort")
    .eq("store_id", store.id)
    .eq("active", true)
    .order("sort");
  return { store, products: (products ?? []) as Product[] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadStore(slug);
  if (!data) return { title: "Loja não encontrada" };
  return {
    title: `${data.store.name} — Peça sua água`,
    description: `Peça galão de água com entrega rápida em ${data.store.name}.`,
    manifest: undefined,
  };
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadStore(slug);
  if (!data) notFound();

  const trial = getTrialState(data.store);
  const publicStore: PublicStore = {
    slug: data.store.slug,
    name: data.store.name,
    businessName: data.store.business_name,
    tagline: data.store.tagline,
    whatsapp: data.store.whatsapp,
    whatsappDisplay: data.store.whatsapp_display,
    instagram: data.store.instagram,
    pixKey: data.store.pix_key,
    pixRecipient: data.store.pix_recipient,
    deliveryFee: Number(data.store.delivery_fee),
    estimatedMinutes: data.store.estimated_minutes,
    open: data.store.status_mode === "open",
    acceptingOrders: !trial.blocked,
  };

  return <StoreClient store={publicStore} products={data.products} />;
}
