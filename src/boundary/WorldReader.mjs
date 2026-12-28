import {
  fail,
  ItemQuantity,
  MeterTone,
  ok,
  OptionalLabel,
  OptionalProse,
  ProseText,
  ShortLabel,
  SlotId,
} from '../data/TextValue.mjs';
import { MeterRange } from '../data/MeterRange.mjs';
import {
  createActorRegion,
  createChoiceSlot,
  createChoicesRegion,
  createChronicleRegion,
  createDialogueRegion,
  createInventoryRegion,
  createInventorySlot,
  createMeterSlot,
  createMetersRegion,
  WorldCard,
} from '../data/WorldCard.mjs';

export const WorldParseError = Object.freeze({
  MalformedJson: 'MalformedJson',
  RootNotObject: 'RootNotObject',
  UnknownRootKey: 'UnknownRootKey',
  InvalidChronicle: 'InvalidChronicle',
  InvalidActor: 'InvalidActor',
  InvalidDialogue: 'InvalidDialogue',
  EmptyMeters: 'EmptyMeters',
  DuplicateMeterId: 'DuplicateMeterId',
  InvalidMeter: 'InvalidMeter',
  DuplicateInventoryId: 'DuplicateInventoryId',
  InvalidInventory: 'InvalidInventory',
  EmptyChoices: 'EmptyChoices',
  DuplicateChoiceId: 'DuplicateChoiceId',
  InvalidChoice: 'InvalidChoice',
});

const ALLOWED_CANONICAL_KEYS = new Set([
  'chronicle',
  'actor',
  'dialogue',
  'meters',
  'inventory',
  'choices',
]);

function isPlainRecord(candidate) {
  return typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);
}

function makeError(code, field, reason) {
  return fail(Object.freeze({ code, field, reason }));
}

function assertOnlyKeys(record, allowedSet, errorCode, prefix) {
  for (const key of Object.keys(record)) {
    if (!allowedSet.has(key)) {
      return makeError(errorCode, `${prefix}.${key}`, 'UnknownKey');
    }
  }
  return null;
}

function nonEmptyText(candidate) {
  return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null;
}

function clipSingleLine(text, maxLen = 200) {
  const cleaned = String(text).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.length <= maxLen ? cleaned : `${cleaned.slice(0, maxLen - 1)}…`;
}

