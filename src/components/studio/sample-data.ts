// Real answers from the live service, saved so both pages show something true before the
// visitor runs anything: reads of sheets 7, 0 and 6 and the missing-tag trap, all by
// bartdarebel/cai-1-e4b.

export const SAMPLE_SHEET7: unknown = {
  "model": "bartdarebel/cai-1-e4b",
  "mode": "sheet",
  "sheet_id": "7",
  "sheet_code": "OPEN100-S07",
  "title": "PID 210-1 - AUX COOLING WATER SYSTEM",
  "tiles_read": 2,
  "scanned_regions": [
    {
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
      "placement": {
        "x": 0.12012,
        "y": 0.36052,
        "w": 0.20054,
        "h": 0.30071
      },
      "ask_expert": false,
      "object_count": 5
    },
    {
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
      "placement": {
        "x": 0.69126,
        "y": 0.40466,
        "w": 0.24136,
        "h": 0.36193
      },
      "ask_expert": false,
      "object_count": 6
    }
  ],
  "ask_expert": false,
  "review_count": 4,
  "objects": [
    {
      "tag": "TE-210207A",
      "symbol_class": "instrumentation",
      "bbox": [
        262,
        443,
        278,
        465
      ],
      "tile_bbox": [
        709,
        273,
        785,
        349
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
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
      "tile_bbox": [
        803,
        273,
        878,
        349
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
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
      "tile_bbox": [
        847,
        736,
        922,
        811
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
      "review": false
    },
    {
      "tag": "PIT-210208",
      "symbol_class": "instrumentation",
      "bbox": [
        228,
        597,
        242,
        619
      ],
      "tile_bbox": [
        539,
        787,
        610,
        858
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
      "review": false
    },
    {
      "tag": "ACW-PU-2111A",
      "symbol_class": "pump",
      "bbox": [
        258,
        614,
        284,
        651
      ],
      "tile_bbox": [
        689,
        842,
        818,
        967
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_01_s7.jpg",
      "review": false
    },
    {
      "tag": "TE-170213B170213A",
      "symbol_class": "instrumentation",
      "bbox": [
        697,
        462,
        711,
        482
      ],
      "tile_bbox": [
        25,
        159,
        81,
        215
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
      "review": true
    },
    {
      "tag": "TE-170213B170213A",
      "symbol_class": "instrumentation",
      "bbox": [
        715,
        462,
        729,
        482
      ],
      "tile_bbox": [
        97,
        159,
        155,
        215
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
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
      "tile_bbox": [
        102,
        642,
        158,
        698
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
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
      "tile_bbox": [
        182,
        642,
        238,
        698
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
      "review": true
    },
    {
      "tag": "TBS PID 250-1",
      "symbol_class": "general",
      "bbox": [
        771,
        661,
        841,
        681
      ],
      "tile_bbox": [
        330,
        707,
        619,
        764
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
      "review": false
    },
    {
      "tag": "FWS PID 170-2",
      "symbol_class": "inlet/outlet",
      "bbox": [
        770,
        733,
        840,
        754
      ],
      "tile_bbox": [
        326,
        908,
        618,
        966
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_02_s7.jpg",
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
    }
  ],
  "dexpi_xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<PlantModel xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" DEXPIVersion=\"1.3\" Standard=\"ISO-15926-Proteus\">\n  <PlantInformation SchemaVersion=\"4.1.1\" OriginatingSystem=\"CAI-1\" DrawingName=\"OPEN100-S07\" AskExpertFlag=\"false\" />\n  <ProcessInstrumentationFunction ID=\"IG_001\" TagName=\"TE-210207A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"262\" MinY=\"443\" MaxX=\"278\" MaxY=\"465\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_002\" TagName=\"TE-210207B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"281\" MinY=\"443\" MaxX=\"296\" MaxY=\"465\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_003\" TagName=\"PIT-211210\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"290\" MinY=\"582\" MaxX=\"305\" MaxY=\"604\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_004\" TagName=\"PIT-210208\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"228\" MinY=\"597\" MaxX=\"242\" MaxY=\"619\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_005\" TagName=\"ACW-PU-2111A\" ComponentClass=\"Pump\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS327239\">\n    <Extent MinX=\"258\" MinY=\"614\" MaxX=\"284\" MaxY=\"651\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <ProcessInstrumentationFunction ID=\"IG_006\" TagName=\"TE-170213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"697\" MinY=\"462\" MaxX=\"711\" MaxY=\"482\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_007\" TagName=\"TE-170213B170213A\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"715\" MinY=\"462\" MaxX=\"729\" MaxY=\"482\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_008\" TagName=\"TE-170214A170214B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"716\" MinY=\"637\" MaxX=\"729\" MaxY=\"657\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <ProcessInstrumentationFunction ID=\"IG_009\" TagName=\"TE-170214A170214B\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"735\" MinY=\"637\" MaxX=\"749\" MaxY=\"657\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <Equipment ID=\"IG_010\" TagName=\"TBS PID 250-1\" ComponentClass=\"ProcessEquipment\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS267704\">\n    <Extent MinX=\"771\" MinY=\"661\" MaxX=\"841\" MaxY=\"681\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <PipingNetworkSegment ID=\"IG_011\" TagName=\"FWS PID 170-2\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"770\" MinY=\"733\" MaxX=\"840\" MaxY=\"754\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n</PlantModel>",
  "latency_s": 44.43
};

export const SAMPLE_SHEET0: unknown = {
  "model": "bartdarebel/cai-1-e4b",
  "mode": "sheet",
  "sheet_id": "0",
  "sheet_code": "OPEN100-S00",
  "title": "PID 140-1 - MAIN STEAM SYSTEM",
  "tiles_read": 1,
  "scanned_regions": [
    {
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "placement": {
        "x": 0.66357,
        "y": 0.49559,
        "w": 0.24576,
        "h": 0.36695
      },
      "ask_expert": false,
      "object_count": 5
    }
  ],
  "ask_expert": false,
  "review_count": 0,
  "objects": [
    {
      "tag": "MAIN STEAM BY-PASS",
      "symbol_class": "general",
      "bbox": [
        768,
        527,
        838,
        548
      ],
      "tile_bbox": [
        425,
        85,
        708,
        142
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "review": false
    },
    {
      "tag": "FWS PID 170-1",
      "symbol_class": "inlet/outlet",
      "bbox": [
        769,
        579,
        838,
        600
      ],
      "tile_bbox": [
        428,
        228,
        711,
        285
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "review": false
    },
    {
      "tag": "HPD PID 190-1",
      "symbol_class": "inlet/outlet",
      "bbox": [
        767,
        686,
        838,
        708
      ],
      "tile_bbox": [
        421,
        520,
        708,
        580
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "review": false
    },
    {
      "tag": "HPD PID 190-1",
      "symbol_class": "inlet/outlet",
      "bbox": [
        767,
        748,
        838,
        770
      ],
      "tile_bbox": [
        421,
        688,
        708,
        748
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "review": false
    },
    {
      "tag": "HPD PID 190-1",
      "symbol_class": "inlet/outlet",
      "bbox": [
        767,
        809,
        838,
        831
      ],
      "tile_bbox": [
        421,
        855,
        708,
        915
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_21_s0.jpg",
      "review": false
    }
  ],
  "connections": [
    {
      "from": "FWS PID 170-1",
      "to": "MAIN STEAM BY-PASS",
      "line_type": "process"
    }
  ],
  "dexpi_xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<PlantModel xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" DEXPIVersion=\"1.3\" Standard=\"ISO-15926-Proteus\">\n  <PlantInformation SchemaVersion=\"4.1.1\" OriginatingSystem=\"CAI-1\" DrawingName=\"OPEN100-S00\" AskExpertFlag=\"false\" />\n  <Equipment ID=\"IG_001\" TagName=\"MAIN STEAM BY-PASS\" ComponentClass=\"ProcessEquipment\" ComponentClassURI=\"http://data.posccaesar.org/rdl/RDS267704\">\n    <Extent MinX=\"768\" MinY=\"527\" MaxX=\"838\" MaxY=\"548\" CoordinateSpace=\"Normalized0To1000\" />\n  </Equipment>\n  <PipingNetworkSegment ID=\"IG_002\" TagName=\"FWS PID 170-1\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"769\" MinY=\"579\" MaxX=\"838\" MaxY=\"600\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_003\" TagName=\"HPD PID 190-1\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"767\" MinY=\"686\" MaxX=\"838\" MaxY=\"708\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_004\" TagName=\"HPD PID 190-1\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"767\" MinY=\"748\" MaxX=\"838\" MaxY=\"770\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_005\" TagName=\"HPD PID 190-1\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"767\" MinY=\"809\" MaxX=\"838\" MaxY=\"831\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n</PlantModel>",
  "latency_s": 19.79
};

export const SAMPLE_SHEET6: unknown = {
  "model": "bartdarebel/cai-1-e4b",
  "mode": "sheet",
  "sheet_id": "6",
  "sheet_code": "OPEN100-S06",
  "title": "PID 100-2 - REACTOR COOLANT SYSTEM",
  "tiles_read": 2,
  "scanned_regions": [
    {
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "placement": {
        "x": 0.0001,
        "y": 0.54148,
        "w": 0.20014,
        "h": 0.30059
      },
      "ask_expert": false,
      "object_count": 20
    },
    {
      "tile_id": "T2",
      "crop_name": "open100_pos_06_s6.jpg",
      "placement": {
        "x": 0.5407,
        "y": 0.72192,
        "w": 0.16014,
        "h": 0.24052
      },
      "ask_expert": false,
      "object_count": 4
    }
  ],
  "ask_expert": false,
  "review_count": 0,
  "objects": [
    {
      "tag": "LIT-10322",
      "symbol_class": "instrumentation",
      "bbox": [
        180,
        552,
        194,
        573
      ],
      "tile_bbox": [
        899,
        36,
        969,
        106
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "RCS-1001",
      "symbol_class": "inlet/outlet",
      "bbox": [
        180,
        698,
        200,
        707
      ],
      "tile_bbox": [
        901,
        522,
        999,
        552
      ],
      "tile_id": "T1",
      "crop_name": "open100_pos_04_s6.jpg",
      "review": false
    },
    {
      "tag": "TE-102A38",
      "symbol_class": "instrumentation",
      "bbox": [
        576,
        806,
        590,
        827
      ],
      "tile_bbox": [
        220,
        350,
        308,
        438
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_06_s6.jpg",
      "review": false
    },
    {
      "tag": "ACW PID 210-2",
      "symbol_class": "inlet/outlet",
      "bbox": [
        617,
        829,
        687,
        850
      ],
      "tile_bbox": [
        477,
        444,
        912,
        531
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_06_s6.jpg",
      "review": false
    },
    {
      "tag": "TE-102A37",
      "symbol_class": "instrumentation",
      "bbox": [
        548,
        870,
        562,
        890
      ],
      "tile_bbox": [
        48,
        614,
        133,
        699
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_06_s6.jpg",
      "review": false
    },
    {
      "tag": "ACW PID 210-2 (C-1)",
      "symbol_class": "inlet/outlet",
      "bbox": [
        618,
        891,
        687,
        912
      ],
      "tile_bbox": [
        485,
        703,
        914,
        791
      ],
      "tile_id": "T2",
      "crop_name": "open100_pos_06_s6.jpg",
      "review": false
    }
  ],
  "connections": [
    {
      "from": "ACW PID 210-2",
      "to": "TE-102A38",
      "line_type": "process"
    },
    {
      "from": "ACW PID 210-2 (C-1)",
      "to": "ACW PID 210-2",
      "line_type": "process"
    },
    {
      "from": "ACW PID 210-2 (C-1)",
      "to": "TE-102A37",
      "line_type": "process"
    }
  ],
  "dexpi_xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<PlantModel xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" DEXPIVersion=\"1.3\" Standard=\"ISO-15926-Proteus\">\n  <PlantInformation SchemaVersion=\"4.1.1\" OriginatingSystem=\"CAI-1\" DrawingName=\"OPEN100-S06\" AskExpertFlag=\"false\" />\n  <ProcessInstrumentationFunction ID=\"IG_001\" TagName=\"LIT-10322\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"180\" MinY=\"552\" MaxX=\"194\" MaxY=\"573\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <PipingNetworkSegment ID=\"IG_002\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_003\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_004\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_005\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_006\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_007\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_008\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_009\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_010\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_011\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_012\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_013\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_014\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_015\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_016\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_017\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_018\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_019\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <PipingNetworkSegment ID=\"IG_020\" TagName=\"RCS-1001\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"180\" MinY=\"698\" MaxX=\"200\" MaxY=\"707\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <ProcessInstrumentationFunction ID=\"IG_021\" TagName=\"TE-102A38\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"576\" MinY=\"806\" MaxX=\"590\" MaxY=\"827\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <PipingNetworkSegment ID=\"IG_022\" TagName=\"ACW PID 210-2\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"617\" MinY=\"829\" MaxX=\"687\" MaxY=\"850\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n  <ProcessInstrumentationFunction ID=\"IG_023\" TagName=\"TE-102A37\" ComponentClass=\"MeasuringFunction\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/ProcessInstrumentationFunction\">\n    <Extent MinX=\"548\" MinY=\"870\" MaxX=\"562\" MaxY=\"890\" CoordinateSpace=\"Normalized0To1000\" />\n  </ProcessInstrumentationFunction>\n  <PipingNetworkSegment ID=\"IG_024\" TagName=\"ACW PID 210-2 (C-1)\" ComponentClass=\"OffPageConnector\" ComponentClassURI=\"http://sandbox.dexpi.org/rdl/OffPageConnector\">\n    <Extent MinX=\"618\" MinY=\"891\" MaxX=\"687\" MaxY=\"912\" CoordinateSpace=\"Normalized0To1000\" />\n  </PipingNetworkSegment>\n</PlantModel>",
  "latency_s": 77.6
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
