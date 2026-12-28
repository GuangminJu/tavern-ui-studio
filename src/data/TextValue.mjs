// Module-private token stands in for C++ private constructors in JavaScript ESM.
const ConstructToken = Symbol('TextValue.Construct');

export function ok(value) {
  return Object.freeze({ ok: true, value });
}

export function fail(error) {
  return Object.freeze({ ok: false, error });
}

export function assertNever(unhandled, context = 'exhaustive switch') {
  throw new Error(`Unhandled variant in ${context}: ${String(unhandled)}`);
}

function assertPrivateToken(token, typeName) {
  if (token !== ConstructToken) {
    throw new TypeError(`${typeName} can only be constructed via ${typeName}.parse()`);
  }
}

function hasDisallowedSingleLineControl(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function hasDisallowedMultilineControl(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    const isAllowedWhitespace = code === 0x09 || code === 0x0a;
    if (!isAllowedWhitespace && (code <= 0x1f || code === 0x7f)) {
      return true;
    }
  }
  return false;
}

export class SlotId {
  static PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/;

  constructor(token, value) {
    assertPrivateToken(token, 'SlotId');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('SlotIdNotString');
    }
    const trimmed = raw.trim();
    if (!SlotId.PATTERN.test(trimmed)) {
      return fail('MalformedSlotId');
    }
    return ok(new SlotId(ConstructToken, trimmed));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof SlotId && other.#value === this.#value;
  }
}

export class ShortLabel {
  static MAX_LENGTH = 240;

  constructor(token, value) {
    assertPrivateToken(token, 'ShortLabel');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('LabelNotString');
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return fail('EmptyLabel');
    }
    if (trimmed.length > ShortLabel.MAX_LENGTH) {
      return fail('LabelTooLong');
    }
    if (hasDisallowedSingleLineControl(trimmed)) {
      return fail('LabelControlCharacters');
    }
    return ok(new ShortLabel(ConstructToken, trimmed));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof ShortLabel && other.#value === this.#value;
  }
}

export class OptionalLabel {
  static MAX_LENGTH = 240;

  constructor(token, value) {
    assertPrivateToken(token, 'OptionalLabel');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (raw === undefined || raw === null) {
      return ok(new OptionalLabel(ConstructToken, ''));
    }
    if (typeof raw !== 'string') {
      return fail('OptionalLabelNotString');
    }
    const trimmed = raw.trim();
    if (trimmed.length > OptionalLabel.MAX_LENGTH) {
      return fail('OptionalLabelTooLong');
    }
    if (hasDisallowedSingleLineControl(trimmed)) {
      return fail('OptionalLabelControlCharacters');
    }
    return ok(new OptionalLabel(ConstructToken, trimmed));
  }

  get() {
    return this.#value;
  }

  isEmpty() {
    return this.#value.length === 0;
  }

  equals(other) {
    return other instanceof OptionalLabel && other.#value === this.#value;
  }
}

export class ProseText {
  static MAX_LENGTH = 4000;

  constructor(token, value) {
    assertPrivateToken(token, 'ProseText');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('ProseNotString');
    }
    const normalized = raw.replace(/\r\n?/g, '\n').trim();
    if (normalized.length === 0) {
      return fail('EmptyProse');
    }
    if (normalized.length > ProseText.MAX_LENGTH) {
      return fail('ProseTooLong');
    }
    if (hasDisallowedMultilineControl(normalized)) {
      return fail('ProseControlCharacters');
    }
    return ok(new ProseText(ConstructToken, normalized));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof ProseText && other.#value === this.#value;
  }
}

export class OptionalProse {
  static MAX_LENGTH = 2000;

  constructor(token, value) {
    assertPrivateToken(token, 'OptionalProse');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (raw === undefined || raw === null) {
      return ok(new OptionalProse(ConstructToken, ''));
    }
    if (typeof raw !== 'string') {
      return fail('OptionalProseNotString');
    }
    const normalized = raw.replace(/\r\n?/g, '\n').trim();
    if (normalized.length > OptionalProse.MAX_LENGTH) {
      return fail('OptionalProseTooLong');
    }
    if (hasDisallowedMultilineControl(normalized)) {
      return fail('OptionalProseControlCharacters');
    }
    return ok(new OptionalProse(ConstructToken, normalized));
  }

  get() {
    return this.#value;
  }

  isEmpty() {
    return this.#value.length === 0;
  }

  equals(other) {
    return other instanceof OptionalProse && other.#value === this.#value;
  }
}

export class ItemQuantity {
  static MAX_COUNT = 999999;

  constructor(token, count) {
    assertPrivateToken(token, 'ItemQuantity');
    this.#count = count;
    Object.freeze(this);
  }

  #count;

  static parse(raw) {
    if (typeof raw !== 'number' || !Number.isInteger(raw)) {
      return fail('QuantityNotInteger');
    }
    if (raw < 1 || raw > ItemQuantity.MAX_COUNT) {
      return fail('QuantityOutOfBounds');
    }
    return ok(new ItemQuantity(ConstructToken, raw));
  }

  get() {
    return this.#count;
  }

  equals(other) {
    return other instanceof ItemQuantity && other.#count === this.#count;
  }
}

export class MeterTone {
  static VALUES = Object.freeze(['vital', 'spirit', 'hazard', 'neutral']);

  constructor(token, value) {
    assertPrivateToken(token, 'MeterTone');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('ToneNotString');
    }
    const normalized = raw.trim().toLowerCase();
    if (!MeterTone.VALUES.includes(normalized)) {
      return fail('UnknownMeterTone');
    }
    return ok(new MeterTone(ConstructToken, normalized));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof MeterTone && other.#value === this.#value;
  }
}

export class ThemeId {
  static VALUES = Object.freeze(['archival-folio', 'eastern-xianxia', 'tactical-chronicle']);

  constructor(token, value) {
    assertPrivateToken(token, 'ThemeId');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('ThemeNotString');
    }
    const normalized = raw.trim().toLowerCase();
    if (!ThemeId.VALUES.includes(normalized)) {
      return fail('UnknownTheme');
    }
    return ok(new ThemeId(ConstructToken, normalized));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof ThemeId && other.#value === this.#value;
  }
}

export class ViewportMode {
  static VALUES = Object.freeze(['mobile-390x844', 'desktop-studio']);

  constructor(token, value) {
    assertPrivateToken(token, 'ViewportMode');
    this.#value = value;
    Object.freeze(this);
  }

  #value;

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('ViewportNotString');
    }
    const normalized = raw.trim().toLowerCase();
    if (!ViewportMode.VALUES.includes(normalized)) {
      return fail('UnknownViewportMode');
    }
    return ok(new ViewportMode(ConstructToken, normalized));
  }

  get() {
    return this.#value;
  }

  equals(other) {
    return other instanceof ViewportMode && other.#value === this.#value;
  }
}