function slugifyId(rawText, fallbackPrefix, index) {
  const ascii = String(rawText ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (ascii.length > 0 && /^[a-z0-9]/.test(ascii)) {
    return ascii.slice(0, 40);
  }
  return `${fallbackPrefix}_${index + 1}`;
}

function deriveMonogram(actorName) {
  const trimmed = actorName.trim();
  if (/[\u4e00-\u9fff]/.test(trimmed)) {
    const cjk = [...trimmed].filter((ch) => /[\u4e00-\u9fff]/.test(ch)).join('');
    return cjk.slice(-2) || trimmed.slice(0, 2);
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 3).toUpperCase();
}

function splitGreetingIntoStageAndUtterance(rawMessage, characterName) {
  const replaced = rawMessage
    .replace(/\{\{char\}\}/gi, characterName)
    .replace(/\{\{user\}\}/gi, 'Traveler')
    .trim();

  const leadingActionMatch = replaced.match(/^\*([^*]{4,500})\*\s*([\s\S]+)$/);
  if (leadingActionMatch) {
    return {
      stageDirection: leadingActionMatch[1].trim(),
      utterance: leadingActionMatch[2].trim(),
    };
  }
  return {
    stageDirection: '',
    utterance: replaced,
  };
}

function inferContextualMeters(corpusText) {
  const hasCjk = /[\u4e00-\u9fff]/.test(corpusText);
  if (/cyber|neural|implant|neon|hack|netrun|corp|赛博|义体|神经|黑客|霓虹/i.test(corpusText)) {
    return hasCjk
      ? [
          { id: 'sync', label: '神经同步率 · Neural Sync', current: 82, max: 100, unit: '%', tone: 'vital' },
          { id: 'overload', label: '义体热负荷 · Cyberware Heat', current: 64, max: 100, unit: '%', tone: 'hazard' },
          { id: 'trace', label: 'ICE 追踪警戒 · Grid Trace', current: 28, max: 100, unit: '%', tone: 'spirit' },
        ]
      : [
          { id: 'sync', label: 'Neural Link Integrity', current: 82, max: 100, unit: '%', tone: 'vital' },
          { id: 'heat', label: 'Cortex Thermal Flux', current: 64, max: 100, unit: '%', tone: 'hazard' },
          { id: 'cred', label: 'Black-ICE Trace Exposure', current: 28, max: 100, unit: '%', tone: 'spirit' },
        ];
  }
  if (/eldritch|abyss|sanity|occult|ritual|anomaly|cult|horror|克苏鲁|理智|诡秘|深渊|污染|收容/i.test(corpusText)) {
    return hasCjk
      ? [
          { id: 'sanity', label: '理智清明值 · Sanity', current: 58, max: 100, unit: '%', tone: 'spirit' },
          { id: 'taint', label: '深渊侵蚀度 · Eldritch Taint', current: 41, max: 100, unit: '%', tone: 'hazard' },
          { id: 'ward', label: '封印稳定度 · Seal Ward', current: 75, max: 100, unit: '%', tone: 'vital' },
        ]
      : [
          { id: 'sanity', label: 'Rational Composure', current: 58, max: 100, unit: '%', tone: 'spirit' },
          { id: 'dread', label: 'Abyssal Resonance', current: 41, max: 100, unit: '%', tone: 'hazard' },
          { id: 'lamp', label: 'Warding Lantern Oil', current: 75, max: 100, unit: 'min', tone: 'vital' },
        ];
  }
  if (/cafe|coffee|school|campus|tokyo|shibuya|apartment|modern|咖啡|校园|现代|日常|便利店|好感|都市/i.test(corpusText)) {
    return hasCjk
      ? [
          { id: 'rapport', label: '默契与好感 · Rapport', current: 68, max: 100, unit: '%', tone: 'vital' },
          { id: 'mood', label: '松弛度 · Evening Calm', current: 80, max: 100, unit: '%', tone: 'spirit' },
          { id: 'tension', label: '未言心事 · Unspoken Tension', current: 34, max: 100, unit: '%', tone: 'hazard' },
        ]
      : [
          { id: 'rapport', label: 'Mutual Rapport', current: 68, max: 100, unit: '%', tone: 'vital' },
          { id: 'composure', label: 'Conversational Ease', current: 80, max: 100, unit: '%', tone: 'spirit' },
          { id: 'tension', label: 'Unspoken Tension', current: 34, max: 100, unit: '%', tone: 'hazard' },
        ];
  }
  return hasCjk
    ? [
        { id: 'vitality', label: '状态精力 · Vitality', current: 85, max: 100, unit: '%', tone: 'vital' },
        { id: 'resolve', label: '心神定力 · Resolve', current: 72, max: 100, unit: '%', tone: 'spirit' },
        { id: 'threat', label: '局势险度 · Hazard', current: 30, max: 100, unit: '%', tone: 'hazard' },
      ]
    : [
        { id: 'vitality', label: 'Vitality & Readiness', current: 85, max: 100, unit: '%', tone: 'vital' },
        { id: 'resolve', label: 'Focus & Composure', current: 72, max: 100, unit: '%', tone: 'spirit' },
        { id: 'danger', label: 'Ambient Threat', current: 30, max: 100, unit: '%', tone: 'hazard' },
      ];
}

function adaptLooseMeters(rawMeters, fallbackCorpus) {
  if (Array.isArray(rawMeters) && rawMeters.length > 0) {
    const usedIds = new Set();
    return rawMeters.map((item, idx) => {
      if (!isPlainRecord(item)) return item;
      let id = nonEmptyText(item.id) ?? slugifyId(item.label ?? item.name, 'stat', idx);
      if (usedIds.has(id)) id = `${id}_${idx + 1}`;
      usedIds.add(id);
      const toneRaw = nonEmptyText(item.tone)?.toLowerCase();
      const tone = ['vital', 'spirit', 'hazard', 'neutral'].includes(toneRaw)
        ? toneRaw
        : idx % 3 === 0
          ? 'vital'
          : idx % 3 === 1
            ? 'spirit'
            : 'hazard';
      return {
        id,
        label: clipSingleLine(item.label ?? item.name ?? `Channel ${idx + 1}`),
        current: typeof item.current === 'number' ? item.current : Number(item.value ?? 50),
        max: typeof item.max === 'number' ? item.max : 100,
        unit: typeof item.unit === 'string' ? item.unit : '%',
        tone,
      };
    });
  }

  if (isPlainRecord(rawMeters) && Object.keys(rawMeters).length > 0) {
    return Object.entries(rawMeters).map(([key, val], idx) => {
      if (isPlainRecord(val)) {
        return {
          id: slugifyId(key, 'stat', idx),
          label: clipSingleLine(val.label ?? key),
          current: Number(val.current ?? val.value ?? 50),
          max: Number(val.max ?? 100),
          unit: typeof val.unit === 'string' ? val.unit : '',
          tone: ['vital', 'spirit', 'hazard', 'neutral'].includes(val.tone) ? val.tone : 'vital',
        };
      }
      return {
        id: slugifyId(key, 'stat', idx),
        label: clipSingleLine(key),
        current: Number(val),
        max: 100,
        unit: '',
        tone: idx % 2 === 0 ? 'vital' : 'spirit',
      };
    });
  }

  return inferContextualMeters(fallbackCorpus);
}

function adaptLooseInventory(rawInv, tags, bookEntries) {
  if (Array.isArray(rawInv) && rawInv.length > 0) {
    return rawInv.slice(0, 8).map((entry, idx) => {
      if (typeof entry === 'string') {
        return {
          id: `item_${idx + 1}`,
          name: clipSingleLine(entry, 80),
          detail: '',
          quantity: 1,
        };
      }
      const qty = Number.isInteger(entry?.quantity) && entry.quantity >= 1 ? entry.quantity : 1;
      return {
        id: nonEmptyText(entry?.id) ?? slugifyId(entry?.name, 'item', idx),
        name: clipSingleLine(entry?.name ?? entry?.title ?? `Item ${idx + 1}`, 80),
        detail: clipSingleLine(entry?.detail ?? entry?.description ?? '', 80),
        quantity: qty,
      };
    });
  }

  if (Array.isArray(bookEntries) && bookEntries.length > 0) {
    return bookEntries.slice(0, 4).map((entry, idx) => {
      const keyName = Array.isArray(entry?.keys) ? entry.keys[0] : entry?.comment;
      return {
        id: `lore_${idx + 1}`,
        name: clipSingleLine(keyName ?? `Lore Entry ${idx + 1}`, 60),
        detail: clipSingleLine(entry?.content ?? '', 60),
        quantity: 1,
      };
    });
  }

  if (Array.isArray(tags) && tags.length > 0) {
    return tags
      .filter((t) => typeof t === 'string' && t.trim().length > 0)
      .slice(0, 4)
      .map((tag, idx) => ({
        id: `tag_${idx + 1}`,
        name: clipSingleLine(tag, 50),
        detail: 'World Tag',
        quantity: 1,
      }));
  }

  return [];
}

function adaptLooseChoices(rawChoices, actorName, hasCjk) {
  const list = Array.isArray(rawChoices)
    ? rawChoices
    : isPlainRecord(rawChoices) && Array.isArray(rawChoices.items)
      ? rawChoices.items
      : null;

  if (list && list.length > 0) {
    const header =
      (isPlainRecord(rawChoices) && nonEmptyText(rawChoices.promptHeader)) ||
      (hasCjk ? '抉择 · 回应行动' : 'Choose Your Response');
    return {
      promptHeader: clipSingleLine(header, 80),
      items: list.slice(0, 6).map((item, idx) => {
        if (typeof item === 'string') {
          return {
            id: `c${idx + 1}`,
            label: clipSingleLine(item, 160),
            cue: '',
            riskTag: '',
          };
        }
        return {
          id: nonEmptyText(item?.id) ?? `c${idx + 1}`,
          label: clipSingleLine(item?.label ?? item?.text ?? item?.action ?? `Option ${idx + 1}`, 160),
          cue: clipSingleLine(item?.cue ?? item?.hint ?? '', 120),
          riskTag: clipSingleLine(item?.riskTag ?? item?.risk ?? item?.tag ?? '', 32),
        };
      }),
    };
  }

  return hasCjk
    ? {
        promptHeader: '抉择 · 推进剧情',
        items: [
          {
            id: 'c1',
            label: `顺着${actorName}的话锋追问关键细节`,
            cue: '深入探查当前场景线索',
            riskTag: '洞察',
          },
          {
            id: 'c2',
            label: '不动声色环顾四周环境异样',
            cue: '保持安全距离，留意潜在变数',
            riskTag: '稳妥',
          },
          {
            id: 'c3',
            label: '打破沉默，直接表明来意与底牌',
            cue: '加快节奏，可能改变对方态度',
            riskTag: '博弈',
          },
        ],
      }
    : {
        promptHeader: 'Select Your Next Move',
        items: [
          {
            id: 'c1',
            label: `Press ${actorName} on what was left unsaid`,
            cue: 'Probes the immediate tension in the scene',
            riskTag: 'INSIGHT',
          },
          {
            id: 'c2',
            label: 'Survey the surroundings before committing',
            cue: 'Maintains cover and notes environmental details',
            riskTag: 'CAUTIOUS',
          },
          {
            id: 'c3',
            label: 'Lay your credentials on the table and force a decision',
            cue: 'Shifts disposition immediately',
            riskTag: 'DIRECT',
          },
        ],
      };
}

// Explicit boundary adapter for:
// 1. Canonical 6-region Peachland World-JSON (passes straight through strict canonical checks)
// 2. SillyTavern chara_card_v2 with extensions.peachland_hud
// 3. Arbitrary unseen SillyTavern chara_card_v2 / v1 cards or custom Tavern World-JSON objects
function unwrapTavernEnvelope(root) {
  const hasAllCanonicalRegions =
    'chronicle' in root &&
    'actor' in root &&
    'dialogue' in root &&
    'meters' in root &&
    'inventory' in root &&
    'choices' in root;
  if (hasAllCanonicalRegions) {
    return root;
  }

  // SillyTavern chara_card_v2 envelope
  if (root.spec === 'chara_card_v2' && isPlainRecord(root.data)) {
    const data = root.data;
    const hud =
      isPlainRecord(data.extensions) && isPlainRecord(data.extensions.peachland_hud)
        ? data.extensions.peachland_hud
        : null;
    if (hud) {
      return {
        chronicle: hud.chronicle,
        actor: {
          name: data.name,
          ...(isPlainRecord(hud.actor) ? hud.actor : {}),
        },
        dialogue: {
          speaker: data.name,
          utterance: data.first_mes,
          ...(isPlainRecord(hud.dialogue) ? hud.dialogue : {}),
        },
        meters: hud.meters,
        inventory: hud.inventory,
        choices: hud.choices,
      };
    }

    // Standard unseen SillyTavern chara_card_v2 without peachland_hud extension:
    // requires name plus at least one narrative prose field (first_mes, description, or scenario).
    const charName = nonEmptyText(data.name);
    const rawNarrative =
      nonEmptyText(data.first_mes) ??
      nonEmptyText(data.description) ??
      nonEmptyText(data.scenario);
    if (!charName || !rawNarrative) {
      return null;
    }

    const book = isPlainRecord(data.character_book) ? data.character_book : null;
    const bookEntries = Array.isArray(book?.entries) ? book.entries : [];
    const corpus = [
      charName,
      data.description ?? '',
      data.personality ?? '',
      data.scenario ?? '',
      data.first_mes ?? '',
      ...(Array.isArray(data.tags) ? data.tags : []),
    ].join(' ');
    const hasCjk = /[\u4e00-\u9fff]/.test(corpus);
    const splitDialogue = splitGreetingIntoStageAndUtterance(rawNarrative, charName);

    return {
      chronicle: {
        worldTitle: clipSingleLine(
          nonEmptyText(book?.name) ?? nonEmptyText(data.world) ?? `${charName} · Chronicle`,
          100,
        ),
        chapterCode: clipSingleLine(
          nonEmptyText(data.character_version)
            ? `CARD ${data.character_version}`
            : hasCjk
              ? '初见 · 序章'
              : 'SCENE 01 // OPENING',
          48,
        ),
        location: clipSingleLine(
          nonEmptyText(data.scenario) ?? (hasCjk ? '未知秘境' : 'Uncharted Locale'),
          96,
        ),
        timestamp: hasCjk ? '当前回合 · 实时' : 'LIVE TURN // 00:01',
        weatherOrMood: clipSingleLine(
          Array.isArray(data.tags) && data.tags.length > 0
            ? data.tags.slice(0, 3).join(' · ')
            : hasCjk
              ? '暗流涌动'
              : 'Atmospheric Tension',
          80,
        ),
      },
      actor: {
        name: clipSingleLine(charName, 80),
        epithet: clipSingleLine(
          nonEmptyText(data.creator_notes) ??
            nonEmptyText(data.description) ??
            (hasCjk ? '核心登场角色' : 'Featured Persona'),
          110,
        ),
        allegiance: clipSingleLine(
          nonEmptyText(book?.name) ??
            nonEmptyText(data.creator) ??
            (hasCjk ? '独立阵营' : 'Independent Affiliation'),
          90,
        ),
        monogram: deriveMonogram(charName),
        disposition: clipSingleLine(
          nonEmptyText(data.personality) ?? (hasCjk ? '审视 · 待机' : 'Observant · Poised'),
          48,
        ),
      },
      dialogue: {
        speaker: clipSingleLine(charName, 80),
        stageDirection: splitDialogue.stageDirection,
        utterance: splitDialogue.utterance,
        innerMonologue: nonEmptyText(data.system_prompt)
          ? clipSingleLine(data.system_prompt, 220)
          : '',
      },
      meters: adaptLooseMeters(data.stats ?? data.meters, corpus),
      inventory: adaptLooseInventory(data.inventory, data.tags, bookEntries),
      choices: adaptLooseChoices(data.choices ?? data.alternate_greetings, charName, hasCjk),
    };
  }

  // Unseen SillyTavern v1 or arbitrary custom Tavern World-JSON object
  const looseWorld = isPlainRecord(root.world) ? root.world : isPlainRecord(root.setting) ? root.setting : null;
  const looseActor = isPlainRecord(root.character)
    ? root.character
    : isPlainRecord(root.npc)
      ? root.npc
      : isPlainRecord(root.actor)
        ? root.actor
        : null;
  const looseCharName =
    nonEmptyText(root.name) ??
    nonEmptyText(root.char_name) ??
    nonEmptyText(looseActor?.name);
  const looseUtterance =
    nonEmptyText(root.first_mes) ??
    nonEmptyText(root.greeting) ??
    nonEmptyText(root.message) ??
    (typeof root.dialogue === 'string' ? nonEmptyText(root.dialogue) : nonEmptyText(root.dialogue?.utterance ?? root.dialogue?.text)) ??
    nonEmptyText(root.description) ??
    nonEmptyText(looseWorld?.intro);

  if (looseCharName && looseUtterance) {
    const corpus = JSON.stringify(root);
    const hasCjk = /[\u4e00-\u9fff]/.test(corpus);
    const split = splitGreetingIntoStageAndUtterance(looseUtterance, looseCharName);
    const worldTitle =
      nonEmptyText(root.worldTitle) ??
      nonEmptyText(root.title) ??
      nonEmptyText(root.world_name) ??
      nonEmptyText(looseWorld?.title) ??
      nonEmptyText(looseWorld?.name) ??
      `${looseCharName} · Chronicle`;

    return {
      chronicle: {
        worldTitle: clipSingleLine(worldTitle, 100),
        chapterCode: clipSingleLine(
          nonEmptyText(looseWorld?.chapter) ??
            nonEmptyText(root.chapter) ??
            (hasCjk ? '卷壹 · 临场' : 'ACT I // LIVE'),
          48,
        ),
        location: clipSingleLine(
          nonEmptyText(looseWorld?.location) ??
            nonEmptyText(root.location) ??
            nonEmptyText(root.scenario) ??
            (hasCjk ? '未知区域' : 'Active Sector'),
          96,
        ),
        timestamp: clipSingleLine(
          nonEmptyText(looseWorld?.time) ??
            nonEmptyText(root.timestamp) ??
            (hasCjk ? '实时纪年' : 'TURN 01'),
          64,
        ),
        weatherOrMood: clipSingleLine(
          nonEmptyText(looseWorld?.weather) ??
            nonEmptyText(looseWorld?.mood) ??
            nonEmptyText(root.mood) ??
            (hasCjk ? '局势微妙' : 'Charged Atmosphere'),
          80,
        ),
      },
      actor: {
        name: clipSingleLine(looseCharName, 80),
        epithet: clipSingleLine(
          nonEmptyText(looseActor?.epithet) ??
            nonEmptyText(looseActor?.role) ??
            nonEmptyText(looseActor?.title) ??
            nonEmptyText(root.description) ??
            (hasCjk ? '场中人物' : 'Key Interlocutor'),
          110,
        ),
        allegiance: clipSingleLine(
          nonEmptyText(looseActor?.allegiance) ??
            nonEmptyText(looseActor?.faction) ??
            (hasCjk ? '所属未明' : 'Independent'),
          90,
        ),
        monogram: nonEmptyText(looseActor?.monogram) ?? deriveMonogram(looseCharName),
        disposition: clipSingleLine(
          nonEmptyText(looseActor?.disposition) ??
            nonEmptyText(looseActor?.mood) ??
            nonEmptyText(root.personality) ??
            (hasCjk ? '冷静观察' : 'Watchful'),
          48,
        ),
      },
      dialogue: {
        speaker: clipSingleLine(
          (isPlainRecord(root.dialogue) && nonEmptyText(root.dialogue.speaker)) || looseCharName,
          80,
        ),
        stageDirection:
          (isPlainRecord(root.dialogue) && nonEmptyText(root.dialogue.stageDirection)) ||
          split.stageDirection,
        utterance: split.utterance,
        innerMonologue:
          (isPlainRecord(root.dialogue) && nonEmptyText(root.dialogue.innerMonologue)) ||
          nonEmptyText(root.inner_monologue) ||
          '',
      },
      meters: adaptLooseMeters(
        root.meters ?? root.stats ?? root.status_bars ?? root.attributes,
        corpus,
      ),
      inventory: adaptLooseInventory(
        root.inventory ?? root.items ?? root.equipment,
        root.tags,
        root.character_book?.entries,
      ),
      choices: adaptLooseChoices(
        root.choices ?? root.options ?? root.actions ?? root.quick_replies,
        looseCharName,
        hasCjk,
      ),
    };
  }

  // Otherwise fall through to strict canonical validation so exact region error codes fire.
  if (root.spec === 'chara_card_v2') {
    return null;
  }
  return root;
}

const CHRONICLE_KEYS = new Set([
  'worldTitle',
  'chapterCode',
  'location',
  'timestamp',
  'weatherOrMood',
]);

function parseChronicle(raw) {
  if (!isPlainRecord(raw)) {
    return makeError(WorldParseError.InvalidChronicle, 'chronicle', 'NotAnObject');
  }
  const unknown = assertOnlyKeys(raw, CHRONICLE_KEYS, WorldParseError.InvalidChronicle, 'chronicle');
  if (unknown) {
    return unknown;
  }

  const worldTitle = ShortLabel.parse(raw.worldTitle);
  if (!worldTitle.ok) return makeError(WorldParseError.InvalidChronicle, 'chronicle.worldTitle', worldTitle.error);

  const chapterCode = ShortLabel.parse(raw.chapterCode);
  if (!chapterCode.ok) return makeError(WorldParseError.InvalidChronicle, 'chronicle.chapterCode', chapterCode.error);

  const location = ShortLabel.parse(raw.location);
  if (!location.ok) return makeError(WorldParseError.InvalidChronicle, 'chronicle.location', location.error);

  const timestamp = ShortLabel.parse(raw.timestamp);
  if (!timestamp.ok) return makeError(WorldParseError.InvalidChronicle, 'chronicle.timestamp', timestamp.error);

  const weatherOrMood = ShortLabel.parse(raw.weatherOrMood);
  if (!weatherOrMood.ok) return makeError(WorldParseError.InvalidChronicle, 'chronicle.weatherOrMood', weatherOrMood.error);

  return ok(
    createChronicleRegion({
      worldTitle: worldTitle.value,
      chapterCode: chapterCode.value,
      location: location.value,
      timestamp: timestamp.value,
      weatherOrMood: weatherOrMood.value,
    }),
  );
}

const ACTOR_KEYS = new Set(['name', 'epithet', 'allegiance', 'monogram', 'disposition']);

function parseActor(raw) {
  if (!isPlainRecord(raw)) {
    return makeError(WorldParseError.InvalidActor, 'actor', 'NotAnObject');
  }
  const unknown = assertOnlyKeys(raw, ACTOR_KEYS, WorldParseError.InvalidActor, 'actor');
  if (unknown) {
    return unknown;
  }

  const name = ShortLabel.parse(raw.name);
  if (!name.ok) return makeError(WorldParseError.InvalidActor, 'actor.name', name.error);

  const epithet = ShortLabel.parse(raw.epithet);
  if (!epithet.ok) return makeError(WorldParseError.InvalidActor, 'actor.epithet', epithet.error);

  const allegiance = ShortLabel.parse(raw.allegiance);
  if (!allegiance.ok) return makeError(WorldParseError.InvalidActor, 'actor.allegiance', allegiance.error);

  const monogram = ShortLabel.parse(raw.monogram);
  if (!monogram.ok) return makeError(WorldParseError.InvalidActor, 'actor.monogram', monogram.error);

  const disposition = ShortLabel.parse(raw.disposition);
  if (!disposition.ok) return makeError(WorldParseError.InvalidActor, 'actor.disposition', disposition.error);

  return ok(
    createActorRegion({
      name: name.value,
      epithet: epithet.value,
      allegiance: allegiance.value,
      monogram: monogram.value,
      disposition: disposition.value,
    }),
  );
}

const DIALOGUE_KEYS = new Set(['speaker', 'stageDirection', 'utterance', 'innerMonologue']);

function parseDialogue(raw) {
  if (!isPlainRecord(raw)) {
    return makeError(WorldParseError.InvalidDialogue, 'dialogue', 'NotAnObject');
  }
  const unknown = assertOnlyKeys(raw, DIALOGUE_KEYS, WorldParseError.InvalidDialogue, 'dialogue');
  if (unknown) {
    return unknown;
  }

  const speaker = ShortLabel.parse(raw.speaker);
  if (!speaker.ok) return makeError(WorldParseError.InvalidDialogue, 'dialogue.speaker', speaker.error);

  const stageDirection = OptionalProse.parse(raw.stageDirection);
  if (!stageDirection.ok) {
    return makeError(WorldParseError.InvalidDialogue, 'dialogue.stageDirection', stageDirection.error);
  }

  const utterance = ProseText.parse(raw.utterance);
  if (!utterance.ok) return makeError(WorldParseError.InvalidDialogue, 'dialogue.utterance', utterance.error);

  const innerMonologue = OptionalProse.parse(raw.innerMonologue);
  if (!innerMonologue.ok) {
    return makeError(WorldParseError.InvalidDialogue, 'dialogue.innerMonologue', innerMonologue.error);
  }

  return ok(
    createDialogueRegion({
      speaker: speaker.value,
      stageDirection: stageDirection.value,
      utterance: utterance.value,
      innerMonologue: innerMonologue.value,
    }),
  );
}

const METER_KEYS = new Set(['id', 'label', 'current', 'max', 'unit', 'tone']);

function parseMeters(raw) {
  if (!Array.isArray(raw)) {
    return makeError(WorldParseError.InvalidMeter, 'meters', 'NotAnArray');
  }
  if (raw.length === 0) {
    return makeError(WorldParseError.EmptyMeters, 'meters', 'RequiresAtLeastOneMeter');
  }

  const seenIds = new Set();
  const slots = [];

  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    const prefix = `meters[${i}]`;
    if (!isPlainRecord(entry)) {
      return makeError(WorldParseError.InvalidMeter, prefix, 'NotAnObject');
    }
    const unknown = assertOnlyKeys(entry, METER_KEYS, WorldParseError.InvalidMeter, prefix);
    if (unknown) return unknown;

    const id = SlotId.parse(entry.id);
    if (!id.ok) return makeError(WorldParseError.InvalidMeter, `${prefix}.id`, id.error);

    if (seenIds.has(id.value.get())) {
      return makeError(WorldParseError.DuplicateMeterId, `${prefix}.id`, id.value.get());
    }
    seenIds.add(id.value.get());

    const label = ShortLabel.parse(entry.label);
    if (!label.ok) return makeError(WorldParseError.InvalidMeter, `${prefix}.label`, label.error);

    const range = MeterRange.parse(entry.current, entry.max);
    if (!range.ok) return makeError(WorldParseError.InvalidMeter, `${prefix}.range`, range.error);

    const unit = OptionalLabel.parse(entry.unit);
    if (!unit.ok) return makeError(WorldParseError.InvalidMeter, `${prefix}.unit`, unit.error);

    const tone = MeterTone.parse(entry.tone);
    if (!tone.ok) return makeError(WorldParseError.InvalidMeter, `${prefix}.tone`, tone.error);

    slots.push(
      createMeterSlot({
        id: id.value,
        label: label.value,
        range: range.value,
        unit: unit.value,
        tone: tone.value,
      }),
    );
  }

  return ok(createMetersRegion(slots));
}

