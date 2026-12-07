"use client";

import { useEffect, useRef, useState } from "react";

export default function LiquidHeadline({ id }: { id: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const text = textRef.current;
    const canvas = canvasRef.current;
    if (!host || !text || !canvas) return;

    let renderer: import("./liquid-text-shader").LiquidTextRenderer | null = null;
    let visible = false;
    let loading = false;
    let destroyed = false;
    let intersection: IntersectionObserver | null = null;
    const scroller = host.closest(".professional-site") ?? window;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touchMode = window.matchMedia("(hover: none)");

    const supportsEffect = () => !reducedMotion.matches && !touchMode.matches && window.innerWidth > 700;
    const activate = async () => {
      if (!visible || !supportsEffect() || renderer || loading || destroyed) return;
      loading = true;
      try {
        await document.fonts.ready;
        const { createLiquidTextRenderer } = await import("./liquid-text-shader");
        if (destroyed || !visible || !supportsEffect()) return;
        renderer = createLiquidTextRenderer(canvas, host, text);
        setReady(Boolean(renderer));
        renderer?.setActive(true);
      } catch {
        // Keep the crisp semantic heading if WebGL or its lazy chunk is unavailable.
      } finally {
        loading = false;
      }
    };
    const checkBounds = () => {
      const rect = host.getBoundingClientRect();
      visible = rect.bottom > 0 && rect.top < window.innerHeight;
      if (renderer) renderer.setActive(visible);
      else if (visible) void activate();
    };
    const setMode = () => {
      if (supportsEffect()) void activate();
      else {
        renderer?.destroy();
        renderer = null;
        setReady(false);
      }
    };
    if ("IntersectionObserver" in window) {
      intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (renderer) renderer.setActive(visible);
        else if (visible) void activate();
      }, { rootMargin: "160px 0px" });
      intersection.observe(host);
    } else {
      scroller.addEventListener("scroll", checkBounds, { passive: true });
      checkBounds();
    }
    reducedMotion.addEventListener("change", setMode);
    touchMode.addEventListener("change", setMode);
    window.addEventListener("resize", setMode, { passive: true });

    return () => {
      destroyed = true;
      intersection?.disconnect();
      scroller.removeEventListener("scroll", checkBounds);
      reducedMotion.removeEventListener("change", setMode);
      touchMode.removeEventListener("change", setMode);
      window.removeEventListener("resize", setMode);
      renderer?.destroy();
    };
  }, []);

  return <div ref={hostRef} className={`liquid-headline${ready ? " is-ready" : ""}`}>
    <h2 ref={textRef} id={id} className="liquid-headline__fallback"><span>LET&apos;S</span><span className="liquid-headline__accent">TALK.</span></h2>
    <canvas ref={canvasRef} className="liquid-headline__canvas" aria-hidden="true" />
  </div>;
}
