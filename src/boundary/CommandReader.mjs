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

export const CommandParseError = Object.freeze({
  MalformedCommandJson: 'MalformedCommandJson',
  CommandNotObject: 'CommandNotObject',
  UnknownPatchKind: 'UnknownPatchKind',
  UnknownField: 'UnknownField',
  InvalidSlotId: 'InvalidSlotId',
  InvalidFieldValue: 'InvalidFieldValue',
  EmptyPatchPayload: 'EmptyPatchPayload',
  MalformedDirective: 'MalformedDirective',
});

const CHRONICLE_FIELDS = new Set([
  'worldTitle',
  'chapterCode',
  'location',
  'timestamp',
  'weatherOrMood',
]);

const ACTOR_FIELDS = new Set(['name', 'epithet', 'allegiance', 'monogram', 'disposition']);
const DIALOGUE_FIELDS = new Set(['speaker', 'stageDirection', 'utterance', 'innerMonologue']);

function isPlainRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function commandFail(code, detail) {
  return fail(Object.freeze({ code, detail }));
}

function parseDialogueFieldValue(field, rawValue) {
  switch (field) {
    case 'speaker':
      return ShortLabel.parse(rawValue);
    case 'utterance':
      return ProseText.parse(rawValue);
    case 'stageDirection':
    case 'innerMonologue':
      return OptionalProse.parse(rawValue);
    default:
      return fail('UnknownDialogueField');
  }
}

export class CommandReader {
  constructor() {
    throw new TypeError('CommandReader is a stateless boundary parser');
  }

