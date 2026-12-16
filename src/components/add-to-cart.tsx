"use client";
import { ProductTestimonials } from "./product-testimonials";
import type { ProductPageContent } from "@/lib/product-page-content";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckoutTimer } from "./checkout-timer";
import { ShoppingBag, Check, Banknote, Truck, Flame, ShieldCheck } from "lucide-react";
import { offerTotal } from "@/lib/product-offers";
import { directCheckoutUrl } from "@/lib/direct-checkout";
import { money } from "@/lib/catalog-format";
import { useRouter } from "next/navigation";
function ProductPurchase({
  product,
}: {
  product: {
    id: string;
    name: string;
    image: string;
    price: number;
    previousPrice?: number;
    demo?: boolean;
    hasColors?: boolean;
    combo2Price?: number | null;
    combo3Price?: number | null;
    pairBestSeller?: boolean;
    reviews?: ProductPageContent["reviews"];
    combos?: ProductPageContent['combos'];
    singleOffer?: boolean;
    comboNames?: string[];
    stock: number;
    variants: { id: string; name: string; price: number; stock: number }[];
  };
}) {
  const router = useRouter();
  const purchaseAction = useRef<HTMLDivElement>(null);
  const purchaseAnimation = useRef<Animation | null>(null);
  const comboAnimation = useRef<Animation | null>(null);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { purchaseAnimation.current?.cancel(); purchaseAnimation.current = null; comboAnimation.current?.cancel(); };
    const changed = () => { if (motion.matches) stop(); };
    motion.addEventListener("change", changed);
    return () => { stop(); motion.removeEventListener("change", changed); };
  }, []);
  function highlightPurchase() {
    const target = purchaseAction.current;
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "center" });
    purchaseAnimation.current?.cancel();
    purchaseAnimation.current = null;
    const button = target.querySelector<HTMLButtonElement>("button");
    if (reduced || !button || button.disabled) return;
    const jump = button.animate([
      { transform: "translateY(0) rotate(0deg)", offset: 0 },
      { transform: "translateY(-8px) rotate(0deg)", offset: .25 },
      { transform: "translateY(0) rotate(-2deg)", offset: .45 },
      { transform: "translateY(-2px) rotate(2deg)", offset: .6 },
      { transform: "translateY(0) rotate(-1deg)", offset: .78 },
      { transform: "translateY(0) rotate(0deg)", offset: 1 },
    ], { duration: 700, delay: 350, easing: "ease-in-out" });
    purchaseAnimation.current = jump;
    jump.onfinish = () => {
      if (purchaseAnimation.current !== jump || button.disabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      purchaseAnimation.current = button.animate([
        { transform: "scale(1)" }, { transform: "scale(1.025)" }, { transform: "scale(1)" },
      ], { duration: 2200, iterations: Infinity, easing: "ease-in-out" });
    };
  }
  const combos = useRef<HTMLFieldSetElement>(null);
  const [showBuyJump, setShowBuyJump] = useState(false);
  useEffect(() => {
    const target = combos.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setShowBuyJump(!entry.isIntersecting), { threshold: 0 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const v = product.variants.find((v) => v.id === variantId);
  const stock = v?.stock ?? product.stock;
  const price = v?.price ?? product.price;
  const previousPrice = !v && (product.previousPrice ?? 0) > price ? product.previousPrice! : 0;
  const selectedTotal = offerTotal(price, quantity ?? product.combos?.[0]?.quantity ?? 1, product);
  function add() {
    if (quantity === null) {
      setMessage("Selecciona un combo para continuar con tu compra.");
      const target = combos.current;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "center" });
      target?.focus({ preventScroll: true });
      comboAnimation.current?.cancel();
      if (target && !reduced) comboAnimation.current = target.animate([
        { boxShadow: "0 0 0 0 #238dff00" },
        { boxShadow: "0 0 0 5px #238dff66", offset: .45 },
        { boxShadow: "0 0 0 0 #238dff00" },
      ], { duration: 1000, easing: "ease-out" });
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || price <= 0 || stock < quantity || (!product.hasColors && product.variants.length && !v)) return;
    router.push(directCheckoutUrl(product.id, quantity, variantId));
  }
  return (
    <div className="buy-panel purchase-card">
      <button type="button" className={`product-buy-jump${showBuyJump ? " is-visible" : ""}`} aria-hidden={!showBuyJump} tabIndex={showBuyJump ? 0 : -1} disabled={!showBuyJump} onClick={() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        combos.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
        combos.current?.focus({ preventScroll: true });
      }}><span>COMPRAR!</span></button>
      <CheckoutTimer floatingEnabled={false} />
      <div className="product-unit-price" aria-live="polite"><strong>{money(selectedTotal)}</strong><span><Banknote size={17} /> Paga al recibir</span></div>
      <p className="purchase-selection">{quantity === null ? "Elige tu combo para continuar" : `${quantity} ${quantity === 1 ? "unidad" : "unidades"} · ${money(selectedTotal / quantity)} c/u`}{v ? ` · ${v.name}` : ""}</p>
      <p id={`combo-notice-${product.id}`} className="product-combo-notice" role="status">{message}</p>
      <fieldset ref={combos} tabIndex={-1} aria-describedby={`combo-notice-${product.id}`} className="product-offers"><legend>ELIGE TU OPCIÓN</legend>
        {(product.combos?.map(c=>c.quantity) ?? (product.singleOffer ? [1] : [1, 2, 3])).map((count) => {
          const total = offerTotal(price, count, product);
          const comparison = (previousPrice || price) * count;
          const savings = Math.max(0, Math.round((comparison - total) * 100) / 100);
          return <label key={count} className={`${quantity === count ? "selected" : ""} ${count === 2 ? "pair-offer" : ""}`}>
          <input type="radio" name={`quantity-${product.id}`} checked={quantity === count} disabled={stock < count} onChange={() => {setQuantity(count); setMessage(""); highlightPurchase();}} />
          <span className="offer-description"><strong>{product.combos?.find(c=>c.quantity===count)?.name || product.comboNames?.[count-1] || ["Individual","Combo pareja","Combo familiar"][count-1]} · {count} {count===1?"unidad":"unidades"}</strong><small><span className="offer-free-shipping"><Truck size={13} /> ENVÍO GRATIS · PAGO CONTRAENTREGA</span>{savings > 0 && <em>Ahorras {money(savings)}</em>}</small></span>
          <span className="offer-price"><b>{money(total)}</b>{count > 1 && <small>{money(total / count)} c/u</small>}{savings > 0 && <del>{money(comparison)}</del>}</span>
          {count === 2 ? <span className="offer-badge pair-popular-badge"><Flame size={17} /> {product.pairBestSeller ? "EL MÁS COMPRADO" : "COMBO DESTACADO"}</span> : quantity === count && <span className="offer-badge"><Check size={12} /> SELECCIONADO</span>}
        </label>;})}
      </fieldset>
      {!product.combos && !product.singleOffer && <div className="purchase-quantity-after-combos" style={{ marginTop: 20, marginBottom: 16 }}>
      <label className="purchase-custom-quantity">Cantidad<input type="number" aria-label="Cantidad" value={quantity ?? ""} placeholder="Elige una cantidad" min={1} max={Math.min(stock, 20)} onChange={(e) => {setQuantity(e.target.value === "" ? null : Math.max(1, Math.min(20, Math.trunc(Number(e.target.value)) || 1))); setMessage("");}} /></label>
      {(product.combo2Price || product.combo3Price) && <p className="combo-quantity-note">Los combos aplican a 2 o 3 unidades. Si hay colores disponibles, podrás elegir uno para cada unidad en el formulario.</p>}
      </div>}
      {!product.hasColors && product.variants.length > 0 && (
        <fieldset className="product-variants"><legend>VARIANTE <span>— {v?.name || "Elige tu opción"}</span></legend>
          {product.variants.map((variant) => <button type="button" key={variant.id} aria-pressed={variantId === variant.id} disabled={variant.stock < 1} onClick={() => { setVariantId(variant.id); setQuantity(null); setMessage(""); }}>{variant.name}{variant.stock < 1 ? " · Agotado" : ""}</button>)}
        </fieldset>
      )}
      <div className="purchase-delivery-note free-shipping-banner"><Truck size={28} /><span><strong>¡ENVÍO GRATIS!</strong><strong>¡PAGO CONTRAENTREGA!</strong><small>A toda Colombia · Pagas al recibir</small></span></div>
      <div className="buy-actions" ref={purchaseAction}>
        <button
          className="button"
          onClick={add}
          disabled={price <= 0 || stock < (quantity ?? 1) || (quantity !== null && Boolean(!product.hasColors && product.variants.length && !v))}
        >
          <ShoppingBag size={18} />{" "}
          <span>{stock < 1 ? "Agotado" : "COMPRAR AHORA"}<small>{product.demo ? "Prueba el formulario" : "Pago contraentrega · Envío gratis"}</small></span>
        </button>
      </div>
      <ProductTestimonials reviews={product.reviews||[]} />
      <section className="product-warranty" aria-label="Garantía TecnoTop">
        <div className="warranty-seal"><ShieldCheck size={30} /></div>
        <div><strong>Garantía de 30 días</strong>
          <p>Cubre defectos de fábrica, productos dañados o incorrectos mediante reparación o cambio. <em>Recomendación:</em> graba un video al abrir y probar tu pedido para agilizar cualquier revisión.</p>
          <Link href="/politicas">Consulta las condiciones de garantía →</Link>
        </div>
      </section>
      <p className="shipping-note">
        <Check size={15} /> Revisa tu selección en el siguiente paso
      </p>
    </div>
  );
}

// Remount selection state when navigating to a different product.
export function AddToCart(props: Parameters<typeof ProductPurchase>[0]) {
  return <ProductPurchase key={props.product.id} {...props} />;
}
