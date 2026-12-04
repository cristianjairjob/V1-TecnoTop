"use client";
import { useState } from "react";
import { ImageIcon, Star } from "lucide-react";
import { ReviewAvatar } from "./review-avatar";
import { money } from "@/lib/catalog-format";
import { directCheckoutUrl } from "@/lib/direct-checkout";
import type { ProductPageContent } from "@/lib/product-page-content";
function ReviewPhoto({src,fallback}:{src:string;fallback:string}) {
 const [failed,setFailed]=useState<string[]>([]);
 const url=[src,fallback].find(s=>s&&!failed.includes(s));
 return <div className="visual-review-photo">{url?<img src={url} alt="Foto compartida en la reseña" loading="lazy" onError={()=>setFailed(v=>[...v,url])}/>:<div><ImageIcon size={40}/><span>Foto próximamente</span></div>}</div>;
}
export function VisualReviews({content,productId,image,price}:{content:ProductPageContent;productId:string;image:string;price:number}) {
 const reviews=content.visualReviews.filter(r=>r.visible);
 if(!reviews.length)return null;
 return <section className="visual-reviews" aria-label="Reseñas visuales de clientes"><header><span className="visual-reviews-pill">● CLIENTES REALES</span><h2>{content.visualReviewsTitle}</h2><p>{content.visualReviewsSummary}</p></header><div className="visual-reviews-grid" tabIndex={0} aria-label="Desliza para ver más reseñas">{reviews.map((r,i)=><article className="visual-review-card" key={i}><ReviewPhoto src={r.image} fallback={image}/><div className="visual-review-content"><div className="visual-review-author"><ReviewAvatar photo={r.photo} name={r.author}/><div><strong>{r.author}</strong><small>{r.country}</small><span className="visual-review-stars" aria-label={r.rating+' de 5 estrellas'}>{[1,2,3,4,5].map(n=><Star key={n} size={12} fill={n<=r.rating?'currentColor':'none'} aria-hidden="true"/>)}</span></div></div><p className="visual-review-comment" title={r.text}>{r.text}</p><div className="visual-review-buy"><div><small>Pagas al recibir</small><strong>{money(Number.isFinite(price)?price:0)}</strong></div><a href={directCheckoutUrl(productId,1,'')} onClick={e=>{const target=document.querySelector<HTMLElement>('.product-offers');if(target){e.preventDefault();target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});target.focus({preventScroll:true});}}}>Comprar</a></div></div></article>)}</div></section>;
}
