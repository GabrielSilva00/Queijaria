"use client";

import Image from "next/image";
import { useLayoutEffect, useRef } from "react";

const interpolate = (from: number, to: number, progress: number) => from + (to - from) * progress;

export function HeroBrand({ source, name }: { source: string; name: string }) {
  const logoRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const logo = logoRef.current;
    const header = document.querySelector<HTMLElement>(".site-header[data-home-brand]");
    const destination = header?.querySelector<HTMLImageElement>(".brand-art");
    if (!logo || !header || !destination) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // The moving copy sits outside the hero so its path can cross the sticky header.
    const flyingLogo = logo.cloneNode(false) as HTMLImageElement;
    flyingLogo.className = "hero-brand-flight";
    flyingLogo.alt = "";
    flyingLogo.setAttribute("aria-hidden", "true");
    flyingLogo.hidden = true;
    document.body.append(flyingLogo);

    let frame = 0;
    function update() {
      if (!logo || !header || !destination) return;
      const start = logo.getBoundingClientRect();
      const end = destination.getBoundingClientRect();
      const distance = start.top - end.top;
      // On small screens the logo starts just below the sticky header.
      const available = distance + window.scrollY;
      const travel = Math.max(1, Math.min(available, Math.max(100, Math.min(170, start.height))));
      const fraction = Math.max(0, Math.min(1, 1 - distance / travel));
      const docked = fraction === 1;
      const flying = !motion.matches && fraction > 0 && !docked;

      header.toggleAttribute("data-brand-docked", docked);
      logo.toggleAttribute("data-brand-hidden", flying || docked);
      flyingLogo.hidden = !flying;
      if (!flying) return;

      const eased = fraction * fraction * (3 - 2 * fraction);
      const x = interpolate(start.left, end.left, eased);
      const y = interpolate(start.top, end.top, eased);
      const scaleX = interpolate(1, end.width / start.width, eased);
      const scaleY = interpolate(1, end.height / start.height, eased);
      flyingLogo.style.width = start.width + "px";
      flyingLogo.style.height = start.height + "px";
      flyingLogo.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scaleX}, ${scaleY})`;
    }

    function scheduleUpdate() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }

    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(logo);
    resize.observe(header);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    motion.addEventListener("change", scheduleUpdate);
    update();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      motion.removeEventListener("change", scheduleUpdate);
      resize.disconnect();
      flyingLogo.remove();
      header.removeAttribute("data-brand-docked");
      logo.removeAttribute("data-brand-hidden");
    };
  }, [source]);

  return <h1 id="hero-title" className="hero-brand">
    <Image ref={logoRef} src={source} width={1120} height={503}
      sizes="(max-width: 560px) calc(100vw - 36px), 550px" fetchPriority="high" alt={name} />
  </h1>;
}
