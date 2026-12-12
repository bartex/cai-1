// Real answers from the live service, saved so the Studio shows something true before the
// visitor runs anything: a full read of sheet 7 and the missing-tag trap, both by
// bartdarebel/cai-1-e4b. The home X-ray keeps its saved reads in public/data/xray-reads.json.

export const SAMPLE_SHEET7: unknown = {
 "model": "bartdarebel/cai-1-e4b",
 "mode": "sheet",
 "sheet_id": "7",
 "tiles_read": 3,
 "scanned_regions": [
  {
   "tile_id": "T1",
   "placement": {
    "x": 0.18817,
    "y": 0.51878,
    "w": 0.21916,
    "h": 0.32864
   },
   "window_px": [
    601,
    1105,
    1301,
    1805
   ],
   "ask_expert": false,
   "truncated": false,
   "object_count": 11
  },
  {
   "tile_id": "T2",
   "placement": {
    "x": 0.52536,
    "y": 0.44038,
    "w": 0.21916,
    "h": 0.32864
   },
   "window_px": [
    1678,
    938,
    2378,
    1638
   ],
   "ask_expert": false,
   "truncated": false,
   "object_count": 7
  },
  {
   "tile_id": "T3",
   "placement": {
    "x": 0.11334,
    "y": 0.01362,
    "w": 0.21916,
    "h": 0.32864
   },
   "window_px": [
    362,
    29,
    1062,
    729
   ],
   "ask_expert": false,
   "truncated": false,
   "object_count": 5
  }
 ],
 "ask_expert": false,
 "truncated": false,
 "review_count": 3,
 "objects": [
  {
   "tag": "PIT-210208",
   "symbol_class": "instrumentation",
   "bbox": [
    228,
    599,
    242,
    621
   ],
   "tile_bbox": [
    180,
    243,
    247,
    310
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "PIT-211210",
   "symbol_class": "instrumentation",
   "bbox": [
    291,
    583,
    305,
    604
   ],
   "tile_bbox": [
    469,
    195,
    534,
    260
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "ACW-PU-211A",
   "symbol_class": "pump",
   "bbox": [
    259,
    613,
    284,
    651
   ],
   "tile_bbox": [
    324,
    286,
    435,
    401
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "PIT-211210",
   "symbol_class": "instrumentation",
   "bbox": [
    290,
    672,
    306,
    696
   ],
   "tile_bbox": [
    464,
    467,
    536,
    539
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "PIT-210208",
   "symbol_class": "instrumentation",
   "bbox": [
    228,
    688,
    242,
    710
   ],
   "tile_bbox": [
    180,
    515,
    247,
    582
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "TE-211212A",
   "symbol_class": "instrumentation",
   "bbox": [
    373,
    714,
    388,
    736
   ],
   "tile_bbox": [
    845,
    595,
    911,
    661
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "TE-211212B",
   "symbol_class": "instrumentation",
   "bbox": [
    394,
    714,
    406,
    736
   ],
   "tile_bbox": [
    939,
    595,
    995,
    661
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "ACW-PU-211B",
   "symbol_class": "pump",
   "bbox": [
    259,
    702,
    283,
    739
   ],
   "tile_bbox": [
    322,
    559,
    432,
    670
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "PIT-211211",
   "symbol_class": "instrumentation",
   "bbox": [
    290,
    762,
    305,
    785
   ],
   "tile_bbox": [
    464,
    741,
    534,
    811
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "PIT-210209",
   "symbol_class": "instrumentation",
   "bbox": [
    228,
    783,
    242,
    805
   ],
   "tile_bbox": [
    180,
    805,
    247,
    872
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "ACW-PU-211C",
   "symbol_class": "pump",
   "bbox": [
    259,
    797,
    282,
    835
   ],
   "tile_bbox": [
    322,
    847,
    430,
    962
   ],
   "tile_id": "T1",
   "review": false
  },
  {
   "tag": "FWS-PU-170A",
   "symbol_class": "pump",
   "bbox": [
    604,
    463,
    661,
    476
   ],
   "tile_bbox": [
    359,
    68,
    618,
    107
   ],
   "tile_id": "T2",
   "review": false
  },
  {
   "tag": "TE-70213B170213A",
   "symbol_class": "instrumentation",
   "bbox": [
    714,
    465,
    729,
    487
   ],
   "tile_bbox": [
    861,
    76,
    928,
    143
   ],
   "tile_id": "T2",
   "review": true
  },
  {
   "tag": "TE-70213B170213A",
   "symbol_class": "instrumentation",
   "bbox": [
    697,
    465,
    711,
    487
   ],
   "tile_bbox": [
    782,
    76,
    849,
    143
   ],
   "tile_id": "T2",
   "review": true
  },
  {
   "tag": "LUBE OIL COOLER",
   "symbol_class": "general",
   "bbox": [
    607,
    616,
    664,
    623
   ],
   "tile_bbox": [
    372,
    533,
    631,
    556
   ],
   "tile_id": "T2",
   "review": false
  },
  {
   "tag": "FWS-PU-170B",
   "symbol_class": "pump",
   "bbox": [
    607,
    584,
    662,
    605
   ],
   "tile_bbox": [
    372,
    436,
    624,
    500
   ],
   "tile_id": "T2",
   "review": false
  },
  {
   "tag": "TE-70214A17021",
   "symbol_class": "instrumentation",
   "bbox": [
    716,
    637,
    729,
    656
   ],
   "tile_bbox": [
    870,
    598,
    927,
    655
   ],
   "tile_id": "T2",
   "review": true
  },
  {
   "tag": "MOV-2111",
   "symbol_class": "valve",
   "bbox": [
    553,
    706,
    568,
    721
   ],
   "tile_bbox": [
    125,
    807,
    195,
    855
   ],
   "tile_id": "T2",
   "review": false
  },
  {
   "tag": "LCV-3795",
   "symbol_class": "valve",
   "bbox": [
    133,
    112,
    140,
    139
   ],
   "tile_bbox": [
    89,
    300,
    122,
    382
   ],
   "tile_id": "T3",
   "review": false
  },
  {
   "tag": "LG-212204",
   "symbol_class": "instrumentation",
   "bbox": [
    216,
    168,
    230,
    189
   ],
   "tile_bbox": [
    468,
    470,
    533,
    535
   ],
   "tile_id": "T3",
   "review": false
  },
  {
   "tag": "ACW-TK-212",
   "symbol_class": "tank",
   "bbox": [
    143,
    165,
    202,
    317
   ],
   "tile_bbox": [
    134,
    461,
    405,
    923
   ],
   "tile_id": "T3",
   "review": false
  },
  {
   "tag": "LIT-212205",
   "symbol_class": "instrumentation",
   "bbox": [
    233,
    215,
    247,
    236
   ],
   "tile_bbox": [
    548,
    612,
    612,
    676
   ],
   "tile_id": "T3",
   "review": false
  },
  {
   "tag": "LIT-212206",
   "symbol_class": "instrumentation",
   "bbox": [
    233,
    271,
    248,
    293
   ],
   "tile_bbox": [
    547,
    782,
    615,
    849
   ],
   "tile_id": "T3",
   "review": false
  }
 ],
 "connections": [
  {
   "from": "ACW-PU-211A",
   "to": "PIT-210208",
   "line_type": "process"
  },
  {
   "from": "ACW-PU-211A",
   "to": "PIT-211210",
   "line_type": "process"
  },
  {
   "from": "ACW-PU-211B",
   "to": "PIT-210208",
   "line_type": "process"
  },
  {
   "from": "ACW-PU-211B",
   "to": "PIT-211211",
   "line_type": "process"
  },
  {
   "from": "ACW-PU-211C",
   "to": "PIT-210209",
   "line_type": "process"
  },
  {
   "from": "ACW-PU-211C",
   "to": "PIT-211211",
   "line_type": "process"
  },
  {
   "from": "TE-211212A",
   "to": "TE-211212B",
   "line_type": "process"
  },
  {
   "from": "FWS-PU-170A",
   "to": "TE-70213B170213A",
   "line_type": "process"
  },
  {
   "from": "FWS-PU-170B",
   "to": "LUBE OIL COOLER",
   "line_type": "process"
  },
  {
   "from": "FWS-PU-170B",
   "to": "TE-70214A17021",
   "line_type": "process"
  },
  {
   "from": "FWS-PU-170B",
   "to": "MOV-2111",
   "line_type": "process"
  },
  {
   "from": "ACW-TK-212",
   "to": "LCV-3795",
   "line_type": "process"
  },
  {
   "from": "ACW-TK-212",
   "to": "LG-212204",
   "line_type": "process"
  },
  {
   "from": "ACW-TK-212",
   "to": "LIT-212205",
   "line_type": "process"
  },
  {
   "from": "ACW-TK-212",
   "to": "LIT-212206",
   "line_type": "process"
  }
 ],
 "dropped_connections": 0,
 "dexpi_xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<PlantModel xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" DEXPIVersion=\"1.3\" Standard=\"ISO-15926-Proteus\">\n  <PlantInformation SchemaVersion=\"4.1.1\" OriginatingSystem=\"CAI-1\" DrawingName=\"OPEN100-S07\" AskExpertFlag=\"false\" />\n  <ProcessInstrumentationFunction ID=\"IG_001\" TagName=\"PIT-210208\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"228\" MinY=\"599\" MaxX=\"242\" MaxY=\"621\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_002\" TagName=\"PIT-211210\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"291\" MinY=\"583\" MaxX=\"305\" MaxY=\"604\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_003\" TagName=\"ACW-PU-211A\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"259\" MinY=\"613\" MaxX=\"284\" MaxY=\"651\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_004\" TagName=\"PIT-211210\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"290\" MinY=\"672\" MaxX=\"306\" MaxY=\"696\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_005\" TagName=\"PIT-210208\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"228\" MinY=\"688\" MaxX=\"242\" MaxY=\"710\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_006\" TagName=\"TE-211212A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"373\" MinY=\"714\" MaxX=\"388\" MaxY=\"736\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_007\" TagName=\"TE-211212B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"394\" MinY=\"714\" MaxX=\"406\" MaxY=\"736\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_008\" TagName=\"ACW-PU-211B\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"259\" MinY=\"702\" MaxX=\"283\" MaxY=\"739\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_009\" TagName=\"PIT-211211\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"290\" MinY=\"762\" MaxX=\"305\" MaxY=\"785\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_010\" TagName=\"PIT-210209\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"228\" MinY=\"783\" MaxX=\"242\" MaxY=\"805\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_011\" TagName=\"ACW-PU-211C\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"259\" MinY=\"797\" MaxX=\"282\" MaxY=\"835\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <Equipment ID=\"IG_012\" TagName=\"FWS-PU-170A\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"604\" MinY=\"463\" MaxX=\"661\" MaxY=\"476\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_013\" TagName=\"TE-70213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"714\" MinY=\"465\" MaxX=\"729\" MaxY=\"487\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_014\" TagName=\"TE-70213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"697\" MinY=\"465\" MaxX=\"711\" MaxY=\"487\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_015\" TagName=\"LUBE OIL COOLER\" ComponentClass=\"ProcessEquipment\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS267704\">\n    <Extent MinX=\"607\" MinY=\"616\" MaxX=\"664\" MaxY=\"623\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <Equipment ID=\"IG_016\" TagName=\"FWS-PU-170B\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"607\" MinY=\"584\" MaxX=\"662\" MaxY=\"605\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_017\" TagName=\"TE-70214A17021\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"716\" MinY=\"637\" MaxX=\"729\" MaxY=\"656\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <PipingComponent ID=\"IG_018\" TagName=\"MOV-2111\" ComponentClass=\"ActuatedValve\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS416834\">\n    <Extent MinX=\"553\" MinY=\"706\" MaxX=\"568\" MaxY=\"721\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingComponent>\n  <PipingComponent ID=\"IG_019\" TagName=\"LCV-3795\" ComponentClass=\"ActuatedValve\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS416834\">\n    <Extent MinX=\"133\" MinY=\"112\" MaxX=\"140\" MaxY=\"139\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingComponent>\n  <ProcessInstrumentationFunction ID=\"IG_020\" TagName=\"LG-212204\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"216\" MinY=\"168\" MaxX=\"230\" MaxY=\"189\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_021\" TagName=\"ACW-TK-212\" ComponentClass=\"Vessel\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS445139\">\n    <Extent MinX=\"143\" MinY=\"165\" MaxX=\"202\" MaxY=\"317\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_022\" TagName=\"LIT-212205\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"233\" MinY=\"215\" MaxX=\"247\" MaxY=\"236\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_023\" TagName=\"LIT-212206\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"233\" MinY=\"271\" MaxX=\"248\" MaxY=\"293\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n</PlantModel>",
 "sheet_code": "OPEN100-S07",
 "title": "PID 210-1 - AUX COOLING WATER SYSTEM",
 "summary": {
  "total_tags": 23,
  "verified_tags": 20,
  "review_tags": 3,
  "total_connections": 15,
  "class_counts": {
   "instrumentation": 14,
   "valve": 2,
   "equipment": 7,
   "offpage": 0,
   "other": 0
  },
  "dexpi_valid": true,
  "status": "review",
  "headline": "OPEN100-S07: 23 tags (3 to review) and 15 connections read from 3 windows.",
  "findings": [
   "Classes: 14 instrumentation, 2 valve, 7 equipment, 0 off-page, 0 other.",
   "15 connections; most connected tag ACW-TK-212 (4 links).",
   "3 objects flagged by the run-on tag check (2 distinct tags): TE-70213B170213A, TE-70214A17021.",
   "3 windows read: 0 returned ask_expert, 0 hit the output limit; DEXPI export well formed."
  ]
 },
 "latency_s": 47.3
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
  "tag_locations": [
    {
      "sheet_id": "0",
      "sheet_code": "OPEN100-S00",
      "tag": "ACC PID 150-1",
      "symbol_class": "inlet/outlet",
      "bbox_1000": [
        767,
        526,
        839,
        549
      ]
    },
    {
      "sheet_id": "2",
      "sheet_code": "OPEN100-S02",
      "tag": "ACC PID 150-1",
      "symbol_class": "inlet/outlet",
      "bbox_1000": [
        24,
        148,
        95,
        172
      ]
    }
  ],
  "matched_sheets": [
    "0",
    "2"
  ],
  "latency_s": 9.01
};
