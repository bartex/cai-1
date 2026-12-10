import { describe, expect, it } from "vitest";
import { componentClassFor, encodeWav, normalizeGraph, parseScan } from "@/components/studio/api";

describe("Studio answers from the Modal service", () => {
  it("flags a safe abstention when the model returns INSUFFICIENT_DATA", () => {
    expect(normalizeGraph({ final: { abstain: true, answer: "INSUFFICIENT_DATA" } }).abstain).toBe(true);
    expect(normalizeGraph({ answer: '{"abstain": false, "answer": "INSUFFICIENT_DATA"}' }).abstain).toBe(true);
  });

  it("reads the service's trace and final_parsed shape", () => {
    const r = normalizeGraph({
      model: "bartdarebel/cai-1-e4b",
      trace: [
        { turn: 1, tool: "find_sheet_by_tag", arguments: { tag: "PT-14087" }, result: { found: true } },
        { turn: 2, tool: "find_connected_valves", arguments: { sheet_id: "2" }, result: { valves: ["MSIV-1402"] } },
      ],
      tool_calls: 2,
      final_parsed: { abstain: false, answer: "Valve MSIV-1402 is directly connected.", tags: ["MSIV-1402"], count: 1 },
      final_raw: "{}",
      latency_s: 4.21,
    });
    expect(r.turns.map((t) => t.tool)).toEqual(["find_sheet_by_tag", "find_connected_valves"]);
    expect(r.abstain).toBe(false);
    expect(r.tags).toEqual(["MSIV-1402"]);
    expect(r.count).toBe(1);
    expect(r.latency).toBe(4.21);
    expect(
      normalizeGraph({ trace: [], final_parsed: { abstain: true, answer: "INSUFFICIENT_DATA", tags: [] } }).abstain,
    ).toBe(true);
  });

  it("does not flag an abstention on a normal answer and keeps its tags, count and turns", () => {
    const r = normalizeGraph({
      turns: [{ tool: "find_sheet_by_tag", args: { tag: "ACC-PU-151" }, result: { sheet_id: "1" } }],
      final: { abstain: false, answer: "2 valves", tags: ["V-1", "V-2"], count: 2 },
    });
    expect(r.abstain).toBe(false);
    expect(r.tags).toEqual(["V-1", "V-2"]);
    expect(r.count).toBe(2);
    expect(r.turns).toHaveLength(1);
    expect(r.turns[0]?.tool).toBe("find_sheet_by_tag");
  });

  it("keeps ask_expert and symbol extents from a drawing scan", () => {
    const r = parseScan({
      ask_expert: true,
      objects: [{ tag: "PIT-210208", symbol_class: "instrumentation", bbox: [539, 786, 611, 858] }, { tag: "", bbox: [] }],
      connections: [{ from: "ACW-PU-211A", to: "PIT-210208", line_type: "process" }],
      dexpi_xml: "<x/>",
    });
    expect(r.askExpert).toBe(true);
    expect(r.objects).toEqual([{ tag: "PIT-210208", symbolClass: "instrumentation", bbox: [539, 786, 611, 858] }]);
    expect(r.connections).toHaveLength(1);
  });

  it("reads the DEXPI ComponentClass for a tag", () => {
    const xml =
      '<ProcessInstrumentationFunction ID="IG_004" TagName="PIT-210208" ComponentClass="MeasuringFunction" ComponentClassURI="u"><Extent/></ProcessInstrumentationFunction><Equipment ID="IG_005" TagName="ACW-PU-211A" ComponentClass="Pump" ComponentClassURI="u"/>';
    expect(componentClassFor(xml, "PIT-210208")).toBe("MeasuringFunction");
    expect(componentClassFor(xml, "ACW-PU-211A")).toBe("Pump");
    expect(componentClassFor(xml, "NOPE-1")).toBeNull();
  });

  it("encodes voice as 16 kHz mono 16-bit PCM WAV", () => {
    const view = new DataView(encodeWav(new Float32Array(16_000)));
    expect(view.byteLength).toBe(44 + 32_000);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint16(34, true)).toBe(16);
  });
});
