import { describe, expect, it } from "vitest";
import {
  classKind,
  encodeWav,
  neighbours,
  normalizeGraph,
  parseScan,
  parseSheets,
  summarizeResult,
  xmlBlockFor,
  xmlLines,
} from "@/components/studio/api";
import { SAMPLE_SHEET7, SAMPLE_TRAP } from "@/components/studio/sample-data";
import { findRoute, parseSheetSvg } from "@/lib/sheet-svg";

describe("Plant graph answers", () => {
  it("shows an abstention when final_parsed says abstain", () => {
    const r = normalizeGraph(SAMPLE_TRAP);
    expect(r.abstain).toBe(true);
    expect(r.tags).toEqual([]);
    expect(r.turns.map((t) => t.tool)).toEqual(["find_sheet_by_tag", "get_node", "get_node"]);
    expect(r.sheetIds).toEqual(["0", "2"]);
    expect(r.askedTags).toEqual(["ACC PID 150-1"]);
    expect(normalizeGraph({ trace: [], final_parsed: { abstain: false, answer: "INSUFFICIENT_DATA" } }).abstain).toBe(true);
  });

  it("shows a verified answer with its tags, count, latency and touched sheets", () => {
    const r = normalizeGraph({
      model: "bartdarebel/cai-1-e4b",
      trace: [
        { turn: 1, tool: "find_sheet_by_tag", arguments: { tag: "PT-14087" }, result: { matches: [{ sheet_id: "0", symbol_class: "instrumentation" }] } },
        { turn: 2, tool: "find_connected_valves", arguments: { sheet_id: "0", tag: "PT-14087" }, result: { valves: [{ tag: "MSIV-1402", hops: 7 }] } },
      ],
      tool_calls: 2,
      final_parsed: { abstain: false, answer: "MSIV-1402 isolates PT-14087 on sheet 0.", tags: ["MSIV-1402"], count: 1 },
      latency_s: 9.8,
    });
    expect(r.abstain).toBe(false);
    expect(r.tags).toEqual(["MSIV-1402"]);
    expect(r.count).toBe(1);
    expect(r.latency).toBe(9.8);
    expect(r.toolCalls).toBe(2);
    expect(r.sheetIds).toEqual(["0"]);
    expect(r.turns[0]?.args).toBe('tag="PT-14087"');
    expect(r.turns[0]?.summary).toBe("found on sheet 0 · instrumentation");
    expect(r.turns[1]?.summary).toBe("valves: MSIV-1402 (7 hops)");
  });

  it("keeps the two ends of a requested path", () => {
    const r = normalizeGraph({
      trace: [{ tool: "find_shortest_path", arguments: { sheet_id: "0", source_tag: "A-1", target_tag: "B-2" }, result: { path_tags: ["A-1", "X-9", "B-2"], hop_count: 4 } }],
      final_parsed: { abstain: false, answer: "X-9", tags: ["X-9"], count: 1 },
    });
    expect(r.path).toEqual(["A-1", "B-2"]);
    expect(r.turns[0]?.summary).toBe("path: A-1 > X-9 > B-2 · 4 hops");
    expect(summarizeResult({ kind: "offpage", connected_tags: [] })).toBe("offpage · connected: none");
  });
});

describe("Tag positions and scanned zones", () => {
  it("keeps where each located tag sits and which sheets the answer matched", () => {
    const r = normalizeGraph({
      trace: [{ tool: "find_connected_valves", arguments: { sheet_id: "0", tag: "PT-14087" }, result: { valves: [{ tag: "MSIV-1402", hops: 7 }] } }],
      final_parsed: { abstain: false, answer: "MSIV-1402", tags: ["MSIV-1402"], count: 1 },
      matched_sheets: ["0"],
      tag_locations: [
        { sheet_id: "0", sheet_code: "OPEN100-S00", tag: "PT-14087", symbol_class: "instrumentation", bbox_1000: [359, 223, 374, 245] },
        { sheet_id: "0", tag: "MSIV-1402", symbol_class: "valve", bbox_1000: [490, 259, 499, 280] },
        { sheet_id: "0", tag: "BROKEN", bbox_1000: [1, 2] },
      ],
    });
    expect(r.sheetIds).toEqual(["0"]);
    expect(r.locations).toEqual([
      { sheetId: "0", tag: "PT-14087", symbolClass: "instrumentation", bbox: [359, 223, 374, 245] },
      { sheetId: "0", tag: "MSIV-1402", symbolClass: "valve", bbox: [490, 259, 499, 280] },
    ]);
    expect(r.turns[0]?.tags).toEqual(["PT-14087", "MSIV-1402"]);
    expect(r.turns[0]?.sheetId).toBe("0");
  });

  it("lists matched sheets before other sheets the tools touched", () => {
    const r = normalizeGraph(SAMPLE_TRAP);
    expect(r.sheetIds).toEqual(["0", "2"]);
    expect(r.locations.map((l) => l.sheetId)).toEqual(["0", "2"]);
  });

  it("reads the zones a sheet or region read inspected", () => {
    const region = parseScan({
      mode: "region",
      scanned_regions: [{ tile_id: "R1", placement: { x: 0.3, y: 0.15, w: 0.22, h: 0.25 }, object_count: 0 }, { tile_id: "T9", placement: null }],
      objects: [],
    });
    expect(region.mode).toBe("region");
    expect(region.regions).toEqual([{ id: "R1", x: 0.3, y: 0.15, w: 0.22, h: 0.25 }]);
    expect(parseScan(SAMPLE_SHEET7).regions.map((z) => z.id)).toEqual(["T1", "T2"]);
  });
});

