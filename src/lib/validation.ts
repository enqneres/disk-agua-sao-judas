import { z } from "zod";

export const RESERVED_SLUGS = new Set([
  "painel", "entrar", "cadastro", "s", "api", "admin", "privacidade", "termos",
  "auth", "app", "www", "login", "sair", "demo", "static", "images", "icons",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/, "Use 3 a 40 letras minúsculas, números ou hífen.")
  .refine((s) => !RESERVED_SLUGS.has(s), "Esse endereço não está disponível.");

const phoneDigits = z
  .string()
  .transform((v) => {
    let d = v.replace(/\D/g, "");
    if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
    if (d.startsWith("0") && d.length >= 11) d = d.slice(1);
    return d;
  })
  .refine((v) => v.length === 10 || v.length === 11, "Telefone inválido. Informe DDD + número (ex.: 86 99999-9999).");

export const signupSchema = z.object({
  ownerName: z.string().trim().min(2, "Informe seu nome.").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(120),
  password: z
    .string()
    .min(8, "A senha precisa ter ao menos 8 caracteres.")
    .max(72, "Senha muito longa."),
  storeName: z.string().trim().min(2, "Informe o nome da loja.").max(80),
  slug: slugSchema,
  phone: phoneDigits,
  consent: z.literal("on", { error: "É necessário aceitar os Termos e a Política de Privacidade." }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  password: z.string().min(1, "Informe a senha.").max(72),
});

export const orderSchema = z.object({
  slug: slugSchema,
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        includeVasilhame: z.boolean(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1)
    .max(20),
  customer: z.object({
    name: z.string().trim().min(2, "Informe seu nome.").max(80),
    phone: phoneDigits,
    street: z.string().trim().min(2, "Informe a rua.").max(120),
    number: z.string().trim().min(1, "Informe o número.").max(15),
    neighborhood: z.string().trim().min(2, "Informe o bairro.").max(80),
    reference: z.string().trim().max(160).optional().default(""),
  }),
  paymentMethod: z.enum(["pix", "dinheiro", "cartao_debito", "cartao_credito"]),
  changeFor: z.number().positive().max(10000).nullable(),
  notes: z.string().trim().max(200).optional().default(""),
  scheduledFor: z.string().trim().max(60).optional().default(""),
  consent: z.literal(true, { error: "Aceite a Política de Privacidade para continuar." }),
});

export type OrderInput = z.input<typeof orderSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(1).max(60),
  volume: z.string().trim().min(1).max(30),
  price: z.number().min(0).max(10000),
  vasilhamePrice: z.number().min(0).max(10000),
  description: z.string().trim().max(200).default(""),
  badge: z.string().trim().max(24).nullable().default(null),
  imageUrl: z
    .string()
    .trim()
    .regex(/^\/images\/[a-z0-9-]+\.(jpg|png|svg)$/)
    .optional(),
  active: z.boolean().default(true),
});

export const storeSettingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(120),
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "")).refine((v) => /^[0-9]{10,15}$/.test(v)),
  pixKey: z.string().trim().max(120),
  pixRecipient: z.string().trim().max(80),
  deliveryFee: z.number().min(0).max(200),
  estimatedMinutes: z.string().trim().min(1).max(30),
  statusMode: z.enum(["open", "closed"]),
});
