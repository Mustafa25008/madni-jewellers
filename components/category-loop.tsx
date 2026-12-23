"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function CategoryLoop({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = ref.current!;
    const links = Array.from(row.querySelectorAll("a"));
    if(links.length<2)return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    let step = 0, position = 0, frame = 0, previous = 0, resume = 0;
    let pointer: number | null = null;
    let start = 0, origin = 0, dragged = false, visible = false;
    const wrap = (n: number) => ((n % links.length) + links.length) % links.length;

    // Reposition each link only after it has completely left the viewport.
    function paint() {
      position = wrap(position);
      links.forEach((link, index) => {
        const slot = wrap(index - position + 1) - 1;
        link.style.transform = `translate3d(${(slot - index) * step}px,0,0)`;
      });
    }
    const sizes = new ResizeObserver(() => {
      links.forEach(link => link.style.removeProperty("transform"));
      step = links[1].getBoundingClientRect().left - links[0].getBoundingClientRect().left;
      if (step * (links.length-1) < row.clientWidth - 1) {step=0; position=0;}
      paint();
    });
    sizes.observe(row);
    function tick(now: number) {
      if (previous && step && pointer === null && now > resume) {
        position += Math.min(now - previous, 50) / 4600;
        paint();
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    function playback() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!signal.aborted && visible && !reduced.matches && !row.matches(":focus-within"))
        frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      playback();
    });
    observer.observe(row);
    reduced.addEventListener("change", playback, { signal });
    row.addEventListener("focusin", event => {
      playback();
      const link = event.target as HTMLAnchorElement;
      if (link.matches(":focus-visible")) {
        position = links.indexOf(link);
        paint();
      }
    }, { signal });
    row.addEventListener("focusout", () => queueMicrotask(playback), { signal });
    row.addEventListener("pointerdown", e => {
      if (!step || !e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      start = e.clientX;
      origin = position;
      dragged = false;
    }, { signal });
    row.addEventListener("pointermove", e => {
      if (pointer !== e.pointerId || !step) return;
      const delta = start - e.clientX;
      if (!dragged && Math.abs(delta) < 6) return;
      if (!dragged) row.setPointerCapture(e.pointerId);
      dragged = true;
      position = origin + delta / step;
      paint();
    }, { signal });
    function release(e: PointerEvent) {
      if (pointer !== e.pointerId) return;
      pointer = null;
      resume = performance.now() + 1200;
      if (dragged && row.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    }
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
    row.addEventListener("click", e => {
      if (dragged && e.detail) { e.preventDefault(); e.stopPropagation(); }
    }, { capture: true, signal });
    row.addEventListener("wheel", e => {
      if (!step || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      position += e.deltaX / step;
      resume = performance.now() + 1200;
      paint();
    }, { passive: false, signal });
    row.dataset.loop = "";
    return () => {
      controller.abort();
      observer.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
      delete row.dataset.loop;
      links.forEach(link => link.style.removeProperty("transform"));
    };
  }, []);

  return <div ref={ref} className="categories">{children}</div>;
}
