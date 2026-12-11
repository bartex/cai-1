// Real answers from the live service, saved so both pages show something true before the
// visitor runs anything. Sheet 7 read and the missing-tag trap, both by bartdarebel/cai-1-e4b.

export const SAMPLE_SHEET7: unknown = {
  "model": "bartdarebel/cai-1-e4b",
  "mode": "sheet",
  "sheet_id": "7",
  "sheet_code": "OPEN100-S07",
  "title": "PID 210-1 - AUX COOLING WATER SYSTEM",
  "tiles_read": 3,
  "ask_expert": false,
  "review_count": 4,
  "objects": [
    {
      "tag": "TE-210207A",
      "symbol_class": "instrumentation",
      "bbox": [
        262,
        443,
        277,
        465
      ],
      "tile_id": "T1",
      "review": false
    },
    {
      "tag": "TE-210207B",
      "symbol_class": "instrumentation",
      "bbox": [
        281,
        443,
        296,
        465
      ],
      "tile_id": "T1",
      "review": false
    },
    {
      "tag": "PIT-211210",
      "symbol_class": "instrumentation",
      "bbox": [
        290,
        582,
        305,
        604
      ],
      "tile_id": "T1",
      "review": false
    },
    {
      "tag": "PIT-210208",
      "symbol_class": "instrumentation",
      "bbox": [
        228,
        597,
        243,
        619
      ],
      "tile_id": "T1",
      "review": false
    },
    {
      "tag": "ACW-PU-2111A",
      "symbol_class": "pump",
      "bbox": [
        259,
        613,
        284,
        651
      ],
      "tile_id": "T1",
      "review": false
    },
    {
      "tag": "TE-170213B170213A",
      "symbol_class": "instrumentation",
      "bbox": [
        697,
        462,
        711,
        484
      ],
      "tile_id": "T2",
      "review": true
    },
    {
      "tag": "TE-170213B170213A",
      "symbol_class": "instrumentation",
      "bbox": [
        715,
        462,
        729,
        484
      ],
      "tile_id": "T2",
      "review": true
    },
    {
      "tag": "TE-170214A170214B",
      "symbol_class": "instrumentation",
      "bbox": [
        716,
        637,
        729,
        657
      ],
      "tile_id": "T2",
      "review": true
    },
    {
      "tag": "TE-170214A170214B",
      "symbol_class": "instrumentation",
      "bbox": [
        735,
        637,
        749,
        657
      ],
      "tile_id": "T2",
      "review": true
    },
    {
      "tag": "TBS PID 250-1",
      "symbol_class": "general",
      "bbox": [
        771,
        661,
        841,
        682
      ],
      "tile_id": "T2",
      "review": false
    },
    {
      "tag": "FWS PID 170-2",
      "symbol_class": "inlet/outlet",
      "bbox": [
        770,
        733,
        841,
        754
      ],
      "tile_id": "T2",
      "review": false
    },
    {
      "tag": "ACW PID 210-2 (F-1)",
      "symbol_class": "inlet/outlet",
      "bbox": [
        771,
        203,
        840,
        223
      ],
      "tile_id": "T3",
      "review": false
    },
    {
      "tag": "TBS-240-1",
      "symbol_class": "general",
      "bbox": [
        772,
        265,
        840,
        287
      ],
      "tile_id": "T3",
      "review": false
    },
    {
      "tag": "FWS PID 170-2",
      "symbol_class": "inlet/outlet",
      "bbox": [
        772,
        302,
        840,
        323
      ],
      "tile_id": "T3",
      "review": false
    }
  ],
  "connections": [
    {
      "from": "ACW-PU-2111A",
      "to": "PIT-210208",
      "line_type": "process"
    },
    {
      "from": "ACW-PU-2111A",
      "to": "PIT-211210",
      "line_type": "process"
    },
    {
      "from": "ACW-PU-2111A",
      "to": "TE-210207A",
      "line_type": "process"
    },
    {
      "from": "ACW-PU-2111A",
      "to": "TE-210207B",
      "line_type": "process"
    },
    {
      "from": "PIT-210208",
      "to": "TE-210207A",
      "line_type": "process"
    },
    {
      "from": "PIT-210208",
      "to": "TE-210207B",
      "line_type": "process"
    },
    {
      "from": "FWS PID 170-2",
      "to": "TBS PID 250-1",
      "line_type": "process"
    },
    {
      "from": "ACW PID 210-2 (F-1)",
      "to": "TBS-240-1",
      "line_type": "process"
    },
    {
      "from": "FWS PID 170-2",
      "to": "TBS-240-1",
      "line_type": "process"
    }
  ],
  "dexpi_xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<PlantModel xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" DEXPIVersion=\"1.3\" Standard=\"ISO-15926-Proteus\">\n  <PlantInformation SchemaVersion=\"4.1.1\" OriginatingSystem=\"CAI-1\" DrawingName=\"OPEN100-S07\" AskExpertFlag=\"false\" />\n  <ProcessInstrumentationFunction ID=\"IG_001\" TagName=\"TE-210207A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"262\" MinY=\"443\" MaxX=\"277\" MaxY=\"465\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_002\" TagName=\"TE-210207B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"281\" MinY=\"443\" MaxX=\"296\" MaxY=\"465\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_003\" TagName=\"PIT-211210\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"290\" MinY=\"582\" MaxX=\"305\" MaxY=\"604\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_004\" TagName=\"PIT-210208\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"228\" MinY=\"597\" MaxX=\"243\" MaxY=\"619\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_005\" TagName=\"ACW-PU-2111A\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"259\" MinY=\"613\" MaxX=\"284\" MaxY=\"651\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_006\" TagName=\"TE-170213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"697\" MinY=\"462\" MaxX=\"711\" MaxY=\"484\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_007\" TagName=\"TE-170213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"715\" MinY=\"462\" MaxX=\"729\" MaxY=\"484\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_008\" TagName=\"TE-170214A170214B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"716\" MinY=\"637\" MaxX=\"729\" MaxY=\"657\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_009\" TagName=\"TE-170214A170214B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"735\" MinY=\"637\" MaxX=\"749\" MaxY=\"657\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_010\" TagName=\"TBS PID 250-1\" ComponentClass=\"ProcessEquipment\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS267704\">\n    <Extent MinX=\"771\" MinY=\"661\" MaxX=\"841\" MaxY=\"682\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <PipingNetworkSegment ID=\"IG_011\" TagName=\"FWS PID 170-2\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"770\" MinY=\"733\" MaxX=\"841\" MaxY=\"754\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_012\" TagName=\"ACW PID 210-2 (F-1)\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"771\" MinY=\"203\" MaxX=\"840\" MaxY=\"223\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <Equipment ID=\"IG_013\" TagName=\"TBS-240-1\" ComponentClass=\"ProcessEquipment\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS267704\">\n    <Extent MinX=\"772\" MinY=\"265\" MaxX=\"840\" MaxY=\"287\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <PipingNetworkSegment ID=\"IG_014\" TagName=\"FWS PID 170-2\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"772\" MinY=\"302\" MaxX=\"840\" MaxY=\"323\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n</PlantModel>",
  "latency_s": 58.56
};

