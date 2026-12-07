"use client";

import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

const ZOOM = 2;
const DIAMETER = 146;
const HANDLE_REACH = 74;
const EASTER_EGGS = [
  "Curiosity is my favourite skill.",
  "Always building, always learning.",
  "You looked a little closer.",
];

export default function OpticalHeadline({ id }: { id: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const opticalRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const frame = useRef(0);
  const dragging = useRef(false);

  const animate = useCallback(() => {
    frame.current = 0;
    const host = hostRef.current;
    const lens = lensRef.current;
    const optical = opticalRef.current;
    const zoom = zoomRef.current;
    if (!host || !lens || !optical || !zoom) return;
    const rect = host.getBoundingClientRect();
    const lensRect = lens.getBoundingClientRect();
    const opticalRect = optical.getBoundingClientRect();
    const radius = (lensRect.width || DIAMETER) / 2;
    const insetX = opticalRect.left - lensRect.left;
    const insetY = opticalRect.top - lensRect.top;
    const follow = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.2;
    current.current.x += (target.current.x - current.current.x) * follow;
    current.current.y += (target.current.y - current.current.y) * follow;
    lens.style.left = `${current.current.x}px`;
    lens.style.top = `${current.current.y}px`;
    // The zoom copy is scaled from its top-left origin. Offset its origin by
    // the full scaled distance so the point under the lens stays aligned.
    zoom.style.left = `${(radius - insetX - current.current.x) * ZOOM}px`;
    zoom.style.top = `${(radius - insetY - current.current.y) * ZOOM}px`;
    zoom.style.width = `${rect.width}px`;
    zoom.style.height = `${rect.height}px`;
    if (Math.abs(target.current.x - current.current.x) + Math.abs(target.current.y - current.current.y) > 0.35) {
      frame.current = requestAnimationFrame(animate);
    } else {
      current.current = { ...target.current };
    }
  }, []);

  const setTargetFromPoint = useCallback((clientX: number, clientY: number) => {
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const radius = (lensRef.current?.getBoundingClientRect().width ?? DIAMETER) / 2;
    const minX = Math.min(radius, rect.width / 2);
    const minY = Math.min(radius, rect.height / 2);
    target.current = {
      x: Math.max(minX, Math.min(rect.width - radius - HANDLE_REACH, clientX - rect.left)),
      y: Math.max(minY, Math.min(rect.height - radius - HANDLE_REACH, clientY - rect.top)),
    };
    if (!frame.current) frame.current = requestAnimationFrame(animate);
  }, [animate]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const placeAtRest = () => {
      const rect = host.getBoundingClientRect();
      const radius = (lensRef.current?.getBoundingClientRect().width ?? DIAMETER) / 2;
      target.current = {
        x: Math.max(Math.min(radius, rect.width / 2), Math.min(rect.width - radius - HANDLE_REACH, rect.width * 0.74)),
        y: Math.max(Math.min(radius, rect.height / 2), Math.min(rect.height - radius - HANDLE_REACH, rect.height * 0.48)),
      };
      current.current = { ...target.current };
      const lens = lensRef.current;
      const optical = opticalRef.current;
      const zoom = zoomRef.current;
      if (lens) {
        lens.style.left = `${current.current.x}px`;
        lens.style.top = `${current.current.y}px`;
      }
      if (zoom && lens && optical) {
        const lensRect = lens.getBoundingClientRect();
        const opticalRect = optical.getBoundingClientRect();
        zoom.style.left = `${(radius - (opticalRect.left - lensRect.left) - current.current.x) * ZOOM}px`;
        zoom.style.top = `${(radius - (opticalRect.top - lensRect.top) - current.current.y) * ZOOM}px`;
        zoom.style.width = `${rect.width}px`;
        zoom.style.height = `${rect.height}px`;
      }
      if (!frame.current) frame.current = requestAnimationFrame(animate);
    };
    placeAtRest();
    const observer = new ResizeObserver(placeAtRest);
    observer.observe(host);
    return () => {
      observer.disconnect();
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [animate]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch" && !dragging.current) {
        setTargetFromPoint(event.clientX, event.clientY);
      }
    };
    // Keep mousemove as a fallback for browsers/input bridges that synthesize
    // mouse events without Pointer Events. Both listeners live on the parent.
    const handleMouseMove = (event: globalThis.MouseEvent) => {
      if (!dragging.current) setTargetFromPoint(event.clientX, event.clientY);
    };
    host.addEventListener("pointermove", handlePointerMove, { capture: true, passive: true });
    host.addEventListener("mousemove", handleMouseMove, { capture: true, passive: true });
    return () => {
      host.removeEventListener("pointermove", handlePointerMove, true);
      host.removeEventListener("mousemove", handleMouseMove, true);
    };
  }, [setTargetFromPoint]);

  const leaveArea = () => {
    if (dragging.current) return;
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    setTargetFromPoint(rect.left + rect.width * 0.74, rect.top + rect.height * 0.48);
  };
  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setTargetFromPoint(event.clientX, event.clientY);
  };
  const dragMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragging.current) setTargetFromPoint(event.clientX, event.clientY);
  };
  const endDrag = () => {
    dragging.current = false;
    leaveArea();
  };
  const moveWithKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    const direction = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] }[event.key];
    if (event.key === "Home") {
      event.preventDefault();
      leaveArea();
    } else if (direction) {
      event.preventDefault();
      const host = hostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      setTargetFromPoint(rect.left + target.current.x + direction[0], rect.top + target.current.y + direction[1]);
    }
  };

  const title = (headlineId?: string) => <h2 id={headlineId} className="optical-headline__title"><span>LET&apos;S</span><span className="optical-headline__accent">TALK.</span></h2>;

  return <div ref={hostRef} className="optical-headline" onPointerLeave={leaveArea}>
    {title(id)}
    {EASTER_EGGS.map((message, index) => <span key={message} aria-hidden="true" className={`optical-headline__note optical-headline__note--${index + 1}`}>{message}</span>)}
    <div ref={lensRef} className="optical-lens">
      <div ref={opticalRef} className="optical-lens__optical" aria-hidden="true">
        <div ref={zoomRef} className="optical-lens__copy">
          {title()}
          {EASTER_EGGS.map((message, index) => <span key={message} className={`optical-headline__note optical-headline__note--${index + 1}`}>{message}</span>)}
        </div>
      </div>
      <div className="optical-lens__frame" aria-hidden="true" />
      <button className="optical-lens__handle" type="button" aria-label="Move magnifying glass. Use arrow keys to explore the headline and Home to reset." onPointerDown={startDrag} onPointerMove={dragMove} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={moveWithKeys} />
    </div>
    <ul className="optical-headline__accessible" aria-label="Messages revealed by the magnifying glass">
      {EASTER_EGGS.map((message) => <li key={message}>{message}</li>)}
    </ul>
    <span className="optical-headline__hint" aria-hidden="true">MOVE CLOSER <i>↗</i></span>
  </div>;
}
