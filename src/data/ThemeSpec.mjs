import { LayoutSpec } from './LayoutSpec.mjs';
import { fail, ok, ShortLabel, SlotId } from './TextValue.mjs';

const ConstructToken = Symbol('ThemeSpec.Construct');

export const FONT_PROFILES = Object.freeze([
  'editorial-serif',
  'songti-scroll',
  'industrial-mono',
  'humanist-sans',
  'crt-phosphor',
  'typewriter-casefile',
]);

export const CREST_MOTIFS = Object.freeze([
  'wax-seal',
  'cinnabar-chop',
  'telemetry-plate',
  'phosphor-reticle',
  'editorial-monogram',
  'occult-astrolabe',
]);

export const CHOICE_NUMERAL_STYLES = Object.freeze([
  'roman',
  'chinese',
  'bracket-digits',
  'editorial-dash',
  'hex-bus',
]);

export const SURFACE_PATTERNS = Object.freeze([
  'vellum-grain',
  'xuan-laid-lines',
  'technical-grid',
  'linen-weave',
  'crt-scanlines',
  'clean-matte',
]);

export const TRACK_STYLES = Object.freeze([
  'copperplate-hatch',
  'ink-stroke',
  'segmented-ticks',
  'hairline-bar',
]);

export const PALETTE_KEYS = Object.freeze([
  'surface',
  'plateBg',
  'dialogueBg',
  'inkStrong',
  'ink',
  'inkMuted',
  'rule',
  'ruleStrong',
  'accentPrimary',
  'accentAlert',
  'fillVital',
  'fillSpirit',
  'fillHazard',
  'badgeBg',
  'badgeFg',
]);

function srgbChannelLinear(channelByte) {
  const c = channelByte / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export class HexColor {
  static PATTERN = /^#[0-9a-fA-F]{6}$/;

  #hex;
  #r;
  #g;
  #b;

  constructor(token, hex, r, g, b) {
    if (token !== ConstructToken) {
      throw new TypeError('HexColor can only be constructed via HexColor.parse()');
    }
    this.#hex = hex;
    this.#r = r;
    this.#g = g;
    this.#b = b;
    Object.freeze(this);
  }

  static parse(raw) {
    if (typeof raw !== 'string') {
      return fail('ColorNotString');
    }
    const trimmed = raw.trim();
    const expanded = /^#[0-9a-fA-F]{3}$/.test(trimmed)
      ? `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`
      : trimmed;
    if (!HexColor.PATTERN.test(expanded)) {
      return fail('MalformedHexColor');
    }
    const upper = expanded.toUpperCase();
    const r = Number.parseInt(upper.slice(1, 3), 16);
    const g = Number.parseInt(upper.slice(3, 5), 16);
    const b = Number.parseInt(upper.slice(5, 7), 16);
    return ok(new HexColor(ConstructToken, upper, r, g, b));
  }

  get() {
    return this.#hex;
  }

  relativeLuminance() {
    return (
      0.2126 * srgbChannelLinear(this.#r) +
      0.7152 * srgbChannelLinear(this.#g) +
      0.0722 * srgbChannelLinear(this.#b)
    );
  }

  static contrastRatio(colorA, colorB) {
    const lumA = colorA.relativeLuminance();
    const lumB = colorB.relativeLuminance();
    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  toHsl() {
    const r = this.#r / 255;
    const g = this.#g / 255;
    const b = this.#b / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) {
      return { h: 0, s: 0, l };
    }
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === r) {
      h = (g - b) / d + (g < b ? 6 : 0);
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    return { h: h * 60, s, l };
  }

  equals(other) {
    return other instanceof HexColor && other.#hex === this.#hex;
  }
}

export class ThemeSpec {
  constructor(token, props) {
    if (token !== ConstructToken) {
      throw new TypeError('ThemeSpec can only be constructed via ThemeSpec.assemble()');
    }
    this.id = props.id;
    this.title = props.title;
    this.subtitle = props.subtitle;
    this.eraTag = props.eraTag;
    this.sectionLabels = props.sectionLabels;
    this.palette = props.palette;
    this.fontProfile = props.fontProfile;
    this.crestMotif = props.crestMotif;
    this.choiceNumeral = props.choiceNumeral;
    this.surfacePattern = props.surfacePattern;
    this.trackStyle = props.trackStyle;
    this.defaultLayout = props.defaultLayout;
    this.originTag = props.originTag;
    Object.freeze(this);
  }

  static assemble(props) {
    if (!(props.id instanceof SlotId)) throw new TypeError('ThemeSpec.id must be SlotId');
    if (!(props.title instanceof ShortLabel)) throw new TypeError('ThemeSpec.title must be ShortLabel');
    if (!(props.subtitle instanceof ShortLabel)) {
      throw new TypeError('ThemeSpec.subtitle must be ShortLabel');
    }
    if (!(props.eraTag instanceof ShortLabel)) throw new TypeError('ThemeSpec.eraTag must be ShortLabel');
    if (!(props.defaultLayout instanceof LayoutSpec)) {
      throw new TypeError('ThemeSpec.defaultLayout must be LayoutSpec');
    }
    if (!FONT_PROFILES.includes(props.fontProfile)) {
      throw new TypeError(`Invalid ThemeSpec.fontProfile: ${String(props.fontProfile)}`);
    }
    if (!CREST_MOTIFS.includes(props.crestMotif)) {
      throw new TypeError(`Invalid ThemeSpec.crestMotif: ${String(props.crestMotif)}`);
    }
    if (!CHOICE_NUMERAL_STYLES.includes(props.choiceNumeral)) {
      throw new TypeError(`Invalid ThemeSpec.choiceNumeral: ${String(props.choiceNumeral)}`);
    }
    if (!SURFACE_PATTERNS.includes(props.surfacePattern)) {
      throw new TypeError(`Invalid ThemeSpec.surfacePattern: ${String(props.surfacePattern)}`);
    }
    if (!TRACK_STYLES.includes(props.trackStyle)) {
      throw new TypeError(`Invalid ThemeSpec.trackStyle: ${String(props.trackStyle)}`);
    }

    const frozenPalette = {};
    for (const key of PALETTE_KEYS) {
      if (!(props.palette?.[key] instanceof HexColor)) {
        throw new TypeError(`ThemeSpec.palette.${key} must be HexColor`);
      }
      frozenPalette[key] = props.palette[key];
    }

    const frozenSectionLabels = Object.freeze({
      meters: props.sectionLabels.meters,
      inventory: props.sectionLabels.inventory,
    });
    if (
      !(frozenSectionLabels.meters instanceof ShortLabel) ||
      !(frozenSectionLabels.inventory instanceof ShortLabel)
    ) {
      throw new TypeError('ThemeSpec.sectionLabels requires ShortLabel values');
    }

    return new ThemeSpec(ConstructToken, {
      ...props,
      palette: Object.freeze(frozenPalette),
      sectionLabels: frozenSectionLabels,
    });
  }

  getCode() {
    return this.id.get();
  }

  equals(other) {
    return other instanceof ThemeSpec && other.id.equals(this.id);
  }
}
