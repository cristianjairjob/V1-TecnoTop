import { z } from "zod";

export const comboList = z.array(z.object({
  quantity: z.number().int().min(1).max(20),
  name: z.string().trim().min(1).max(60),
  price: z.number().positive().max(999999999).multipleOf(.01).nullable(),
})).min(1).max(20).refine(rows => new Set(rows.map(r=>r.quantity)).size === rows.length, "Cantidad repetida");
export type Combo = z.infer<typeof comboList>[number];

export function configuredCombos(p: {pageContent?: unknown; combos?: Combo[]}) {
  const data = p.pageContent as { combos?: Combo[]; singleOffer?: boolean; comboNames?: string[] } | null;
  return p.combos ?? data?.combos ?? (data?.singleOffer ? [{quantity:1,name:data.comboNames?.[0] || "Individual",price:null}] : undefined);
}
export function allowsQuantity(p: {pageContent?:unknown}, quantity:number) {
  return configuredCombos(p)?.some(row=>row.quantity===quantity) ?? true;
}
