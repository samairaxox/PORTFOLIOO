"use client";

import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

const ZOOM = 2;
const DIAMETER = 172;
const HANDLE_REACH = 84;
const EASTER_EGGS = [
  "Curiosity is my favourite skill.",
  "Always building, always learning.",
  "You looked a little closer.",
];

export default function OpticalHeadline({ id }: { id: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const frame = useRef(0);
  const dragging = useRef(false);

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
  }, []);

  const animate = useCallback(() => {
    frame.current = 0;
    const host = hostRef.current;
    const lens = lensRef.current;
    const zoom = zoomRef.current;
    if (!host || !lens || !zoom) return;
    const rect = host.getBoundingClientRect();
    const radius = (lens.getBoundingClientRect().width || DIAMETER) / 2;
    const follow = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.2;
    current.current.x += (target.current.x - current.current.x) * follow;
    current.current.y += (target.current.y - current.current.y) * follow;
    lens.style.transform = `translate3d(${current.current.x - radius}px, ${current.current.y - radius}px, 0)`;
    zoom.style.left = `${radius - current.current.x * ZOOM}px`;
    zoom.style.top = `${radius - current.current.y * ZOOM}px`;
    zoom.style.width = `${rect.width}px`;
    zoom.style.height = `${rect.height}px`;
    if (Math.abs(target.current.x - current.current.x) + Math.abs(target.current.y - current.current.y) > 0.35) {
      frame.current = requestAnimationFrame(animate);
    } else {
      current.current = { ...target.current };
    }
  }, []);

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

  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") setTargetFromPoint(event.clientX, event.clientY);
  };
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

  return <div ref={hostRef} className="optical-headline" onPointerMove={movePointer} onPointerLeave={leaveArea}>
    {title(id)}
    {EASTER_EGGS.map((message, index) => <span key={message} aria-hidden="true" className={`optical-headline__note optical-headline__note--${index + 1}`}>{message}</span>)}
    <div ref={lensRef} className="optical-lens">
      <button className="optical-lens__handle" type="button" aria-label="Move magnifying glass. Use arrow keys to explore the headline and Home to reset." onPointerDown={startDrag} onPointerMove={dragMove} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={moveWithKeys} />
      <div className="optical-lens__rim">
        <div className="optical-lens__glass">
          <div ref={zoomRef} className="optical-lens__copy" aria-hidden="true">
            {title()}
            {EASTER_EGGS.map((message, index) => <span key={message} className={`optical-headline__note optical-headline__note--${index + 1}`}>{message}</span>)}
          </div>
          <span className="optical-lens__reflection" />
        </div>
      </div>
    </div>
    <ul className="optical-headline__accessible" aria-label="Messages revealed by the magnifying glass">
      {EASTER_EGGS.map((message) => <li key={message}>{message}</li>)}
    </ul>
    <span className="optical-headline__hint" aria-hidden="true">MOVE CLOSER <i>↗</i></span>
  </div>;
}