const INVENTORY_KEYS = new Set(['id', 'name', 'detail', 'quantity']);

function parseInventory(raw) {
  if (!Array.isArray(raw)) {
    return makeError(WorldParseError.InvalidInventory, 'inventory', 'NotAnArray');
  }

  const seenIds = new Set();
  const slots = [];

  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    const prefix = `inventory[${i}]`;
    if (!isPlainRecord(entry)) {
      return makeError(WorldParseError.InvalidInventory, prefix, 'NotAnObject');
    }
    const unknown = assertOnlyKeys(entry, INVENTORY_KEYS, WorldParseError.InvalidInventory, prefix);
    if (unknown) return unknown;

    const id = SlotId.parse(entry.id);
    if (!id.ok) return makeError(WorldParseError.InvalidInventory, `${prefix}.id`, id.error);

    if (seenIds.has(id.value.get())) {
      return makeError(WorldParseError.DuplicateInventoryId, `${prefix}.id`, id.value.get());
    }
    seenIds.add(id.value.get());

    const name = ShortLabel.parse(entry.name);
    if (!name.ok) return makeError(WorldParseError.InvalidInventory, `${prefix}.name`, name.error);

    const detail = OptionalLabel.parse(entry.detail);
    if (!detail.ok) return makeError(WorldParseError.InvalidInventory, `${prefix}.detail`, detail.error);

    const quantity = ItemQuantity.parse(entry.quantity);
    if (!quantity.ok) return makeError(WorldParseError.InvalidInventory, `${prefix}.quantity`, quantity.error);

    slots.push(
      createInventorySlot({
        id: id.value,
        name: name.value,
        detail: detail.value,
        quantity: quantity.value,
      }),
    );
  }

  return ok(createInventoryRegion(slots));
}

