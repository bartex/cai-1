import { useEffect, useSyncExternalStore } from "react";

// One shared, silent health check: it wakes the scale-to-zero GPU while the visitor reads,
// and tells the header dot and the Studio run bars whether the service is awake.
const HEALTH_URL = "https://bart-szczepanski--cai1-inference-cai1server-web.us-east.modal.run/health";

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

export function useGpuStatus(): GpuStatus {
  useEffect(prewarm, []);
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => "standby",
  );
}