  static parseObject(raw) {
    if (!isPlainRecord(raw)) {
      return commandFail(CommandParseError.CommandNotObject, 'Command must be a JSON object');
    }

    switch (raw.kind) {
      case 'patch-chronicle-field': {
        if (typeof raw.field !== 'string' || !CHRONICLE_FIELDS.has(raw.field)) {
          return commandFail(CommandParseError.UnknownField, `chronicle.${String(raw.field)}`);
        }
        const parsed = ShortLabel.parse(raw.value);
        if (!parsed.ok) {
          return commandFail(CommandParseError.InvalidFieldValue, parsed.error);
        }
        return ok(
          Object.freeze({
            kind: 'patch-chronicle-field',
            targetRegion: 'chronicle',
            field: raw.field,
            value: parsed.value,
          }),
        );
      }

      case 'patch-actor-field': {
        if (typeof raw.field !== 'string' || !ACTOR_FIELDS.has(raw.field)) {
          return commandFail(CommandParseError.UnknownField, `actor.${String(raw.field)}`);
        }
        const parsed = ShortLabel.parse(raw.value);
        if (!parsed.ok) {
          return commandFail(CommandParseError.InvalidFieldValue, parsed.error);
        }
        return ok(
          Object.freeze({
            kind: 'patch-actor-field',
            targetRegion: 'actor',
            field: raw.field,
            value: parsed.value,
          }),
        );
      }

      case 'patch-dialogue-field': {
        if (typeof raw.field !== 'string' || !DIALOGUE_FIELDS.has(raw.field)) {
          return commandFail(CommandParseError.UnknownField, `dialogue.${String(raw.field)}`);
        }
        const parsed = parseDialogueFieldValue(raw.field, raw.value);
        if (!parsed.ok) {
          return commandFail(CommandParseError.InvalidFieldValue, parsed.error);
        }
        return ok(
          Object.freeze({
            kind: 'patch-dialogue-field',
            targetRegion: 'dialogue',
            field: raw.field,
            value: parsed.value,
          }),
        );
      }

      case 'patch-meter': {
        const slotId = SlotId.parse(raw.slotId);
        if (!slotId.ok) {
          return commandFail(CommandParseError.InvalidSlotId, slotId.error);
        }

        const changes = {};
        let count = 0;

        if (raw.label !== undefined) {
          const label = ShortLabel.parse(raw.label);
          if (!label.ok) return commandFail(CommandParseError.InvalidFieldValue, label.error);
          changes.label = label.value;
          count += 1;
        }
        if (raw.current !== undefined) {
          if (typeof raw.current !== 'number' || !Number.isFinite(raw.current)) {
            return commandFail(CommandParseError.InvalidFieldValue, 'NonFiniteCurrent');
          }
          changes.current = Object.is(raw.current, -0) ? 0 : raw.current;
          count += 1;
        }
        if (raw.max !== undefined) {
          if (typeof raw.max !== 'number' || !Number.isFinite(raw.max)) {
            return commandFail(CommandParseError.InvalidFieldValue, 'NonFiniteMax');
          }
          changes.max = Object.is(raw.max, -0) ? 0 : raw.max;
          count += 1;
        }
        if (raw.unit !== undefined) {
          const unit = OptionalLabel.parse(raw.unit);
          if (!unit.ok) return commandFail(CommandParseError.InvalidFieldValue, unit.error);
          changes.unit = unit.value;
          count += 1;
        }
        if (raw.tone !== undefined) {
          const tone = MeterTone.parse(raw.tone);
          if (!tone.ok) return commandFail(CommandParseError.InvalidFieldValue, tone.error);
          changes.tone = tone.value;
          count += 1;
        }

        if (count === 0) {
          return commandFail(CommandParseError.EmptyPatchPayload, 'Meter patch specifies no fields');
        }

        return ok(
          Object.freeze({
            kind: 'patch-meter',
            targetRegion: 'meters',
            slotId: slotId.value,
            changes: Object.freeze(changes),
          }),
        );
      }

      case 'patch-inventory': {
        const slotId = SlotId.parse(raw.slotId);
        if (!slotId.ok) {
          return commandFail(CommandParseError.InvalidSlotId, slotId.error);
        }

        const changes = {};
        let count = 0;

        if (raw.name !== undefined) {
          const name = ShortLabel.parse(raw.name);
          if (!name.ok) return commandFail(CommandParseError.InvalidFieldValue, name.error);
          changes.name = name.value;
          count += 1;
        }
        if (raw.detail !== undefined) {
          const detail = OptionalLabel.parse(raw.detail);
          if (!detail.ok) return commandFail(CommandParseError.InvalidFieldValue, detail.error);
          changes.detail = detail.value;
          count += 1;
        }
        if (raw.quantity !== undefined) {
          const quantity = ItemQuantity.parse(raw.quantity);
          if (!quantity.ok) return commandFail(CommandParseError.InvalidFieldValue, quantity.error);
          changes.quantity = quantity.value;
          count += 1;
        }

        if (count === 0) {
          return commandFail(CommandParseError.EmptyPatchPayload, 'Inventory patch specifies no fields');
        }

        return ok(
          Object.freeze({
            kind: 'patch-inventory',
            targetRegion: 'inventory',
            slotId: slotId.value,
            changes: Object.freeze(changes),
          }),
        );
      }

      case 'patch-choice': {
        const slotId = SlotId.parse(raw.slotId);
        if (!slotId.ok) {
          return commandFail(CommandParseError.InvalidSlotId, slotId.error);
        }

        const changes = {};
        let count = 0;

        if (raw.label !== undefined) {
          const label = ShortLabel.parse(raw.label);
          if (!label.ok) return commandFail(CommandParseError.InvalidFieldValue, label.error);
          changes.label = label.value;
          count += 1;
        }
        if (raw.cue !== undefined) {
          const cue = OptionalLabel.parse(raw.cue);
          if (!cue.ok) return commandFail(CommandParseError.InvalidFieldValue, cue.error);
          changes.cue = cue.value;
          count += 1;
        }
        if (raw.riskTag !== undefined) {
          const riskTag = OptionalLabel.parse(raw.riskTag);
          if (!riskTag.ok) return commandFail(CommandParseError.InvalidFieldValue, riskTag.error);
          changes.riskTag = riskTag.value;
          count += 1;
        }

        if (count === 0) {
          return commandFail(CommandParseError.EmptyPatchPayload, 'Choice patch specifies no fields');
        }

        return ok(
          Object.freeze({
            kind: 'patch-choice',
            targetRegion: 'choices',
            slotId: slotId.value,
            changes: Object.freeze(changes),
          }),
        );
      }

      case 'patch-choices-header': {
        const header = ShortLabel.parse(raw.promptHeader);
        if (!header.ok) {
          return commandFail(CommandParseError.InvalidFieldValue, header.error);
        }
        return ok(
          Object.freeze({
            kind: 'patch-choices-header',
            targetRegion: 'choices',
            promptHeader: header.value,
          }),
        );
      }

      default:
        return commandFail(CommandParseError.UnknownPatchKind, String(raw.kind));
    }
  }

  static parseJson(jsonText) {
    if (typeof jsonText !== 'string') {
      return commandFail(CommandParseError.MalformedCommandJson, 'Input must be string');
    }
    let decoded;
    try {
      decoded = JSON.parse(jsonText);
    } catch (err) {
      return commandFail(
        CommandParseError.MalformedCommandJson,
        err instanceof Error ? err.message : 'JsonSyntaxError',
      );
    }
    return CommandReader.parseObject(decoded);
  }

