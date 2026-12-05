"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

type Point = { x: number; y: number };
type View = Point & { scale: number };
const initial: View = { x: 0, y: 0, scale: 1 };

export function ImageLightboxModal({ images, name, initialIndex, onClose }: { images: string[]; name: string; initialIndex: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, Point>());
  const viewRef = useRef<View>(initial);
  const [view, setView] = useState(initial);
  const [index, setIndex] = useState(initialIndex);
  const tap = useRef({ time: 0, x: 0, y: 0 });
  const gesture = useRef({ x: 0, y: 0, moved: false, multi: false });
  function update(next: View) {
    const box = surface.current?.getBoundingClientRect();
    const scale = Math.max(1, Math.min(3.5, next.scale));
    const maxX = (box?.width ?? 0) * (scale - 1) / 2;
    const maxY = (box?.height ?? 0) * (scale - 1) / 2;
    const bounded = { scale, x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) };
    viewRef.current = bounded; setView(bounded);
  }
  function zoom(scale: number, point?: Point) {
    const current = viewRef.current;
    const box = surface.current?.getBoundingClientRect();
    const ratio = Math.max(1, Math.min(3.5, scale)) / current.scale;
    const x = point && box ? point.x - box.left - box.width / 2 : 0;
    const y = point && box ? point.y - box.top - box.height / 2 : 0;
    update({ scale, x: x - (x - current.x) * ratio, y: y - (y - current.y) * ratio });
  }
  function choose(next: number) { setIndex(Math.max(0, Math.min(images.length - 1, next))); update(initial); points.current.clear(); tap.current.time = 0; }
  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el?.showModal();
    return () => { el?.close(); document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const el = surface.current;
    const prevent = (event: WheelEvent) => event.preventDefault();
    el?.addEventListener("wheel", prevent, { passive: false });
    return () => el?.removeEventListener("wheel", prevent);
  }, []);
  return <dialog ref={dialog} className="image-lightbox" aria-label={`Vista ampliada de ${name}`} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => {
    if (event.key === "ArrowLeft") { event.preventDefault(); choose(index - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); choose(index + 1); }
  }}>
    <div className="image-lightbox-toolbar"><span>{index + 1} / {images.length} · {view.scale.toFixed(1)}×</span><button type="button" aria-label="Reducir zoom" onClick={() => zoom(view.scale - .5)}><ZoomOut /></button><button type="button" aria-label="Ampliar imagen" onClick={() => zoom(view.scale + .5)}><ZoomIn /></button><button autoFocus type="button" aria-label="Cerrar visor" onClick={onClose}><X /></button></div>
    <div ref={surface} className="image-lightbox-surface" onWheel={event => zoom(viewRef.current.scale * Math.exp(-event.deltaY * .002), { x: event.clientX, y: event.clientY })} onPointerDown={event => {
      if (event.button !== 0) return;
      const point = { x: event.clientX, y: event.clientY };
      points.current.set(event.pointerId, point);
      if (points.current.size === 1) gesture.current = { ...point, moved: false, multi: false };
      else gesture.current.multi = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }} onPointerMove={event => {
      const old = points.current.get(event.pointerId); if (!old) return;
      const before = [...points.current.values()];
      const next = { x: event.clientX, y: event.clientY };
      points.current.set(event.pointerId, next);
      if (Math.hypot(next.x - gesture.current.x, next.y - gesture.current.y) > 8) gesture.current.moved = true;
      const after = [...points.current.values()];
      if (before.length === 2) {
        const distance = (p: Point[]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        const center = (p: Point[]) => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
        const a = center(before), b = center(after);
        zoom(viewRef.current.scale * distance(after) / Math.max(1, distance(before)), a);
        update({ ...viewRef.current, x: viewRef.current.x + b.x - a.x, y: viewRef.current.y + b.y - a.y });
      } else if (after.length === 1 && viewRef.current.scale > 1) update({ ...viewRef.current, x: viewRef.current.x + next.x - old.x, y: viewRef.current.y + next.y - old.y });
    }} onPointerUp={event => {
      if (!points.current.has(event.pointerId)) return;
      points.current.delete(event.pointerId);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      if (gesture.current.multi || gesture.current.moved || points.current.size) return;
      const now = Date.now();
      if (now - tap.current.time < 350 && Math.hypot(event.clientX - tap.current.x, event.clientY - tap.current.y) < 30) {
        zoom(viewRef.current.scale > 1 ? 1 : 2.5, { x: event.clientX, y: event.clientY }); tap.current.time = 0;
      } else { tap.current = { time: now, x: event.clientX, y: event.clientY }; if (event.target === event.currentTarget) onClose(); }
    }} onPointerCancel={event => { points.current.delete(event.pointerId); gesture.current.multi = true; }} onLostPointerCapture={event => points.current.delete(event.pointerId)}>
      <img src={images[index]} alt={`${name}, imagen ${index + 1}`} draggable={false} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }} />
    </div>
    {images.length > 1 && <><button type="button" className="image-lightbox-prev" disabled={index === 0} aria-label="Imagen anterior" onClick={() => choose(index - 1)}><ChevronLeft /></button><button type="button" className="image-lightbox-next" disabled={index === images.length - 1} aria-label="Imagen siguiente" onClick={() => choose(index + 1)}><ChevronRight /></button><div className="image-lightbox-thumbnails">{images.map((src, i) => <button type="button" key={`${src}-${i}`} aria-label={`Abrir imagen ${i + 1}`} aria-pressed={i === index} onClick={() => choose(i)}><img src={src} alt="" loading="lazy" /></button>)}</div></>}
  </dialog>;
}
