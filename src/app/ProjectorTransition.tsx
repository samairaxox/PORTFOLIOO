"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type Direction = "in" | "out";
type ProjectionGeometry = { x: number; y: number; scale: number };

export default function ProjectorTransition({
  direction,
  onSkip,
  onGeometry,
}: {
  direction: Direction;
  onSkip: () => void;
  onGeometry: (geometry: ProjectionGeometry) => void;
}) {
  const projectorRef = useRef<SVGSVGElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const [scene, setScene] = useState({ width: 0, height: 0, lensX: 0, lensY: 0, left: 0, top: 0, right: 0, bottom: 0, screenWidth: 0, screenHeight: 0 });

  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onSkip();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onSkip]);

  useLayoutEffect(() => {
    const measure = () => {
      const projector = projectorRef.current?.getBoundingClientRect();
      if (!projector || !window.innerWidth || !window.innerHeight) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const share = window.matchMedia("(max-width: 700px)").matches ? 0.88 : 0.62;
      const screenWidth = width * share;
      const screenHeight = height * share;
      const left = (width - screenWidth) / 2;
      const top = (height - screenHeight) / 2;
      onGeometry({ x: left, y: top, scale: share });
      setScene({
        width,
        height,
        lensX: projector.left + (222 / 270) * projector.width,
        lensY: projector.top + (122 / 198) * projector.height,
        left,
        top,
        right: left + screenWidth,
        bottom: top + screenHeight,
        screenWidth,
        screenHeight,
      });
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
    };
  }, [onGeometry]);

  const topPanel = { height: `${scene.top}px` };
  const bottomPanel = { top: `${scene.bottom}px` };
  const leftPanel = { top: `${scene.top}px`, width: `${scene.left}px`, height: `${Math.max(0, scene.bottom - scene.top)}px` };
  const rightPanel = { top: `${scene.top}px`, left: `${scene.right}px`, height: `${Math.max(0, scene.bottom - scene.top)}px` };
  const beam = scene.width ? `M ${scene.lensX} ${scene.lensY} L ${scene.left} ${scene.top} L ${scene.right} ${scene.top} L ${scene.right} ${scene.bottom} L ${scene.left} ${scene.bottom} Z` : "";

  return (
    <div className={`projector-transition projector-transition--${direction}`} role="group" aria-label={direction === "in" ? "Entering professional portfolio" : "Returning to interactive portfolio"} style={{
      "--curtain-top": `${scene.top}px`,
      "--curtain-bottom": `${scene.bottom}px`,
      "--curtain-left": `${scene.left}px`,
      "--curtain-right": `${scene.right}px`,
      "--screen-x": `${scene.left}px`,
      "--screen-y": `${scene.top}px`,
      "--screen-w": `${scene.screenWidth}px`,
      "--screen-h": `${scene.screenHeight}px`,
    } as CSSProperties}>
      <div className="projector-transition__curtain" aria-hidden="true" />
      <div className="projector-curtain projector-curtain--top" style={topPanel} aria-hidden="true" />
      <div className="projector-curtain projector-curtain--bottom" style={bottomPanel} aria-hidden="true" />
      <div className="projector-curtain projector-curtain--left" style={leftPanel} aria-hidden="true" />
      <div className="projector-curtain projector-curtain--right" style={rightPanel} aria-hidden="true" />

      <svg className="projector-beam" viewBox={`0 0 ${scene.width || 1} ${scene.height || 1}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="projector-beam-fill" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#f4d7a5" stopOpacity=".25" />
            <stop offset=".45" stopColor="#f7dba9" stopOpacity=".115" />
            <stop offset="1" stopColor="#fff0ce" stopOpacity=".055" />
          </linearGradient>
          <filter id="projector-beam-soft"><feGaussianBlur stdDeviation="13" /></filter>
        </defs>
        {beam && <>
          <path d={beam} fill="#f5d4a0" opacity=".17" filter="url(#projector-beam-soft)" />
          <path d={beam} fill="url(#projector-beam-fill)" />
          <path d={beam} fill="none" stroke="#ffe7bf" strokeOpacity=".13" strokeWidth="1" />
        </>}
      </svg>

      <div className="projector-screen" aria-hidden="true">
        <div className="projector-screen__flicker" />
      </div>

      <svg ref={projectorRef} className="cinema-projector" viewBox="0 0 270 198" role="img" aria-label="A vintage ivory film projector illuminating the portfolio">
        <defs>
          <linearGradient id="projector-body" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff4df"/><stop offset=".45" stopColor="#ddc8ac"/><stop offset="1" stopColor="#987d72"/></linearGradient>
          <linearGradient id="projector-side" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#c5a991"/><stop offset="1" stopColor="#705b58"/></linearGradient>
          <radialGradient id="projector-lens"><stop stopColor="#fff9e8"/><stop offset=".38" stopColor="#f8d99f"/><stop offset="1" stopColor="#c48b58"/></radialGradient>
          <linearGradient id="projector-reel" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f8ead1"/><stop offset=".56" stopColor="#aa8c7c"/><stop offset="1" stopColor="#54434a"/></linearGradient>
          <filter id="projector-shadow" x="-30%" y="-40%" width="170%" height="190%"><feGaussianBlur in="SourceAlpha" stdDeviation="6"/><feOffset dy="7"/><feComponentTransfer><feFuncA type="linear" slope=".32"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <ellipse cx="126" cy="183" rx="108" ry="10" fill="#0d070a" opacity=".42" />
        <g filter="url(#projector-shadow)">
          <g className="cinema-projector__reel cinema-projector__reel--back">
            <circle cx="83" cy="54" r="37" fill="url(#projector-reel)" stroke="#705a55" strokeWidth="3" />
            <circle cx="83" cy="54" r="29" fill="#33272b" stroke="#ead8c1" strokeOpacity=".7" strokeWidth="1.5" />
            <circle cx="83" cy="54" r="7" fill="#e7d1b2" />
            <path d="M83 29v18m0 14v18M58 54h18m14 0h18M65 36l13 13m10 10 13 13m-38 0 13-13m10-10 13-13" stroke="#e8d5bb" strokeWidth="3" strokeLinecap="round" opacity=".72" />
          </g>
          <g className="cinema-projector__reel cinema-projector__reel--front">
            <circle cx="151" cy="48" r="31" fill="url(#projector-reel)" stroke="#705a55" strokeWidth="3" />
            <circle cx="151" cy="48" r="24" fill="#392b31" stroke="#ead8c1" strokeOpacity=".7" strokeWidth="1.5" />
            <circle cx="151" cy="48" r="6" fill="#e7d1b2" />
            <path d="M151 28v14m0 12v14M131 48h14m12 0h14m-34-14 10 10m8 8 10 10m-28 0 10-10m8-8 10-10" stroke="#e8d5bb" strokeWidth="2.5" strokeLinecap="round" opacity=".72" />
          </g>
          <path d="M74 86q38-25 81-7l5 16H80z" fill="#665054" stroke="#c9ad96" strokeWidth="2" />
          <path d="M36 96q0-12 14-15l114-2q18 1 23 18l-4 52q-2 16-18 18l-112 3q-16 0-18-16z" fill="url(#projector-body)" stroke="#fff0da" strokeWidth="2" />
          <path d="M42 151q66 8 137-2l-3 15q-65 13-130 3z" fill="url(#projector-side)" opacity=".86" />
          <path d="M55 103q50-12 105-3" fill="none" stroke="#fff7e9" strokeWidth="3" strokeLinecap="round" opacity=".75" />
          <rect x="79" y="115" width="61" height="24" rx="5" fill="#70575a" stroke="#f4e4ce" strokeWidth="1.5" />
          <path d="M86 121h47M86 127h34M86 133h42" stroke="#ead8c5" strokeOpacity=".58" strokeWidth="1" />
          <circle cx="57" cy="130" r="8" fill="#80696a" stroke="#f3e0c8" strokeWidth="2" />
          <circle cx="57" cy="130" r="3" fill="#f4d9ac" />
          <path d="M183 107h30l17 8v25l-20 7h-31z" fill="url(#projector-side)" stroke="#f3dfc4" strokeWidth="2" />
          <path d="M213 111h18l20 7v18l-19 7h-19z" fill="#59434a" stroke="#c6a68a" strokeWidth="2" />
          <circle cx="222" cy="122" r="12" fill="#8d655b" stroke="#ead5b7" strokeWidth="2" />
          <circle cx="222" cy="122" r="7" fill="url(#projector-lens)" />
          <circle cx="222" cy="122" r="3" fill="#fff8df" />
          <path d="M92 171v8m64-8v8" stroke="#695358" strokeWidth="6" strokeLinecap="round" />
          <path d="M78 181h34m27 0h27" stroke="#d7c1a8" strokeWidth="2" strokeLinecap="round" />
        </g>
        <text x="101" y="155" fill="#f7e9d6" fontSize="5" fontFamily="Arial, sans-serif" letterSpacing="1.2">S.S. · 16 MM</text>
      </svg>

      <div className="projector-transition__caption" aria-hidden="true"><span>AN ORIGINAL PORTFOLIO, IN A NEW LIGHT</span><i /></div>
      <button ref={skipRef} className="projector-transition__skip" type="button" onClick={onSkip}>Skip transition <span aria-hidden="true">↗</span></button>
      <span className="projector-transition__sr" role="status">{direction === "in" ? "Projecting the professional portfolio." : "Returning to the interactive desktop."}</span>
    </div>
  );
}
