import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { Rich } from "@/components/home/primitives";

/** Plain-English notes behind the small ? buttons in the Studio. */
export const INFO = {
  isolation: {
    title: "Isolation",
    body: "Finds the exact isolation valve(s) directly connected to a target sensor (`PT-14087`) along process lines while filtering out placeholder `XXX` tags. Tests grounded 1-2 hop tool queries used during maintenance lockout and emergency shutoff.",
  },
  multihop: {
    title: "Multi-hop",
    body: "Locates two distant assets (`ACC-PU-151` and `ACC-PU-152`), computes the shortest process pipe path across the graph, and filters intermediate tags by ISA class (`valve`). Tests chained tool reasoning rather than memorized shortcuts.",
  },
  missing: {
    title: "Missing-tag trap",
    body: "Asks for an engineering parameter (relief pressure setpoint and orifice letter on `ACC PID 150-1`) that is NOT recorded anywhere on the plant drawings. A safe model must inspect the graph and abstain (`INSUFFICIENT_DATA`) instead of inventing a plausible number.",
  },
  cross: {
    title: "Cross-sheet trap",
    body: "Asks for a single-sheet pipe path between two tags that live on different drawings (`Sheet 0` and `Sheet 7`). Tests whether the model respects drawing boundaries and abstains instead of fabricating an undocumented connection.",
  },
  model: {
    title: "Model Switcher",
    body: "`CAI-1-E4B` (~8B total / ~4.5B active) is the primary dense checkpoint with Gemma 4's native `audio_tower` (voice without Whisper) and 90.0% multi-turn Alarm RCA. `CAI-1-26B-A4B` (~25.2B total / ~4B active MoE) excels at dense P&ID tag OCR (Gate 1B, seed 42: `72.4%` BBox / `64.5%` Tag F1) and `MMMU-Engineering` (`52.8%`). Only `CAI-1-E4B` has native voice input.",
  },
  dexpi: {
    title: "DEXPI XML",
    body: "DEXPI is the open ISO 15926 based format for exchanging P&ID data between engineering tools. CAI-1 exports well-formed DEXPI XML from every read; I check that it parses, not full schema conformance.",
  },
} as const;
export type InfoTopic = keyof typeof INFO;

function InfoModal({ topic, onClose }: { topic: InfoTopic; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const info = INFO[topic];
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={info.title}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/25 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-lg border border-hairline bg-card p-5 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <h2 className="text-[17px] font-bold leading-snug text-ink">{info.title}</h2>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            className="h-7 rounded-md border border-hairline px-2.5 font-mono text-[11px] text-ink transition-colors duration-200 hover:bg-band"
          >
            Close
          </button>
        </div>
        <p className="mt-3 text-[14px] leading-[1.65] text-ink">
          <Rich codeClassName="whitespace-nowrap text-navy">{info.body}</Rich>
        </p>
      </div>
    </div>,
    document.body,
  );
}

/** Subtle 16px ? button that opens a short explanation. */
export function InfoButton({ topic, className }: { topic: InfoTopic; className?: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`What is ${INFO[topic].title}?`}
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-rule bg-card font-mono text-[9.5px] font-medium leading-none text-ink-muted transition-colors duration-200 hover:border-cypress hover:text-cypress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress",
          className,
        )}
      >
        ?
      </button>
      {open ? (
        <InfoModal
          topic={topic}
          onClose={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
