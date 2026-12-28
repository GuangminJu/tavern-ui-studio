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

// Explicit boundary adapter for SillyTavern chara_card_v2 envelopes carrying extensions.peachland_hud.
function unwrapTavernEnvelope(root) {
  if (root.spec === 'chara_card_v2' && isPlainRecord(root.data)) {
    const data = root.data;
    const hud = isPlainRecord(data.extensions) && isPlainRecord(data.extensions.peachland_hud)
      ? data.extensions.peachland_hud
      : null;
    if (!hud) {
      return null;
    }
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
        '$.data.extensions.peachland_hud',
        'MissingCharaCardV2HudExtension',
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
