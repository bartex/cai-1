import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  answerFocus,
  classKind,
  encodeWav,
  mergeScans,
  neighbours,
  normalizeGraph,
  parseScan,
  parseSheets,
  parseXrayReads,
  postJson,
  replaceTag,
  splitCrop,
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
    expect(region.regions).toEqual([{ id: "R1", x: 0.3, y: 0.15, w: 0.22, h: 0.25, truncated: false, askExpert: false, objectCount: 0 }]);
    expect(parseScan(SAMPLE_SHEET7).regions.map((z) => z.id)).toEqual(["T1", "T2", "T3"]);
  });
});

describe("Sheet reads", () => {
  const scan = parseScan(SAMPLE_SHEET7);

  it("keeps full-sheet boxes, tiles and review flags", () => {
    expect(scan.askExpert).toBe(false);
    expect(scan.tilesRead).toBe(3);
    expect(scan.objects).toHaveLength(23);
    expect(scan.objects[0]).toMatchObject({ tag: "PIT-210208", symbolClass: "instrumentation", tile: "T1", review: false });
    expect(scan.objects.filter((o) => o.review)).toHaveLength(scan.reviewCount);
    expect(parseScan({ ask_expert: true, objects: [{ tag: "", bbox: [] }] })).toMatchObject({ askExpert: true, objects: [] });
  });

  it("lists pipe neighbours once and maps classes to the four legend groups", () => {
    expect(neighbours("PIT-210208", scan.connections).sort()).toEqual(["ACW-PU-211A", "ACW-PU-211B"]);
    expect(classKind("instrumentation")).toBe("instrument");
    expect(classKind("valve")).toBe("valve");
    expect(classKind("inlet/outlet")).toBe("offpage");
    expect(classKind("pump")).toBe("equipment");
  });

  it("finds the XML element that belongs to a box and opens it with the TagName", () => {
    const lines = xmlLines(scan.dexpiXml);
    const twin = scan.objects.find((o) => o.tag === "TE-70213B170213A");
    const [start, end] = (twin ? xmlBlockFor(lines, twin.bbox) : null) ?? [0, 0];
    expect(lines[start]?.trim().startsWith('<ProcessInstrumentationFunction TagName="TE-70213B170213A" ID="')).toBe(true);
    expect(lines[start]).not.toContain("ComponentClassURI");
    expect(lines[end]).toContain("</ProcessInstrumentationFunction>");
    expect(xmlBlockFor(lines, [1, 2, 3, 4])).toBeNull();
  });

  it("lists every element of the export, repeats included", () => {
    const xml = '<PlantModel>\n  <F ID="IG_001" TagName="A-1">\n    <Extent MinX="1" MinY="2" MaxX="3" MaxY="4" />\n  </F>\n  <F ID="IG_002" TagName="A-1">\n    <Extent MinX="2" MinY="2" MaxX="4" MaxY="4" />\n  </F>\n</PlantModel>';
    const lines = xmlLines(xml);
    expect(lines.filter((l) => l.includes('TagName="A-1"'))).toHaveLength(2);
    expect(lines.at(-1)).toBe("</PlantModel>");
  });

  it("reads the sheet list the service returns", () => {
    const { sheets, totalNodes } = parseSheets({
      sheets: [{ sheet_id: "7", code: "OPEN100-S07", sheet_number: "PID 210-1", title: "PID 210-1 - AUX COOLING WATER SYSTEM", width_px: 3194, height_px: 2130, tag_count: 41, node_count: 351 }],
      total_nodes: 4629,
    });
    expect(totalNodes).toBe(4629);
    expect(sheets[0]).toMatchObject({ id: "7", code: "OPEN100-S07", number: "PID 210-1", title: "Aux Cooling Water System", width: 3194 });
    expect(sheets[0]?.previewUrl.endsWith("/api/sheet/7/preview")).toBe(true);
  });

  it("reads the windows a sheet read will scan and the small preview image", () => {
    const { sheets } = parseSheets({
      sheets: [{ sheet_id: "7", preview_url: "/api/sheet/7/preview", read_windows: [{ x: 0.1, y: 0.2, w: 0.2, h: 0.3 }, { x: 0.5, y: 0.4, w: 0.2, h: 0.3 }] }],
    });
    expect(sheets[0]?.windows).toEqual([
      { id: "T1", x: 0.1, y: 0.2, w: 0.2, h: 0.3 },
      { id: "T2", x: 0.5, y: 0.4, w: 0.2, h: 0.3 },
    ]);
    expect(sheets[0]?.previewUrl).toMatch(/^https:\/\/.+\/api\/sheet\/7\/preview$/);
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

describe("Repeated detections", () => {
  it("keeps every object the service returns, even the same tag twice", () => {
    const scan = parseScan({
      objects: [
        { tag: "PIT-210208", symbol_class: "instrumentation", bbox: [228, 598, 242, 620] },
        { tag: "PIT-210208", symbol_class: "instrumentation", bbox: [228, 688, 242, 710] },
        { tag: "PIT-210208", symbol_class: "instrumentation", bbox: [229, 599, 243, 621] },
      ],
      connections: [{ from: "A", to: "B" }, { from: "B", to: "A" }],
    });
    expect(scan.objects).toHaveLength(3);
    expect(scan.connections).toHaveLength(2);
  });
});

describe("Home X-ray reads", () => {
  it("reads one full-sheet read per sheet with its tile count and merged duplicates", () => {
    const reads = parseXrayReads({
      "7": {
        sheet_code: "OPEN100-S07",
        model: "bartdarebel/cai-1-26b-a4b",
        tiles_scanned: 12,
        recorded_object_count: 3,
        dropped_connections: 1,
        objects: [
          { tag: "A-1", symbol_class: "tank", bbox: [1, 2, 3, 4], review: false },
          { tag: "A-1", symbol_class: "tank", bbox: [500, 2, 503, 4], review: false },
        ],
        connections: [],
        dexpi_xml: "<PlantModel />",
        summary: { status: "verified", headline: "OPEN100-S07: 2 tags (0 to review) and 0 connections read from 12 tiles.", total_tags: 2, findings: [] },
      },
      note: "not a read",
    });
    expect(Object.keys(reads)).toEqual(["7"]);
    expect(reads["7"]).toMatchObject({ sheetId: "7", code: "OPEN100-S07", tilesRead: 12, recorded: 3, droppedConnections: 1 });
    expect(reads["7"]?.objects).toHaveLength(2);
    expect(reads["7"]?.summary.headline).toBe("OPEN100-S07: 2 tags (0 to review) and 0 connections read from 12 tiles.");
  });
});

describe("Region reads", () => {
  it("reads a box of up to 200 x 200 units in one go", () => {
    expect(splitCrop([100, 100, 260, 280])).toEqual([[100, 100, 260, 280]]);
  });

  it("splits a 400 x 400 box into four equal sub-boxes", () => {
    expect(splitCrop([100, 200, 500, 600])).toEqual([
      [100, 200, 300, 400],
      [300, 200, 500, 400],
      [100, 400, 300, 600],
      [300, 400, 500, 600],
    ]);
  });

  it("allows at most 6 sub-boxes", () => {
    expect(splitCrop([0, 0, 600, 400])).toHaveLength(6);
    expect(splitCrop([0, 0, 800, 400])).toBeNull();
  });

  it("joins the sub-box reads as returned", () => {
    const part = (tag: string, x: number, id: string) =>
      parseScan({
        mode: "region",
        sheet_id: "7",
        latency_s: 10,
        scanned_regions: [{ tile_id: "R1", placement: { x: x / 1000, y: 0.1, w: 0.2, h: 0.2 } }],
        objects: [
          { tag, symbol_class: "valve", bbox: [x, 100, x + 10, 120] },
          { tag: "PIT-1", symbol_class: "instrumentation", bbox: [300, 300, 314, 320] },
        ],
        connections: [{ from: tag, to: "PIT-1" }],
        dexpi_xml:
          `<?xml version="1.0"?>\n<PlantModel>\n  <PlantInformation DrawingName="OPEN100-S07" />\n` +
          `  <Valve ID="IG_001" TagName="${tag}">\n    <Extent MinX="${x}" MinY="100" MaxX="${x + 10}" MaxY="120" />\n  </Valve>\n` +
          `  <F ID="IG_002" TagName="PIT-1">\n    <Extent MinX="300" MinY="300" MaxX="314" MaxY="320" />\n  </F>\n</PlantModel>`,
      });
    const merged = mergeScans([part("V-1", 100, "a"), part("V-2", 500, "b")]);
    expect(merged.objects.map((o) => o.tag)).toEqual(["V-1", "PIT-1", "V-2", "PIT-1"]);
    expect(merged.regions.map((r) => r.id)).toEqual(["R1", "R2"]);
    expect(merged.latency).toBe(20);
    expect(merged.summary).toMatchObject({ totalTags: 4, totalConnections: 2, status: "verified", dexpiValid: true });
    expect(merged.dexpiXml.match(/TagName="PIT-1"/g)).toHaveLength(2);
    expect(merged.dexpiXml).toContain('ID="R2_IG_001" TagName="V-2"');
  });
});

describe("Result summary", () => {
  it("is worked out from the tags only when the answer carries none", () => {
    const s = parseScan({
      sheet_id: "3",
      objects: [
        { tag: "TE-1", symbol_class: "instrumentation", bbox: [1, 2, 3, 4], review: true },
        { tag: "V-1", symbol_class: "valve", bbox: [5, 6, 7, 8] },
      ],
      connections: [{ from: "TE-1", to: "V-1" }],
      dexpi_xml: "<PlantModel />",
    }).summary;
    expect(s).toMatchObject({
      totalTags: 2,
      reviewTags: 1,
      totalConnections: 1,
      counts: { instrument: 1, valve: 1, equipment: 0, offpage: 0 },
      dexpiValid: true,
      status: "review",
      headline: "2 tags read on OPEN100-S03",
      findings: [],
    });
    expect(parseScan({ ask_expert: true, objects: [], sheet_id: "3" }).summary).toMatchObject({ status: "abstain", headline: "0 tags read on OPEN100-S03" });
  });

  it("shows the saved sheet 07 read with the service's own headline and every finding", () => {
    const scan = parseScan(SAMPLE_SHEET7);
    expect(scan.summary.headline).toBe("OPEN100-S07: 23 tags (3 to review) and 15 connections read from 3 windows.");
    expect(scan.summary.totalTags).toBe(scan.objects.length);
    expect(scan.summary.findings).toHaveLength(4);
    expect(scan.regions.map((r) => r.objectCount)).toEqual([11, 7, 5]);
  });

  it("keeps the service summary even when its total differs from the objects, and flags a truncated window", () => {
    const scan = parseScan({
      sheet_id: "7",
      objects: [{ tag: "TE-1", symbol_class: "instrumentation", bbox: [1, 2, 3, 4] }],
      scanned_regions: [{ tile_id: "T2", placement: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 }, truncated: true, ask_expert: false, object_count: 30 }],
      summary: { total_tags: 30, status: "review", headline: "OPEN100-S07: 30 tags read from 1 window; 1 hit the output limit.", findings: [] },
    });
    expect(scan.summary.headline).toBe("OPEN100-S07: 30 tags read from 1 window; 1 hit the output limit.");
    expect(scan.regions[0]).toMatchObject({ id: "T2", truncated: true, objectCount: 30 });
  });

  it("uses the summary the service sends", () => {
    const s = parseScan({
      sheet_id: "7",
      objects: [{ tag: "TE-1", symbol_class: "instrumentation", bbox: [1, 2, 3, 4] }],
      dexpi_xml: "<PlantModel />",
      summary: {
        total_tags: 1,
        review_tags: 0,
        total_connections: 0,
        class_counts: { instrumentation: 1, valve: 0, equipment: 0, offpage: 0, other: 0 },
        dexpi_valid: true,
        status: "verified",
        headline: "OPEN100-S07: 1 tag read from 1 window.",
        findings: ["a", "b", "c", "d", "e"],
      },
    }).summary;
    expect(s.headline).toBe("OPEN100-S07: 1 tag read from 1 window.");
    expect(s.counts.instrument).toBe(1);
    expect(s.findings).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("Where the drawing goes after an answer", () => {
  const loc = (sheetId: string, tag: string) => ({ sheetId, tag, symbolClass: null, bbox: [1, 2, 3, 4] as [number, number, number, number] });

  it("opens the sheet of the first answer tag, not the first matched sheet", () => {
    const at = answerFocus({
      tags: ["ACW-PU-211C"],
      sheetIds: ["3", "7"],
      locations: [loc("3", "FWS-PU-170A"), loc("7", "FWS-PU-170A"), loc("7", "ACW-PU-211C")],
    });
    expect(at).toEqual({ sheetId: "7", tags: ["ACW-PU-211C"] });
  });

  it("falls back to the first matched sheet only when there are no answer tags", () => {
    const at = answerFocus({ tags: [], sheetIds: ["2", "0"], locations: [loc("0", "ACC PID 150-1"), loc("2", "ACC PID 150-1")] });
    expect(at).toEqual({ sheetId: "2", tags: ["ACC PID 150-1"] });
  });
});

describe("Did you mean", () => {
  it("reads the suggestions an abstention carries", () => {
    const r = normalizeGraph({
      trace: [],
      final_parsed: { abstain: true, answer: "INSUFFICIENT_DATA", tags: [] },
      suggestions: [{ queried: "CVCS-HX-11", tag: "CVCS-HX-111", sheet_id: "10", sheet_code: "OPEN100-S10", symbol_class: "general" }],
    });
    expect(r.suggestions).toEqual([{ queried: "CVCS-HX-11", tag: "CVCS-HX-111", sheetId: "10" }]);
  });

  it("replaces the typo in the question and leaves longer tags alone", () => {
    expect(replaceTag("Locate 'CVCS-HX-11' near CVCS-HX-112.", "CVCS-HX-11", "CVCS-HX-111")).toBe("Locate 'CVCS-HX-111' near CVCS-HX-112.");
  });
});

describe("Service failures", () => {
  afterEach(() => vi.unstubAllGlobals());
  const reply = (status: number, body: string) => new Response(body, { status });

  it("never retries on its own: a 503 or a network error fails after one request", async () => {
    const down = vi.fn().mockResolvedValue(reply(503, "restarting"));
    vi.stubGlobal("fetch", down);
    await expect(postJson("/api/graph/run", {}, new AbortController().signal)).rejects.toBeInstanceOf(ApiError);
    expect(down).toHaveBeenCalledTimes(1);
    const offline = vi.fn().mockRejectedValue(new TypeError("network"));
    vi.stubGlobal("fetch", offline);
    await expect(postJson("/api/pid/analyze", {}, new AbortController().signal)).rejects.toBeInstanceOf(ApiError);
    expect(offline).toHaveBeenCalledTimes(1);
  });
});
