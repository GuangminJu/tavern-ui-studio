import {
  assertNever,
  ItemQuantity,
  MeterTone,
  OptionalLabel,
  OptionalProse,
  ProseText,
  ShortLabel,
  SlotId,
} from './TextValue.mjs';
import { MeterRange } from './MeterRange.mjs';

// Module-private token stands in for C++ private constructors in JavaScript ESM.
const ConstructToken = Symbol('WorldCard.Construct');

export const REGION_NAMES = Object.freeze([
  'chronicle',
  'actor',
  'dialogue',
  'meters',
  'inventory',
  'choices',
]);

function assertInstance(value, ExpectedClass, fieldName) {
  if (!(value instanceof ExpectedClass)) {
    throw new TypeError(`Expected ${fieldName} to be an instance of ${ExpectedClass.name}`);
  }
}

export function createChronicleRegion(fields) {
  assertInstance(fields.worldTitle, ShortLabel, 'chronicle.worldTitle');
  assertInstance(fields.chapterCode, ShortLabel, 'chronicle.chapterCode');
  assertInstance(fields.location, ShortLabel, 'chronicle.location');
  assertInstance(fields.timestamp, ShortLabel, 'chronicle.timestamp');
  assertInstance(fields.weatherOrMood, ShortLabel, 'chronicle.weatherOrMood');
  return Object.freeze({
    worldTitle: fields.worldTitle,
    chapterCode: fields.chapterCode,
    location: fields.location,
    timestamp: fields.timestamp,
    weatherOrMood: fields.weatherOrMood,
  });
}

export function createActorRegion(fields) {
  assertInstance(fields.name, ShortLabel, 'actor.name');
  assertInstance(fields.epithet, ShortLabel, 'actor.epithet');
  assertInstance(fields.allegiance, ShortLabel, 'actor.allegiance');
  assertInstance(fields.monogram, ShortLabel, 'actor.monogram');
  assertInstance(fields.disposition, ShortLabel, 'actor.disposition');
  return Object.freeze({
    name: fields.name,
    epithet: fields.epithet,
    allegiance: fields.allegiance,
    monogram: fields.monogram,
    disposition: fields.disposition,
  });
}

export function createDialogueRegion(fields) {
  assertInstance(fields.speaker, ShortLabel, 'dialogue.speaker');
  assertInstance(fields.stageDirection, OptionalProse, 'dialogue.stageDirection');
  assertInstance(fields.utterance, ProseText, 'dialogue.utterance');
  assertInstance(fields.innerMonologue, OptionalProse, 'dialogue.innerMonologue');
  return Object.freeze({
    speaker: fields.speaker,
    stageDirection: fields.stageDirection,
    utterance: fields.utterance,
    innerMonologue: fields.innerMonologue,
  });
}

export function createMeterSlot(fields) {
  assertInstance(fields.id, SlotId, 'meter.id');
  assertInstance(fields.label, ShortLabel, 'meter.label');
  assertInstance(fields.range, MeterRange, 'meter.range');
  assertInstance(fields.unit, OptionalLabel, 'meter.unit');
  assertInstance(fields.tone, MeterTone, 'meter.tone');
  return Object.freeze({
    id: fields.id,
    label: fields.label,
    range: fields.range,
    unit: fields.unit,
    tone: fields.tone,
  });
}

export function createMetersRegion(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError('MetersRegion requires a non-empty array of MeterSlot records');
  }
  const seen = new Set();
  const frozenItems = items.map((slot, index) => {
    assertInstance(slot.id, SlotId, `meters[${index}].id`);
    assertInstance(slot.label, ShortLabel, `meters[${index}].label`);
    assertInstance(slot.range, MeterRange, `meters[${index}].range`);
    assertInstance(slot.unit, OptionalLabel, `meters[${index}].unit`);
    assertInstance(slot.tone, MeterTone, `meters[${index}].tone`);
    const key = slot.id.get();
    if (seen.has(key)) {
      throw new TypeError(`Duplicate meter slot id: ${key}`);
    }
    seen.add(key);
    return Object.freeze(slot);
  });
  return Object.freeze({
    items: Object.freeze(frozenItems),
  });
}

export function createInventorySlot(fields) {
  assertInstance(fields.id, SlotId, 'inventory.id');
  assertInstance(fields.name, ShortLabel, 'inventory.name');
  assertInstance(fields.detail, OptionalLabel, 'inventory.detail');
  assertInstance(fields.quantity, ItemQuantity, 'inventory.quantity');
  return Object.freeze({
    id: fields.id,
    name: fields.name,
    detail: fields.detail,
    quantity: fields.quantity,
  });
}

