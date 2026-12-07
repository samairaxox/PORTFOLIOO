"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { professionalLinks } from "./professional-data";
import OpticalHeadline from "./OpticalHeadline";

export default function ProfessionalFooter({ onOpenInteractive }: { onOpenInteractive: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!("IntersectionObserver" in window)) {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(professionalLinks.email);
      setCopyState("copied");
    } catch {
      const input = document.createElement("textarea");
      input.value = professionalLinks.email;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      setCopyState(copied ? "copied" : "error");
    }
    window.setTimeout(() => setCopyState("idle"), 1900);
  };

  const magnet = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-7, Math.min(7, (event.clientX - rect.left - rect.width / 2) * 0.08));
    const y = Math.max(-5, Math.min(5, (event.clientY - rect.top - rect.height / 2) * 0.08));
    event.currentTarget.style.setProperty("--mag-x", `${x}px`);
    event.currentTarget.style.setProperty("--mag-y", `${y}px`);
  };

  const resetMagnet = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--mag-x", "0px");
    event.currentTarget.style.setProperty("--mag-y", "0px");
  };

  return <footer className="pro-contact" id="contact" aria-labelledby="pro-contact-title">
    <div className="pro-contact__frame">
      <div className="pro-contact__masthead"><span>07 <i>—</i> CONTACT</span><span>GOOD THINGS START WITH A CONVERSATION</span></div>
      <div ref={stageRef} className={`pro-contact__stage${entered ? " is-entered" : ""}`}>
        <div className="pro-contact__headline">
          <p className="pro-contact__eyebrow">A THOUGHT, A QUESTION, A NEW IDEA</p>
          <OpticalHeadline id="pro-contact-title" />
        </div>
        <aside className="pro-contact__details" aria-label="Contact Samaira">
          <p className="pro-contact__closing">Have something thoughtful in mind?<br/><em>I’d love to hear about it.</em></p>
          <div className="pro-contact__email-row">
            <a className="pro-contact__email-link pro-contact__magnetic" href={`mailto:${professionalLinks.email}`} onPointerMove={magnet} onPointerLeave={resetMagnet}>
              <span>{professionalLinks.email}</span><b aria-hidden="true">↗</b>
            </a>
            <button className={`pro-contact__copy pro-contact__magnetic${copyState === "copied" ? " is-copied" : ""}`} type="button" onClick={copyEmail} onPointerMove={magnet} onPointerLeave={resetMagnet} aria-live="polite">
              {copyState === "copied" ? "COPIED ✓" : copyState === "error" ? "COPY FAILED" : "COPY EMAIL"}
            </button>
          </div>
          <div className="pro-contact__channels" aria-label="Other contact links">
            <a className="pro-contact__magnetic" href={professionalLinks.github} target="_blank" rel="noreferrer" onPointerMove={magnet} onPointerLeave={resetMagnet}><span>GITHUB</span><b aria-hidden="true">↗</b></a>
            <a className="pro-contact__magnetic" href={professionalLinks.linkedin} target="_blank" rel="noreferrer" onPointerMove={magnet} onPointerLeave={resetMagnet}><span>LINKEDIN</span><b aria-hidden="true">↗</b></a>
            <a className="pro-contact__magnetic" href={professionalLinks.resume} target="_blank" rel="noreferrer" onPointerMove={magnet} onPointerLeave={resetMagnet}><span>VIEW RÉSUMÉ</span><b aria-hidden="true">↗</b></a>
            <a className="pro-contact__magnetic" href={professionalLinks.resume} download="Samaira-Sharma-Resume.pdf" onPointerMove={magnet} onPointerLeave={resetMagnet}><span>DOWNLOAD PDF</span><b aria-hidden="true">↓</b></a>
          </div>
        </aside>
      </div>
      <div className="pro-contact__bottom">
        <span>© 2026 SAMAIRA SHARMA</span>
        <span className="pro-contact__signature">DESIGNED &amp; DEVELOPED BY <b>SAMAIRA</b></span>
        <div className="pro-contact__bottom-actions">
          <button type="button" onClick={onOpenInteractive}>INTERACTIVE VIEW</button>
          <a href="#professional-top">BACK TO TOP <b aria-hidden="true">↑</b></a>
        </div>
      </div>
    </div>
  </footer>;
}