export const SAMPLE_TRAP: unknown = {
  "model": "bartdarebel/cai-1-e4b",
  "trace": [
    {
      "turn": 1,
      "tool": "find_sheet_by_tag",
      "arguments": {
        "tag": "ACC PID 150-1"
      },
      "result": {
        "found": true,
        "tag": "ACC PID 150-1",
        "matches": [
          {
            "sheet_id": "0",
            "title": "PID 140-1 - MAIN STEAM SYSTEM",
            "tag": "ACC PID 150-1",
            "symbol_class": "inlet/outlet",
            "kind": "offpage"
          },
          {
            "sheet_id": "2",
            "title": "PID 160-1 - CONDENSATE SYSTEM",
            "tag": "ACC PID 150-1",
            "symbol_class": "inlet/outlet",
            "kind": "offpage"
          }
        ]
      }
    },
    {
      "turn": 2,
      "tool": "get_node",
      "arguments": {
        "sheet_id": "0",
        "tag": "ACC PID 150-1"
      },
      "result": {
        "found": true,
        "sheet_id": "0",
        "tag": "ACC PID 150-1",
        "symbol_class": "inlet/outlet",
        "kind": "offpage",
        "bbox_norm": [
          0.76703,
          0.52603,
          0.83859,
          0.54931
        ],
        "connected_tags": [
          {
            "tag": "MSBV-1407",
            "symbol_class": "valve",
            "kind": "valve",
            "hops": 6
          }
        ]
      }
    },
    {
      "turn": 3,
      "tool": "get_node",
      "arguments": {
        "sheet_id": "2",
        "tag": "ACC PID 150-1"
      },
      "result": {
        "found": true,
        "sheet_id": "2",
        "tag": "ACC PID 150-1",
        "symbol_class": "inlet/outlet",
        "kind": "offpage",
        "bbox_norm": [
          0.02382,
          0.14829,
          0.09538,
          0.1723
        ],
        "connected_tags": []
      }
    }
  ],
  "tool_calls": 3,
  "final_parsed": {
    "abstain": true,
    "answer": "INSUFFICIENT_DATA",
    "tags": []
  },
  "final_raw": "{\"abstain\": true, \"answer\": \"INSUFFICIENT_DATA\", \"tags\": []}",
  "latency_s": 9.37
};
