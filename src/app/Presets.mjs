// Demo Tavern-AI World-JSON payloads standing in for external card files loaded at the boundary.
export const WORLD_PRESETS = Object.freeze([
  Object.freeze({
    id: 'ash-bell-abbey',
    label: "St. Jude's Ash-Bell (Archival Low-Fantasy)",
    recommendedTheme: 'archival-folio',
    guidedEightEdits: Object.freeze([
      '@meter sanity current=61',
      '@dialogue utterance="Count the tallow drips on the altar rail, Inspector. Three bells rang at compline, yet the rope has been severed since Advent."',
      '@choice c1 label="Inspect the severed hemp rope for tallow ash" riskTag="PERCEPTION"',
      '@chronicle weatherOrMood="Sleet & Bell-Foundry Smoke"',
      '@meter contagion current=44 tone=hazard',
      '@dialogue innerMonologue="Her cuffs smell of camphor and iron filings—not sacristy incense."',
      '@choice c2 cue="Costs 1 Vial of Thieves-Vinegar" riskTag="CONTAGION +12"',
      '@meter lantern current=125 label="Blessed Lantern Draught (Overstoked)"',
    ]),
    worldJson: {
      chronicle: {
        worldTitle: "The Ash-Bell of St. Jude's",
        chapterCode: 'FOLIO IV · VESPERS',
        location: 'Belfry Cistern, Lazaretto Ward',
        timestamp: '14 Nov 1665 · 21:40',
        weatherOrMood: 'Freezing River Fog',
      },
      actor: {
        name: 'Sister Verena of Ulm',
        epithet: 'Infirmarian & Keeper of the Quarantine Ledger',
        allegiance: 'Order of St. Roch · Southwark Chapter',
        monogram: 'SV',
        disposition: 'Measured · Withholding',
      },
      dialogue: {
        speaker: 'Sister Verena of Ulm',
        stageDirection:
          'She lowers her brass dark-lantern until the shuttered beam catches the wet saltpetre crust along the masonry.',
        utterance:
          'You carry the magistrate’s wax, yet you step around the lime pit like a man who has already buried one household this winter. Ask quickly; the curfew watch bolts the grate at ten.',
        innerMonologue:
          'Notice: the third ledger leaf has been cut clean from the binding with a surgical lancet.',
      },
      meters: [
        {
          id: 'sanity',
          label: 'Composure & Lucidity',
          current: 74,
          max: 100,
          unit: '%',
          tone: 'spirit',
        },
        {
          id: 'contagion',
          label: 'Miasma Exposure',
          current: 28,
          max: 100,
          unit: '%',
          tone: 'hazard',
        },
        {
          id: 'lantern',
          label: 'Lantern Tallow Reserve',
          current: 85,
          max: 100,
          unit: 'min',
          tone: 'vital',
        },
      ],
      inventory: [
        {
          id: 'writ',
          name: "Coroner's Warrant",
          detail: 'Red Seal of Guildhall',
          quantity: 1,
        },
        {
          id: 'vinegar',
          name: 'Four-Thieves Vinegar',
          detail: 'Camphor & Rue',
          quantity: 2,
        },
        {
          id: 'florin',
          name: 'Clipped Silver Shillings',
          detail: 'Crown Mint',
          quantity: 14,
        },
      ],
      choices: {
        promptHeader: 'Select Your Inquiry',
        items: [
          {
            id: 'c1',
            label: 'Demand the missing leaf from the November burial register',
            cue: 'Presses guildhall authority against monastic immunity',
            riskTag: 'STRICT',
          },
          {
            id: 'c2',
            label: 'Unshutter the grate beneath the silent ash-bell',
            cue: 'Descends toward the cistern sluice',
            riskTag: 'MIASMA +8',
          },
          {
            id: 'c3',
            label: 'Offer camphor vinegar for the fever ward before questioning',
            cue: 'Softens Sister Verena’s guarded stance',
            riskTag: 'TRUST',
          },
        ],
      },
    },
  }),

  Object.freeze({
    id: 'yunmeng-broken-sword',
    label: '云梦泽·残剑问心录 (Xianxia Ink Scroll)',
    recommendedTheme: 'eastern-xianxia',
    guidedEightEdits: Object.freeze([
      '@meter qi current=136',
      '@dialogue utterance="「此剑断于甲子年霜降。施主若为剑魄而来，不妨先听听芦苇荡里那三声更鼓。」"',
      '@choice x1 label="以指叩剑脊，试探匣中残魂共鸣" riskTag="剑意激荡"',
      '@chronicle weatherOrMood="夜雨潇潇 · 寒江独钓"',
      '@meter karma current=-24',
      '@dialogue stageDirection="白衣渡客将竹笠微抬，檐角雨水顺着青玉剑穗滴入乌篷船底。"',
      '@choice x2 cue="损耗一缕先天紫气，稳固识海" riskTag="心魔 -15"',
      '@meter demon current=89 label="太阴心魔劫数 · 九转玄冥真气逆冲侵蚀度"',
    ]),
    worldJson: {
      chronicle: {
        worldTitle: '云梦泽 · 残剑问心录',
        chapterCode: '卷叁 · 寒江夜渡',
        location: '洞庭南麓 · 沉剑芦洲',
        timestamp: '丙寅年霜降 · 亥时三刻',
        weatherOrMood: '江雾弥漫 · 残月如钩',
      },
      actor: {
        name: '沈清晏',
        epithet: '太虚观弃徒 · 守渡执剑人',
        allegiance: '云梦散修 · 旧天枢剑阁',
        monogram: '清晏',
        disposition: '淡漠 · 剑气内敛',
      },
      dialogue: {
        speaker: '沈清晏',
        stageDirection: '舟头青灯微晃，他以粗布缓拭半截断刃，刃口映出水面碎银般的月影。',
        utterance:
          '「渡船只载归人，不载问剑之客。你袖中那枚天枢残佩已裂作三瓣——莫非阁下至今仍信当年封山是一场意外？」',
        innerMonologue: '识海感应：对方丹田气机虽稳，左肩却隐有旧年玄冥寒毒未清。',
      },
      meters: [
        {
          id: 'qi',
          label: '紫府灵力 · Meridian Qi',
          current: 118,
          max: 100,
          unit: '周天',
          tone: 'vital',
        },
        {
          id: 'demon',
          label: '心魔侵蚀 · Heart-Demon Surge',
          current: 62,
          max: 100,
          unit: '%',
          tone: 'hazard',
        },
        {
          id: 'karma',
          label: '宗门因果 · Sect Karma Ledger',
          current: 35,
          max: 100,
          unit: '筹',
          tone: 'spirit',
        },
      ],
      inventory: [
        {
          id: 'jade',
          name: '裂纹天枢玉佩',
          detail: '刻有旧阁剑纹',
          quantity: 1,
        },
        {
          id: 'pill',
          name: '九转清心丹',
          detail: '丹鼎派上品',
          quantity: 3,
        },
        {
          id: 'talisman',
          name: '镇水朱砂符',
          detail: '云梦渡口通行',
          quantity: 5,
        },
      ],
      choices: {
        promptHeader: '抉择 · 问心应对',
        items: [
          {
            id: 'x1',
            label: '亮出半枚天枢剑佩，追问甲子年封山真相',
            cue: '正面触及太虚观旧讳',
            riskTag: '因果 +10',
          },
          {
            id: 'x2',
            label: '奉上一壶寒潭雪酿，只谈风月不谈旧宗',
            cue: '暂缓试探，静观舟行去向',
            riskTag: '稳妥',
          },
          {
            id: 'x3',
            label: '默运玄冥真气封住船桨水脉',
            cue: '若被识破恐引剑意反噬',
            riskTag: '凶险',
          },
        ],
      },
    },
  }),

  Object.freeze({
    id: 'kestrel-9-telemetry',
    label: 'Relay Kestrel-9 (Analog Cassette Sci-Fi + Extreme Bounds)',
    recommendedTheme: 'tactical-chronicle',
    guidedEightEdits: Object.freeze([
      '@meter thermal current=158',
      '@dialogue utterance="TAPE TRACK 04B: Hard seal holding on Umbilical B, but radiator louvers three through six are welded open. Confirm manual purge before periapsis."',
      '@choice k1 label="Engage explosive bolts on Umbilical B" riskTag="NO-RETURN"',
      '@chronicle timestamp="MET 412:19:08 // PERIAPSIS -04m"',
      '@meter drift current=-45',
      '@dialogue innerMonologue="BUS NOTE: Gyro B parity checksum matches the missing survey tender from 1976."',
      '@choice k3 cue="Routes reserve bus power into transponder horn" riskTag="THERMAL +22"',
      '@meter o2 current=78 label="O2 Scrubbed Cabin Partial Pressure Reserve"',
    ]),
    worldJson: {
      chronicle: {
        worldTitle: 'RELAY STATION KESTREL-9',
        chapterCode: 'TAPE 04 // DOCKING RING',
        location: 'Lagrange L2 Salvage Orbit · Bay 03',
        timestamp: 'MET 412:14:52 // DAYLIGHT PASS',
        weatherOrMood: 'SOLAR FLUX HIGH · HARD VACUUM',
      },
      actor: {
        name: 'Warrant Officer Mara Vance',
        epithet: 'Flight Systems & Magnetic-Tape Archivist',
        allegiance: 'Meridian Orbital Survey · Cutter 07',
        monogram: 'MV7',
        disposition: 'NOMINAL · VOICE CALM',
      },
      dialogue: {
        speaker: 'W/O MARA VANCE [VOX-CH2]',
        stageDirection:
          'Capstan reels click into reverse inside the bulkhead console; an amber parity lamp latches on panel C.',
        utterance:
          'Telemetry drum is spinning, pilot. Somebody pulled the master clock crystal before abandoning Kestrel-9, yet the attitude thrusters fired a three-second station-keeping burn twenty minutes ago.',
        innerMonologue:
          'ANOMALY LOG: Airlock cycle counter reads 0194 against manifest ceiling 0192.',
      },
      meters: [
        {
          id: 'o2',
          label: 'O2 Partial Pressure Reserve',
          current: 84,
          max: 100,
          unit: 'kPa',
          tone: 'vital',
        },
        {
          id: 'thermal',
          label: 'Radiator Loop Thermal Load (Over-Cap Stress)',
          current: 142,
          max: 100,
          unit: '%',
          tone: 'hazard',
        },
        {
          id: 'drift',
          label: 'Doppler Phase Drift (Negative Offset)',
          current: -18,
          max: 100,
          unit: 'Hz',
          tone: 'spirit',
        },
        {
          id: 'archive',
          label:
            'Magnetic Tape Telemetry Checksum Parity & Long-Label Overflow Containment Stress Channel 79-ALPHA-EXTENDED',
          current: 9845200,
          max: 10000000,
          unit: 'blk',
          tone: 'neutral',
        },
      ],
      inventory: [
        {
          id: 'reel',
          name: '1/2-Inch Master Reel 04',
          detail: 'Write-Protect Tab Removed',
          quantity: 1,
        },
        {
          id: 'fuse',
          name: 'Ceramic Bus Cartridges',
          detail: '28V Avionics Spec',
          quantity: 6,
        },
        {
          id: 'tether',
          name: 'Braided Steel EVA Umbilical',
          detail: '18m Rated',
          quantity: 2,
        },
      ],
      choices: {
        promptHeader: 'COMMAND SWITCH // SELECT ACTION',
        items: [
          {
            id: 'k1',
            label: 'Mount Master Reel 04 onto local reader head A',
            cue: 'Bypasses station bus; plays raw attitude thruster log',
            riskTag: 'SAFE',
          },
          {
            id: 'k2',
            label: 'Cycle inner airlock hatch to inspect Bay 03 suit rack',
            cue: 'Draws 6 kPa cabin reserve for pressure equalization',
            riskTag: 'O2 -6',
          },
          {
            id: 'k3',
            label: 'Dump radiator loop B coolant into shadow manifold',
            cue: 'Clears thermal overcharge at cost of IR plume signature',
            riskTag: 'SIGNAL',
          },
        ],
      },
    },
  }),
]);

