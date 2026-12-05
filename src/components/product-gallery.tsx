"use client";
import { useRef, useState, type PointerEvent } from "react";
import { ImageLightboxModal } from "./image-lightbox-modal";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";

export function ProductGallery({ images, name }: { images: string[]; name: string; stock: number }) {
  const [selected, setSelected] = useState(0), [offset, setOffset] = useState(0), [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; axis: "x" | "y" | null; reduced: boolean } | null>(null);
  const choose = (index: number) => { setSelected(Math.max(0, Math.min(images.length - 1, index))); setOffset(0); };
  const finish = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = drag.current;
    if (!start || e.pointerId !== start.id) return;
    if (!cancelled && start.axis === "x" && Math.abs(start.dx) > Math.min(60, e.currentTarget.clientWidth * .15)) choose(selected + (start.dx < 0 ? 1 : -1));
    if (!cancelled && !start.axis) setLightbox(true);
    drag.current = null; setDragging(false); setOffset(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  return <section className="product-gallery" aria-label={`Imágenes de ${name}`}>
    <div className="product-hero-image" onPointerDown={e => {
      if (!images.length || !e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, axis: null, reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches };
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={e => {
      const start = drag.current; if (!start || start.id !== e.pointerId) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!start.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) start.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (start.axis !== "x") return;
      start.dx = dx; setDragging(true);
      const atEdge = (selected === 0 && dx > 0) || (selected === images.length - 1 && dx < 0);
      setOffset(start.reduced ? 0 : Math.max(-e.currentTarget.clientWidth, Math.min(e.currentTarget.clientWidth, dx)) * (atEdge ? .15 : 1));
    }} onPointerUp={e => finish(e)} onPointerCancel={e => finish(e, true)} onLostPointerCapture={e => finish(e, true)}>
      {images.length > 1 && <><button type="button" className="gallery-arrow prev" disabled={selected === 0} aria-label="Imagen anterior" onClick={() => choose(selected - 1)}><ChevronLeft /></button><button type="button" className="gallery-arrow next" disabled={selected === images.length - 1} aria-label="Imagen siguiente" onClick={() => choose(selected + 1)}><ChevronRight /></button></>}
      {images.length ? <div className={`product-image-track${dragging ? " is-dragging" : ""}`} style={{ transform: `translateX(calc(-${selected * 100}% + ${offset}px))` }}>
        {images.map((image, index) => <div className="product-image-slide" key={`${image}-${index}`} aria-hidden={index !== selected}><img src={image} alt={`${name}, imagen ${index + 1}`} draggable={false} loading={index === 0 ? "eager" : "lazy"} /></div>)}
      </div> : <div className="product-no-image"><ImageIcon size={64} /><span>Imagen próximamente</span></div>}
    </div>
    {images.length > 0 && <button type="button" className="gallery-open-lightbox" onClick={() => setLightbox(true)}>Ampliar imagen</button>}
    {lightbox && <ImageLightboxModal images={images} name={name} initialIndex={selected} onClose={() => setLightbox(false)} />}
    {images.length > 1 && <div className="product-gallery-controls"><div className="product-thumbnails">{images.map((image, index) => <button type="button" key={`${image}-${index}`} aria-label={`Ver imagen ${index + 1}`} aria-pressed={selected === index} onClick={() => choose(index)}><img src={image} alt="" loading="lazy" /></button>)}</div></div>}
  </section>;
}
