import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";

export type View = { x: number; y: number; k: number };
type Pad = { l: number; r: number; t: number; b: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Wheel, pinch and drag for a drawing of `content` size inside a container.
 * `pad` reserves room for floating panels, so "Fit" centres the drawing in the free area.
 */
export function usePanZoom(content: { w: number; h: number }, pad: (width: number) => Pad, canPan = true) {
  // One finger or the mouse pans only while the Hand tool is on; wheel and pinch always zoom.
  const panRef = useRef(canPan);
  panRef.current = canPan;
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.5 });
  const [fitK, setFitK] = useState(0.5);
  const fitRef = useRef(0.5);
  const padRef = useRef(pad);
  padRef.current = pad;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ active: false, travelled: 0 });
  const [dragging, setDragging] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const anim = useRef(0);
  // True while the view is still the fitted one, so a layout change may fit again without undoing a zoom.
  const untouched = useRef(true);
  const stop = useCallback(() => cancelAnimationFrame(anim.current), []);
  useEffect(() => stop, [stop]);

  const area = useCallback(() => {
    const el = ref.current;
    if (!el) return null;
    const { width, height } = el.getBoundingClientRect();
    const p = padRef.current(width);
    return { l: p.l, t: p.t, w: Math.max(80, width - p.l - p.r), h: Math.max(80, height - p.t - p.b) };
  }, []);

  const fit = useCallback(() => {
    const a = area();
    if (!a) return;
    const k = Math.min(a.w / content.w, a.h / content.h);
    stop();
    fitRef.current = k;
    untouched.current = true;
    setFitK(k);
    setView({ k, x: a.l + (a.w - content.w * k) / 2, y: a.t + (a.h - content.h * k) / 2 });
  }, [area, stop, content.w, content.h]);

  /** Glides to a view; jumps for visitors who asked for reduced motion. */
  const glide = useCallback(
    (to: View) => {
      stop();
      untouched.current = false;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setView(to);
        return;
      }
      const from = viewRef.current;
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 750);
        const e = 1 - Math.pow(1 - p, 3);
        setView({ k: from.k + (to.k - from.k) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
        if (p < 1) anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [stop],
  );

  /** Pans and zooms onto a rectangle of the drawing: `factor` times the fit zoom, less if the rectangle needs room. */
  const focusRect = useCallback(
    (rect: { x: number; y: number; w: number; h: number }, factor: number) => {
      const a = area();
      if (!a) return;
      const fitScale = Math.min(a.w / content.w, a.h / content.h);
      const k = clamp(
        Math.min(fitScale * factor, (a.w * 0.7) / Math.max(1, rect.w), (a.h * 0.7) / Math.max(1, rect.h)),
        fitScale,
        fitScale * 16,
      );
      glide({ k, x: a.l + a.w / 2 - (rect.x + rect.w / 2) * k, y: a.t + a.h / 2 - (rect.y + rect.h / 2) * k });
    },
    [area, glide, content.w, content.h],
  );

  /** Glides a point of the drawing to the centre of the free area, keeping the zoom. */
  const panTo = useCallback(
    (cx: number, cy: number) => {
      const a = area();
      if (!a) return;
      const k = viewRef.current.k;
      glide({ k, x: a.l + a.w / 2 - cx * k, y: a.t + a.h / 2 - cy * k });
    },
    [area, glide],
  );

  /** Fits again only while the visitor has not zoomed or panned, for when the floating panels change size. */
  const refit = useCallback(() => {
    if (untouched.current) fit();
  }, [fit]);

  useLayoutEffect(fit, [fit]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = el.clientWidth;
    let height = el.clientHeight;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width && el.clientHeight === height) return;
      width = el.clientWidth;
      height = el.clientHeight;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  // Zoom keeps the point under the cursor (or between two fingers) where it is.
  const zoomAt = useCallback((px: number, py: number, factor: number) => {
    stop();
    untouched.current = false;
    setView((v) => {
      const k = clamp(v.k * factor, fitRef.current * 0.5, fitRef.current * 16);
      const r = k / v.k;
      return { k, x: px - (px - v.x) * r, y: py - (py - v.y) * r };
    });
  }, [stop]);

  const zoomBy = useCallback(
    (factor: number) => {
      const a = area();
      if (a) zoomAt(a.l + a.w / 2, a.t + a.h / 2, factor);
    },
    [area, zoomAt],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Native listener: React's onWheel is passive and cannot stop the page from scrolling.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const rect = el.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-dy * (e.ctrlKey ? 0.008 : 0.0015)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stop();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) drag.current = { active: false, travelled: 0 };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    const el = ref.current;
    if (!prev || !el) return;
    const next = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 1) {
      if (!panRef.current) return;
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      drag.current.travelled += Math.abs(dx) + Math.abs(dy);
      // A press only becomes a drag after a few pixels, so a click still reaches a box.
      if (!drag.current.active && drag.current.travelled > 4) {
        drag.current.active = true;
        untouched.current = false;
        setDragging(true);
        el.setPointerCapture(e.pointerId);
      }
      if (drag.current.active) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const rect = el.getBoundingClientRect();
        const before = Math.hypot(prev.x - other.x, prev.y - other.y);
        const after = Math.hypot(next.x - other.x, next.y - other.y);
        const mx = (next.x + other.x) / 2 - rect.left;
        const my = (next.y + other.y) / 2 - rect.top;
        if (before > 0) zoomAt(mx, my, after / before);
        setView((v) => ({ ...v, x: v.x + (next.x - prev.x) / 2, y: v.y + (next.y - prev.y) / 2 }));
        drag.current.active = true;
      }
    }
    pointers.current.set(e.pointerId, next);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setDragging(false);
  };

  return {
    ref,
    view,
    percent: Math.round((view.k / fitK) * 100),
    fit,
    refit,
    focusRect,
    panTo,
    zoomBy,
    dragging,
    /** True when the press that just ended was a drag, so the click that follows is ignored. */
    wasDrag: () => drag.current.active,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