const CHOICES_CONTAINER_KEYS = new Set(['promptHeader', 'items']);
const CHOICE_SLOT_KEYS = new Set(['id', 'label', 'cue', 'riskTag']);

function parseChoices(raw) {
  if (!isPlainRecord(raw)) {
    return makeError(WorldParseError.InvalidChoice, 'choices', 'NotAnObject');
  }
  const unknownContainer = assertOnlyKeys(
    raw,
    CHOICES_CONTAINER_KEYS,
    WorldParseError.InvalidChoice,
    'choices',
  );
  if (unknownContainer) return unknownContainer;

  const promptHeader = ShortLabel.parse(raw.promptHeader);
  if (!promptHeader.ok) {
    return makeError(WorldParseError.InvalidChoice, 'choices.promptHeader', promptHeader.error);
  }

  if (!Array.isArray(raw.items)) {
    return makeError(WorldParseError.InvalidChoice, 'choices.items', 'NotAnArray');
  }
  if (raw.items.length === 0) {
    return makeError(WorldParseError.EmptyChoices, 'choices.items', 'RequiresAtLeastOneChoice');
  }

  const seenIds = new Set();
  const slots = [];

  for (let i = 0; i < raw.items.length; i += 1) {
    const entry = raw.items[i];
    const prefix = `choices.items[${i}]`;
    if (!isPlainRecord(entry)) {
      return makeError(WorldParseError.InvalidChoice, prefix, 'NotAnObject');
    }
    const unknownSlot = assertOnlyKeys(entry, CHOICE_SLOT_KEYS, WorldParseError.InvalidChoice, prefix);
    if (unknownSlot) return unknownSlot;

    const id = SlotId.parse(entry.id);
    if (!id.ok) return makeError(WorldParseError.InvalidChoice, `${prefix}.id`, id.error);

    if (seenIds.has(id.value.get())) {
      return makeError(WorldParseError.DuplicateChoiceId, `${prefix}.id`, id.value.get());
    }
    seenIds.add(id.value.get());

    const label = ShortLabel.parse(entry.label);
    if (!label.ok) return makeError(WorldParseError.InvalidChoice, `${prefix}.label`, label.error);

    const cue = OptionalLabel.parse(entry.cue);
    if (!cue.ok) return makeError(WorldParseError.InvalidChoice, `${prefix}.cue`, cue.error);

    const riskTag = OptionalLabel.parse(entry.riskTag);
    if (!riskTag.ok) return makeError(WorldParseError.InvalidChoice, `${prefix}.riskTag`, riskTag.error);

    slots.push(
      createChoiceSlot({
        id: id.value,
        label: label.value,
        cue: cue.value,
        riskTag: riskTag.value,
      }),
    );
  }

  return ok(createChoicesRegion(promptHeader.value, slots));
}

