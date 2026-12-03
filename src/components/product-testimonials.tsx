"use client";
import { ReviewAvatar } from "./review-avatar";
import { useEffect, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, Star } from "lucide-react";
import type { ProductPageContent } from "@/lib/product-page-content";
export function ProductTestimonials({reviews}:{reviews:ProductPageContent["reviews"]}) {
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false);
 useEffect(()=>{if(reviews.length<2||paused||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=setInterval(()=>setIndex(i=>(i+1)%reviews.length),5000);return()=>clearInterval(timer);},[reviews.length,paused]);
 if(!reviews.length)return null;
 const active=index%reviews.length;
 return <section className="product-testimonials" aria-label="Opiniones de clientes" aria-roledescription="carrusel" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false);}}>
 <div className="testimonial-window"><div className="testimonial-track" style={{transform:`translateX(-${active*100}%)`}}>{reviews.map((r,i)=><article key={i} aria-hidden={i!==active}><strong><ReviewAvatar photo={r.photo} x={r.photoX} y={r.photoY} name={r.author}/>{r.author} <BadgeCheck size={18} aria-hidden="true"/></strong><div className="testimonial-stars" aria-label={r.rating+" de 5 estrellas"}>{[1,2,3,4,5].map(n=><Star key={n} size={14} fill={n<=r.rating?"currentColor":"none"} aria-hidden="true"/>)}<span>{r.rating.toFixed(1)}</span></div><p>{r.text}</p></article>)}</div></div>
 {reviews.length>1&&<><button type="button" className="testimonial-prev" aria-label="Reseña anterior" onClick={()=>setIndex((active-1+reviews.length)%reviews.length)}><ChevronLeft/></button><button type="button" className="testimonial-next" aria-label="Reseña siguiente" onClick={()=>setIndex((active+1)%reviews.length)}><ChevronRight/></button></>}
 </section>;
}