// Raw third-party SillyTavern chara_card_v2 / loose Tavern World-JSON examples for testing
// arbitrary unseen-world paste -> 3-direction dynamic synthesis.
export const UNSEEN_WORLD_SAMPLES = Object.freeze([
  Object.freeze({
    id: 'unseen-cyber-clinic',
    label: 'Unseen Cyberpunk chara_card_v2 (Neo-Kowloon Street Clinic)',
    rawJson: {
      spec: 'chara_card_v2',
      spec_version: '2.0',
      data: {
        name: 'Dr. Rei Kurokawa',
        description: 'Back-alley neural splice surgeon operating beneath Kowloon Substation 14',
        personality: 'Dry · Surgical · Zero Corp Tolerance',
        scenario: 'Substation 14 Ripperdoc Basement · Typhoon Signal No. 8',
        first_mes:
          '*Soldering iron smoke curls past an amber oscilloscope tube as Rei taps the diagnostic socket behind your ear.* Hold still. Whoever burned this military-grade Arasaka ICE breaker into your optic bus bypassed every thermal fuse. Give me ninety seconds before corp trace triangulation locks onto this transformer.',
        tags: ['cyberpunk', 'neural-implant', 'kowloon-grid'],
        character_book: {
          name: 'Neo-Kowloon Neural Ledger',
          entries: [
            { keys: ['ICE-Breaker Mk.IV'], content: 'Prototype military decryptor shard' },
            { keys: ['Coolant Ampoule'], content: 'Sub-zero fluorocarbon neural flush' },
          ],
        },
      },
    },
  }),

  Object.freeze({
    id: 'unseen-modern-cafe-zh',
    label: 'Unseen Modern Urban JSON (梅雨季深夜唱片咖啡馆)',
    rawJson: {
      world: {
        title: '代官山 · 梅雨季深夜黑胶咖啡馆',
        chapter: '第柒夜 · 打烊之后',
        location: '东京代官山旧街角 · 琥珀音像店二楼',
        time: '23:45 · 末班电车前二十分钟',
        weather: '梅雨微凉 · 玻璃起雾',
      },
      character: {
        name: '林知夏',
        role: '独立黑胶买手 · 夜班咖啡师',
        faction: 'Amber Vinyl & Roast 主理人',
        disposition: '温柔克制 · 若有所思',
      },
      greeting:
        '*唱针滑入爵士黑胶的尾奏，她将一杯热手冲推到吧台木垫上，指尖轻轻擦去杯壁水珠。*「外面的雨一时半会儿停不了。你要找的那张 1998 年绝版试音碟，我替你留在柜台最下面一层了——不过今晚你看起来不像是只为了唱片来的。」',
      stats: {
        rapport: { label: '默契与好感 · Rapport', current: 76, max: 100, unit: '%', tone: 'vital' },
        calm: { label: '夜晚松弛度 · Evening Calm', current: 88, max: 100, unit: '%', tone: 'spirit' },
        secret: { label: '未言心事 · Unspoken Words', current: 42, max: 100, unit: '%', tone: 'hazard' },
      },
      items: ['1998 绝版爵士黑胶', '手冲肯尼亚热咖啡', '末班山手线车票'],
    },
  }),

  Object.freeze({
    id: 'unseen-eldritch-lighthouse',
    label: 'Unseen Cosmic-Horror Card (Blackwater Abyssal Lighthouse)',
    rawJson: {
      char_name: 'Keeper Gideon Marsh',
      title: 'Blackwater Shoal Containment Beacon',
      scenario: 'Lantern Gallery, 14 Miles Off Innsmouth Reef · 03:12 AM',
      personality: 'Trembling · Vigilant · Salt-Stained',
      mood: 'Black Fog & Sub-Audible Sonar Hum',
      first_mes:
        '*He bars the copper storm-hatch behind you and points toward the Fresnel lens—where a pale green flame burns downward instead of up.* Do not look directly at the trough between the swells. The Bureau relief boat was due six days ago, and every compass on this rock now points straight down into the abyssal trench.',
      tags: ['eldritch', 'sanity-check', 'containment-seal'],
    },
  }),
]);
