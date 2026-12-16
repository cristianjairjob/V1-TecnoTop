import { configuredCombos } from "@/lib/combos";
import { productColors } from "@/lib/product-colors";
import { NextResponse } from "next/server";
import { z } from "zod";
import { quote } from "@/lib/checkout";
import { cartSchema } from "@/lib/validation";
import { failure, readBody, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/auth";
import { offerTotal } from "@/lib/product-offers";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    await rateLimit("quotes", 200, 60);
    const data = z
      .object({
        items: cartSchema,
        promotionCode: z.string().max(50).optional(),
      })
      .parse(await readBody(req));
    const q = await quote(data.items, data.promotionCode);
    return NextResponse.json({
      baseSubtotal: q.baseSubtotal,
      savings: q.savings,
      subtotal: q.subtotal,
      discount: q.discount,
      shipping: 0,
      total: q.total,
      lines: q.lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        name: l.product.name,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        lineTotal: l.lineTotal,
        effectiveTotal: l.effectiveTotal,
        colors: productColors(l.product.colorOptions).map(({name,hex})=>({name,hex})),
        displayStock: l.product.displayStock ?? 0,
        pairBestSeller: l.product.pairBestSeller,
        fixedOptions: Boolean(configuredCombos(l.product)),
        offers: (configuredCombos(l.product)?.map(c=>c.quantity) ?? [1, 2, 3]).map((quantity) => ({ quantity, name: configuredCombos(l.product)?.find(c=>c.quantity===quantity)?.name, total: offerTotal(l.unitPrice, quantity, l.product), available: (l.variant?.stock ?? l.product.stock) >= quantity })),
      })),
    });
  } catch (e) {
    return failure(e);
  }
}