  // Parses concise Agent studio directives such as:
  //   @meter sanity current=18 label="Lucidity Reserve"
  //   @dialogue utterance="The bell did not ring itself."
  //   @choice c2 label="Unseal the reliquary" riskTag="HERESY"
  static parseDirective(line) {
    if (typeof line !== 'string') {
      return commandFail(CommandParseError.MalformedDirective, 'Directive must be string');
    }
    const trimmed = line.trim();
    if (trimmed.startsWith('{')) {
      return CommandReader.parseJson(trimmed);
    }
    if (!trimmed.startsWith('@')) {
      return commandFail(
        CommandParseError.MalformedDirective,
        'Directive must start with @region or be a JSON tool-call object',
      );
    }

    const tokens = tokenizeDirective(trimmed);
    if (!tokens.ok) {
      return tokens;
    }
    const parts = tokens.value;
    const head = parts[0];

    if (head === '@chronicle' || head === '@actor' || head === '@dialogue') {
      if (parts.length !== 2 || typeof parts[1] !== 'object') {
        return commandFail(
          CommandParseError.MalformedDirective,
          `Usage: ${head} field="value"`,
        );
      }
      const kindMap = {
        '@chronicle': 'patch-chronicle-field',
        '@actor': 'patch-actor-field',
        '@dialogue': 'patch-dialogue-field',
      };
      return CommandReader.parseObject({
        kind: kindMap[head],
        field: parts[1].key,
        value: parts[1].rawValue,
      });
    }

    if (head === '@meter' || head === '@inventory' || head === '@choice') {
      if (parts.length < 3 || typeof parts[1] !== 'string') {
        return commandFail(
          CommandParseError.MalformedDirective,
          `Usage: ${head} <slotId> key=value ...`,
        );
      }
      const kindMap = {
        '@meter': 'patch-meter',
        '@inventory': 'patch-inventory',
        '@choice': 'patch-choice',
      };
      const payload = { kind: kindMap[head], slotId: parts[1] };
      for (let i = 2; i < parts.length; i += 1) {
        const kv = parts[i];
        if (typeof kv !== 'object') {
          return commandFail(CommandParseError.MalformedDirective, 'Expected key=value argument');
        }
        if (
          (head === '@meter' && (kv.key === 'current' || kv.key === 'max')) ||
          (head === '@inventory' && kv.key === 'quantity')
        ) {
          const num = Number(kv.rawValue);
          payload[kv.key] = kv.rawValue.trim() === '' ? NaN : num;
        } else {
          payload[kv.key] = kv.rawValue;
        }
      }
      return CommandReader.parseObject(payload);
    }

    return commandFail(CommandParseError.UnknownPatchKind, head);
  }
}

function tokenizeDirective(input) {
  const result = [];
  let idx = 0;
  const len = input.length;

  while (idx < len) {
    while (idx < len && /\s/.test(input[idx])) {
      idx += 1;
    }
    if (idx >= len) break;

    const start = idx;
    while (idx < len && !/\s/.test(input[idx]) && input[idx] !== '=') {
      idx += 1;
    }
    const word = input.slice(start, idx);
    if (word.length === 0) {
      return commandFail(CommandParseError.MalformedDirective, 'Unexpected = without key');
    }

    if (idx < len && input[idx] === '=') {
      idx += 1;
      if (idx < len && (input[idx] === '"' || input[idx] === "'")) {
        const quote = input[idx];
        idx += 1;
        let buf = '';
        let closed = false;
        while (idx < len) {
          const ch = input[idx];
          if (ch === '\\' && idx + 1 < len) {
            const next = input[idx + 1];
            buf += next === 'n' ? '\n' : next;
            idx += 2;
          } else if (ch === quote) {
            closed = true;
            idx += 1;
            break;
          } else {
            buf += ch;
            idx += 1;
          }
        }
        if (!closed) {
          return commandFail(CommandParseError.MalformedDirective, 'Unterminated quoted string');
        }
        result.push({ key: word, rawValue: buf });
      } else {
        const valStart = idx;
        while (idx < len && !/\s/.test(input[idx])) {
          idx += 1;
        }
        result.push({ key: word, rawValue: input.slice(valStart, idx) });
      }
    } else {
      result.push(word);
    }
  }

  return ok(result);
}
