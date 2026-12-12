import { useEffect, useState, useSyncExternalStore } from "react";

// One shared, silent health check: it wakes the scale-to-zero GPU while the visitor reads,
// and tells the header dot and the Studio run bars whether the service is awake.
const API = "https://bart-szczepanski--cai1-inference-cai1server-web.us-east.modal.run";
const HEALTH_URL = `${API}/health`;

export type GpuStatus = "standby" | "ready";

let status: GpuStatus = "standby";
let started = false;
const listeners = new Set<() => void>();

function set(next: GpuStatus) {
  if (status === next) return;
  status = next;
  listeners.forEach((fn) => fn());
}

/** Called after any live answer arrives: the service is certainly awake. */
export function markGpuReady() {
  set("ready");
}

function prewarm() {
  if (started) return;
  started = true;
  fetch(HEALTH_URL, { signal: AbortSignal.timeout(120_000) })
    .then((res) => {
      if (res.ok) set("ready");
    })
    .catch(() => {
      started = false;
    });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/* ---------- CAI-1-26B-A4B warm-up and the "a request is pending" flag ---------- */

export type Warm = { state: "idle" | "warming" | "ready" | "failed"; startedAt: number };
export const WARM_POLL_MS = 6000;
export const WARM_LIMIT_MS = 240_000;
export const WARM_WAIT_TIP = "Waiting for CAI-1-26B-A4B to start (about 80 s from cold)";
export const WARM_FAILED = "26B-A4B did not start";
export const warmingText = (seconds: number) => `Warming up 26B-A4B · ${Math.floor(seconds)} s`;

const IDLE: Warm = { state: "idle", startedAt: 0 };
let warm: Warm = IDLE;
let warmJob: AbortController | null = null;
let pending = false;

function setWarm(next: Warm) {
  warm = next;
  listeners.forEach((fn) => fn());
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      reject(new Error("stopped"));
    });
  });

async function warmCall(path: string, init: RequestInit, signal: AbortSignal): Promise<{ status: string; id: string | null }> {
  const res = await fetch(`${API}${path}`, { ...init, signal });
  if (!res.ok) throw new Error(`warm-up ${res.status}`);
  const d = (await res.json()) as Record<string, unknown>;
  const id = d["warmup_id"];
  return { status: typeof d["status"] === "string" ? d["status"] : "", id: typeof id === "string" && id.length > 0 ? id : null };
}

/** Asks the service to start the model, then polls every 6 s until it is ready; gives up after 240 s. */
export function startWarmup(modelId: string) {
  warmJob?.abort();
  const job = new AbortController();
  warmJob = job;
  const startedAt = Date.now();
  setWarm({ state: "warming", startedAt });
  void (async () => {
    try {
      let reply = await warmCall(
        "/api/warmup",
        { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: modelId }) },
        job.signal,
      );
      let id = reply.id;
      while (reply.status !== "ready") {
        if (reply.status !== "starting" || !id || Date.now() - startedAt > WARM_LIMIT_MS) throw new Error("did not start");
        await wait(WARM_POLL_MS, job.signal);
        reply = await warmCall(`/api/warmup/${encodeURIComponent(id)}`, { method: "GET" }, job.signal);
        id = reply.id ?? id;
      }
      if (job.signal.aborted) return;
      setWarm({ state: "ready", startedAt });
      markGpuReady();
    } catch {
      if (!job.signal.aborted) setWarm({ state: "failed", startedAt });
    }
  })();
}

/** Stops polling, for example when the visitor switches back to CAI-1-E4B. */
export function stopWarmup() {
  warmJob?.abort();
  warmJob = null;
  setWarm(IDLE);
}

export function useWarm(): Warm {
  return useSyncExternalStore(
    subscribe,
    () => warm,
    () => IDLE,
  );
}

/** Set while a read or a question is in flight, so the header never says Ready during a request. */
export function setRequestPending(on: boolean) {
  if (pending === on) return;
  pending = on;
  listeners.forEach((fn) => fn());
}

export function useRequestPending(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => false,
  );
}

export function useGpuStatus(): GpuStatus {
  useEffect(prewarm, []);
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => "standby",
  );
}

/** Seconds since `startedAt`, ticking while `on`. */
export function useSeconds(startedAt: number, on: boolean): number {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [on, startedAt]);
  return on ? Math.max(0, (now - startedAt) / 1000) : 0;
}