describe("Sheet reads", () => {
  const scan = parseScan(SAMPLE_SHEET7);

  it("keeps full-sheet boxes, tiles and review flags", () => {
    expect(scan.askExpert).toBe(false);
    expect(scan.tilesRead).toBe(2);
    expect(scan.objects).toHaveLength(11);
    expect(scan.objects[0]).toEqual({ tag: "TE-210207A", symbolClass: "instrumentation", bbox: [262, 443, 278, 465], tile: "T1", review: false });
    expect(scan.objects.filter((o) => o.review)).toHaveLength(scan.reviewCount);
    expect(parseScan({ ask_expert: true, objects: [{ tag: "", bbox: [] }] })).toMatchObject({ askExpert: true, objects: [] });
  });

  it("lists pipe neighbours once and maps classes to the four legend groups", () => {
    expect(neighbours("PIT-210208", scan.connections).sort()).toEqual(["ACW-PU-2111A", "TE-210207A", "TE-210207B"]);
    expect(classKind("instrumentation")).toBe("instrument");
    expect(classKind("valve")).toBe("valve");
    expect(classKind("inlet/outlet")).toBe("offpage");
    expect(classKind("pump")).toBe("equipment");
  });

  it("finds the XML element that belongs to a box, even when two tags read the same", () => {
    const lines = xmlLines(scan.dexpiXml);
    const twins = scan.objects.filter((o) => o.tag === "TE-170213B170213A");
    expect(twins).toHaveLength(2);
    const blocks = twins.map((o) => xmlBlockFor(lines, o.bbox));
    expect(blocks[0]).not.toBeNull();
    expect(blocks[0]).not.toEqual(blocks[1]);
    const [start, end] = blocks[0] ?? [0, 0];
    expect(lines[start]).toContain('TagName="TE-170213B170213A"');
    expect(lines[end]).toContain("</ProcessInstrumentationFunction>");
    expect(xmlBlockFor(lines, [1, 2, 3, 4])).toBeNull();
  });

  it("reads the sheet list the service returns", () => {
    const { sheets, totalNodes } = parseSheets({
      sheets: [{ sheet_id: "7", code: "OPEN100-S07", sheet_number: "PID 210-1", title: "PID 210-1 - AUX COOLING WATER SYSTEM", width_px: 3194, height_px: 2130, tag_count: 41, node_count: 351 }],
      total_nodes: 4629,
    });
    expect(totalNodes).toBe(4629);
    expect(sheets[0]).toMatchObject({ id: "7", code: "OPEN100-S07", number: "PID 210-1", title: "Aux Cooling Water System", width: 3194 });
  });
});

describe("Pipe routes on a sheet", () => {
  const svg =
    '<svg viewBox="0 0 1000 500" xmlns="http://www.w3.org/2000/svg"><g>' +
    '<line x1="100.0" y1="100.0" x2="200.0" y2="100.0"/><line x1="200.0" y1="100.0" x2="200.0" y2="300.0"/>' +
    '<line x1="200.0" y1="300.0" x2="400.0" y2="300.0"/><line x1="700.0" y1="400.0" x2="800.0" y2="400.0"/></g>' +
    '<g><text x="100.0" y="110.0">PT-1</text><text x="400.0" y="312.0">V-2</text><text x="800.0" y="410.0">ISLAND-3</text></g></svg>';
  const geo = parseSheetSvg(svg);

  it("follows the drawn pipes between two tags", () => {
    expect(geo.height).toBe(500);
    expect(findRoute(geo, "PT-1", "V-2")).toEqual([
      [100, 100],
      [200, 100],
      [200, 300],
      [400, 300],
    ]);
  });

  it("returns no route when the tags are not joined or one is missing", () => {
    expect(findRoute(geo, "PT-1", "ISLAND-3")).toBeNull();
    expect(findRoute(geo, "PT-1", "NOPE-9")).toBeNull();
  });
});

describe("Voice", () => {
  it("encodes speech as 16 kHz mono 16-bit PCM WAV", () => {
    const view = new DataView(encodeWav(new Float32Array(16_000)));
    expect(view.byteLength).toBe(44 + 32_000);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint16(34, true)).toBe(16);
  });
});