export function createInventoryRegion(items) {
  if (!Array.isArray(items)) {
    throw new TypeError('InventoryRegion requires an array of InventorySlot records');
  }
  const seen = new Set();
  const frozenItems = items.map((slot, index) => {
    assertInstance(slot.id, SlotId, `inventory[${index}].id`);
    assertInstance(slot.name, ShortLabel, `inventory[${index}].name`);
    assertInstance(slot.detail, OptionalLabel, `inventory[${index}].detail`);
    assertInstance(slot.quantity, ItemQuantity, `inventory[${index}].quantity`);
    const key = slot.id.get();
    if (seen.has(key)) {
      throw new TypeError(`Duplicate inventory slot id: ${key}`);
    }
    seen.add(key);
    return Object.freeze(slot);
  });
  return Object.freeze({
    items: Object.freeze(frozenItems),
  });
}

export function createChoiceSlot(fields) {
  assertInstance(fields.id, SlotId, 'choice.id');
  assertInstance(fields.label, ShortLabel, 'choice.label');
  assertInstance(fields.cue, OptionalLabel, 'choice.cue');
  assertInstance(fields.riskTag, OptionalLabel, 'choice.riskTag');
  return Object.freeze({
    id: fields.id,
    label: fields.label,
    cue: fields.cue,
    riskTag: fields.riskTag,
  });
}

export function createChoicesRegion(promptHeader, items) {
  assertInstance(promptHeader, ShortLabel, 'choices.promptHeader');
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError('ChoicesRegion requires a non-empty array of ChoiceSlot records');
  }
  const seen = new Set();
  const frozenItems = items.map((slot, index) => {
    assertInstance(slot.id, SlotId, `choices[${index}].id`);
    assertInstance(slot.label, ShortLabel, `choices[${index}].label`);
    assertInstance(slot.cue, OptionalLabel, `choices[${index}].cue`);
    assertInstance(slot.riskTag, OptionalLabel, `choices[${index}].riskTag`);
    const key = slot.id.get();
    if (seen.has(key)) {
      throw new TypeError(`Duplicate choice slot id: ${key}`);
    }
    seen.add(key);
    return Object.freeze(slot);
  });
  return Object.freeze({
    promptHeader,
    items: Object.freeze(frozenItems),
  });
}

function regionToPlainObject(regionName, regionValue) {
  switch (regionName) {
    case 'chronicle':
      return {
        worldTitle: regionValue.worldTitle.get(),
        chapterCode: regionValue.chapterCode.get(),
        location: regionValue.location.get(),
        timestamp: regionValue.timestamp.get(),
        weatherOrMood: regionValue.weatherOrMood.get(),
      };
    case 'actor':
      return {
        name: regionValue.name.get(),
        epithet: regionValue.epithet.get(),
        allegiance: regionValue.allegiance.get(),
        monogram: regionValue.monogram.get(),
        disposition: regionValue.disposition.get(),
      };
    case 'dialogue':
      return {
        speaker: regionValue.speaker.get(),
        stageDirection: regionValue.stageDirection.get(),
        utterance: regionValue.utterance.get(),
        innerMonologue: regionValue.innerMonologue.get(),
      };
    case 'meters':
      return regionValue.items.map((slot) => ({
        id: slot.id.get(),
        label: slot.label.get(),
        current: slot.range.getCurrent(),
        max: slot.range.getMax(),
        unit: slot.unit.get(),
        tone: slot.tone.get(),
      }));
    case 'inventory':
      return regionValue.items.map((slot) => ({
        id: slot.id.get(),
        name: slot.name.get(),
        detail: slot.detail.get(),
        quantity: slot.quantity.get(),
      }));
    case 'choices':
      return {
        promptHeader: regionValue.promptHeader.get(),
        items: regionValue.items.map((slot) => ({
          id: slot.id.get(),
          label: slot.label.get(),
          cue: slot.cue.get(),
          riskTag: slot.riskTag.get(),
        })),
      };
    default:
      return assertNever(regionName, 'regionToPlainObject');
  }
}

