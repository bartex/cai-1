import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { WARM_LIMIT_MS, WARM_POLL_MS, startWarmup, stopWarmup, useWarm, warmingText } from "@/lib/gpu-status";

const MODEL = "bartdarebel/cai-1-26b-a4b";
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("CAI-1-26B-A4B warm-up", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    stopWarmup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("posts the model, then polls the warm-up id every 6 s until it is ready", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ status: "starting", warmup_id: "fc-1" }))
      .mockResolvedValueOnce(reply({ status: "starting", warmup_id: "fc-1" }))
      .mockResolvedValueOnce(reply({ status: "ready", warmup_id: "fc-1" }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useWarm());
    startWarmup(MODEL);
    await vi.advanceTimersByTimeAsync(0);
    expect(result.current.state).toBe("warming");
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(/\/api\/warmup$/);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "POST", body: JSON.stringify({ model: MODEL }) });
    await vi.advanceTimersByTimeAsync(WARM_POLL_MS - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock.mock.calls[1]?.[0]).toMatch(/\/api\/warmup\/fc-1$/);
    expect(result.current.state).toBe("warming");
    await vi.advanceTimersByTimeAsync(WARM_POLL_MS);
    expect(result.current.state).toBe("ready");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("reports that the model did not start when a poll fails or 240 s pass", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reply({ status: "starting", warmup_id: "fc-2" })).mockResolvedValueOnce(reply({}, 500)));
    const { result } = renderHook(() => useWarm());
    startWarmup(MODEL);
    await vi.advanceTimersByTimeAsync(WARM_POLL_MS);
    expect(result.current.state).toBe("failed");

    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(reply({ status: "starting", warmup_id: "fc-3" }))));
    startWarmup(MODEL);
    await vi.advanceTimersByTimeAsync(WARM_LIMIT_MS + WARM_POLL_MS);
    expect(result.current.state).toBe("failed");
  });

  it("stops polling when the visitor switches back to CAI-1-E4B", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(reply({ status: "starting", warmup_id: "fc-4" })));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useWarm());
    startWarmup(MODEL);
    await vi.advanceTimersByTimeAsync(WARM_POLL_MS);
    const calls = fetchMock.mock.calls.length;
    stopWarmup();
    await vi.advanceTimersByTimeAsync(WARM_POLL_MS * 3);
    expect(fetchMock).toHaveBeenCalledTimes(calls);
    expect(result.current.state).toBe("idle");
  });

  it("words the header status as the brief asks", () => {
    expect(warmingText(41.8)).toBe("Warming up 26B-A4B · 41 s");
  });
});