export class WorldReader {
  constructor() {
    throw new TypeError('WorldReader is a stateless boundary parser');
  }

  static parseObject(rawInput) {
    if (!isPlainRecord(rawInput)) {
      return makeError(WorldParseError.RootNotObject, '$', 'RootMustBeJsonObject');
    }

    const unwrapped = unwrapTavernEnvelope(rawInput);
    if (!unwrapped) {
      return makeError(
        WorldParseError.RootNotObject,
        '$.data',
        'MissingCharaCardV2NarrativeOrHud',
      );
    }

    for (const key of Object.keys(unwrapped)) {
      if (!ALLOWED_CANONICAL_KEYS.has(key)) {
        return makeError(WorldParseError.UnknownRootKey, `$.${key}`, 'UnknownRootKey');
      }
    }

    const chronicle = parseChronicle(unwrapped.chronicle);
    if (!chronicle.ok) return chronicle;

    const actor = parseActor(unwrapped.actor);
    if (!actor.ok) return actor;

    const dialogue = parseDialogue(unwrapped.dialogue);
    if (!dialogue.ok) return dialogue;

    const meters = parseMeters(unwrapped.meters);
    if (!meters.ok) return meters;

    const inventory = parseInventory(unwrapped.inventory);
    if (!inventory.ok) return inventory;

    const choices = parseChoices(unwrapped.choices);
    if (!choices.ok) return choices;

    return ok(
      WorldCard.assemble({
        chronicle: chronicle.value,
        actor: actor.value,
        dialogue: dialogue.value,
        meters: meters.value,
        inventory: inventory.value,
        choices: choices.value,
      }),
    );
  }

  static parseJson(jsonText) {
    if (typeof jsonText !== 'string') {
      return makeError(WorldParseError.MalformedJson, '$', 'InputNotString');
    }
    let decoded;
    try {
      decoded = JSON.parse(jsonText);
    } catch (err) {
      return makeError(
        WorldParseError.MalformedJson,
        '$',
        err instanceof Error ? err.message : 'JsonSyntaxError',
      );
    }
    return WorldReader.parseObject(decoded);
  }
}