// Synchronous dual-lane 64-bit FNV-1a digest (128-bit hex) so both browser UI and Node compute
// deterministic structural fingerprints with zero async callback indirection.
export function computeDeterministicDigest(serializedText) {
  let laneA = 0xcbf29ce484222325n;
  let laneB = 0x84222325cbf29ce4n;
  const primeA = 0x100000001b3n;
  const primeB = 0x100000001b5n;
  const mask64 = 0xffffffffffffffffn;

  for (let i = 0; i < serializedText.length; i += 1) {
    const code = BigInt(serializedText.charCodeAt(i));
    laneA = ((laneA ^ code) * primeA) & mask64;
    laneB = ((laneB ^ ((code << 5n) | (code >> 3n))) * primeB) & mask64;
  }

  return `${laneA.toString(16).padStart(16, '0')}${laneB.toString(16).padStart(16, '0')}`;
}

export class WorldCard {
  constructor(token, regions) {
    if (token !== ConstructToken) {
      throw new TypeError('WorldCard can only be constructed via WorldCard.assemble()');
    }
    this.chronicle = regions.chronicle;
    this.actor = regions.actor;
    this.dialogue = regions.dialogue;
    this.meters = regions.meters;
    this.inventory = regions.inventory;
    this.choices = regions.choices;
    Object.freeze(this);
  }

  static assemble(regions) {
    if (!regions || typeof regions !== 'object') {
      throw new TypeError('WorldCard.assemble requires all 6 region objects');
    }
    for (const name of REGION_NAMES) {
      if (!regions[name] || typeof regions[name] !== 'object' || !Object.isFrozen(regions[name])) {
        throw new TypeError(`WorldCard.assemble requires a frozen '${name}' region`);
      }
    }
    return new WorldCard(ConstructToken, regions);
  }

  getRegion(regionName) {
    switch (regionName) {
      case 'chronicle':
        return this.chronicle;
      case 'actor':
        return this.actor;
      case 'dialogue':
        return this.dialogue;
      case 'meters':
        return this.meters;
      case 'inventory':
        return this.inventory;
      case 'choices':
        return this.choices;
      default:
        return assertNever(regionName, 'WorldCard.getRegion');
    }
  }

  // Copy-on-write single-region swap: untouched regions retain exact object references (===).
  withRegion(regionName, nextRegionValue) {
    switch (regionName) {
      case 'chronicle':
        return WorldCard.assemble({
          chronicle: nextRegionValue,
          actor: this.actor,
          dialogue: this.dialogue,
          meters: this.meters,
          inventory: this.inventory,
          choices: this.choices,
        });
      case 'actor':
        return WorldCard.assemble({
          chronicle: this.chronicle,
          actor: nextRegionValue,
          dialogue: this.dialogue,
          meters: this.meters,
          inventory: this.inventory,
          choices: this.choices,
        });
      case 'dialogue':
        return WorldCard.assemble({
          chronicle: this.chronicle,
          actor: this.actor,
          dialogue: nextRegionValue,
          meters: this.meters,
          inventory: this.inventory,
          choices: this.choices,
        });
      case 'meters':
        return WorldCard.assemble({
          chronicle: this.chronicle,
          actor: this.actor,
          dialogue: this.dialogue,
          meters: nextRegionValue,
          inventory: this.inventory,
          choices: this.choices,
        });
      case 'inventory':
        return WorldCard.assemble({
          chronicle: this.chronicle,
          actor: this.actor,
          dialogue: this.dialogue,
          meters: this.meters,
          inventory: nextRegionValue,
          choices: this.choices,
        });
      case 'choices':
        return WorldCard.assemble({
          chronicle: this.chronicle,
          actor: this.actor,
          dialogue: this.dialogue,
          meters: this.meters,
          inventory: this.inventory,
          choices: nextRegionValue,
        });
      default:
        return assertNever(regionName, 'WorldCard.withRegion');
    }
  }

  serializeRegion(regionName) {
    return JSON.stringify(regionToPlainObject(regionName, this.getRegion(regionName)));
  }

  digestRegion(regionName) {
    return computeDeterministicDigest(this.serializeRegion(regionName));
  }

  allRegionDigests() {
    return Object.freeze({
      chronicle: this.digestRegion('chronicle'),
      actor: this.digestRegion('actor'),
      dialogue: this.digestRegion('dialogue'),
      meters: this.digestRegion('meters'),
      inventory: this.digestRegion('inventory'),
      choices: this.digestRegion('choices'),
    });
  }

  toPlainObject() {
    return {
      chronicle: regionToPlainObject('chronicle', this.chronicle),
      actor: regionToPlainObject('actor', this.actor),
      dialogue: regionToPlainObject('dialogue', this.dialogue),
      meters: regionToPlainObject('meters', this.meters),
      inventory: regionToPlainObject('inventory', this.inventory),
      choices: regionToPlainObject('choices', this.choices),
    };
  }
}
