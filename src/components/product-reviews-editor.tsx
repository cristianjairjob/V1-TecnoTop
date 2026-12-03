"use client";
import type { ProductPageContent } from "@/lib/product-page-content";
type Reviews=ProductPageContent["reviews"];
export function ProductReviewsEditor({value,onChange}:{value:Reviews;onChange:(v:Reviews)=>void}) {
 const update=(i:number,patch:Partial<Reviews[number]>)=>onChange(value.map((r,n)=>n===i?{...r,...patch}:r));
 return <section className="span-two"><h3>Reseñas de este producto</h3><p>Edita autor, texto y calificación. Una lista vacía oculta el carrusel.</p>{value.map((r,i)=><fieldset key={i}><legend>Reseña {i+1}</legend><label>Autor<input maxLength={100} required value={r.author} onChange={e=>update(i,{author:e.target.value})}/></label><label>Calificación<select value={r.rating} onChange={e=>update(i,{rating:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} estrellas</option>)}</select></label><label>Texto<textarea required maxLength={2500} rows={3} value={r.text} onChange={e=>update(i,{text:e.target.value})}/></label><button type="button" onClick={()=>onChange(value.filter((_,n)=>n!==i))}>Eliminar reseña</button></fieldset>)}<button type="button" disabled={value.length>=50} onClick={()=>onChange([...value,{author:"",text:"",rating:5}])}>Agregar reseña</button></section>;
}
