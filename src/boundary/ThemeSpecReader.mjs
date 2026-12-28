import { LayoutSpec } from '../data/LayoutSpec.mjs';
import { fail, ok, ShortLabel, SlotId } from '../data/TextValue.mjs';
import {
  CHOICE_NUMERAL_STYLES,
  CREST_MOTIFS,
  FONT_PROFILES,
  HexColor,
  PALETTE_KEYS,
  SURFACE_PATTERNS,
  ThemeSpec,
  TRACK_STYLES,
} from '../data/ThemeSpec.mjs';

export const ThemeParseError = Object.freeze({
  MalformedThemeJson: 'MalformedThemeJson',
  ThemeNotObject: 'ThemeNotObject',
  InvalidThemeField: 'InvalidThemeField',
  InvalidThemeColor: 'InvalidThemeColor',
  LowTextContrast: 'LowTextContrast',
  RejectedAiSlopPalette: 'RejectedAiSlopPalette',
  InvalidSynthesisBatch: 'InvalidSynthesisBatch',
});

function isPlainRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function themeFail(code, field, detail) {
  return fail(Object.freeze({ code, field, detail }));
}

// Programmatic Anti-AI-Slop Guard:
// Rejects clichéd dark-slate (#0f172a / luminance < 0.09) + saturated neon indigo/violet/purple
// (#6366f1 / #8b5cf6 / #a855f7, hue 248..312, saturation > 0.52) dashboard palettes.
function isGenericPurpleNeonSlop(surfaceColor, accentColor) {
  const surfaceLum = surfaceColor.relativeLuminance();
  const accentHsl = accentColor.toHsl();
  const isDarkSlate = surfaceLum < 0.09;
  const isNeonPurpleAccent =
    accentHsl.h >= 248 && accentHsl.h <= 312 && accentHsl.s >= 0.52 && accentHsl.l >= 0.42;
  return isDarkSlate && isNeonPurpleAccent;
}

export class ThemeSpecReader {
  constructor() {
    throw new TypeError('ThemeSpecReader is a stateless boundary parser');
  }

  static parseObject(raw, originTag = 'synthesized-zero-key') {
    if (!isPlainRecord(raw)) {
      return themeFail(ThemeParseError.ThemeNotObject, '$', 'Expected theme JSON object');
    }

    const id = SlotId.parse(raw.id);
    if (!id.ok) return themeFail(ThemeParseError.InvalidThemeField, 'id', id.error);

    const title = ShortLabel.parse(raw.title);
    if (!title.ok) return themeFail(ThemeParseError.InvalidThemeField, 'title', title.error);

    const subtitle = ShortLabel.parse(raw.subtitle);
    if (!subtitle.ok) {
      return themeFail(ThemeParseError.InvalidThemeField, 'subtitle', subtitle.error);
    }

    const eraTag = ShortLabel.parse(raw.eraTag);
    if (!eraTag.ok) return themeFail(ThemeParseError.InvalidThemeField, 'eraTag', eraTag.error);

    if (!isPlainRecord(raw.sectionLabels)) {
      return themeFail(ThemeParseError.InvalidThemeField, 'sectionLabels', 'NotAnObject');
    }
    const metersLabel = ShortLabel.parse(raw.sectionLabels.meters);
    if (!metersLabel.ok) {
      return themeFail(ThemeParseError.InvalidThemeField, 'sectionLabels.meters', metersLabel.error);
    }
    const invLabel = ShortLabel.parse(raw.sectionLabels.inventory);
    if (!invLabel.ok) {
      return themeFail(ThemeParseError.InvalidThemeField, 'sectionLabels.inventory', invLabel.error);
    }

    if (!FONT_PROFILES.includes(raw.fontProfile)) {
      return themeFail(ThemeParseError.InvalidThemeField, 'fontProfile', String(raw.fontProfile));
    }
    if (!CREST_MOTIFS.includes(raw.crestMotif)) {
      return themeFail(ThemeParseError.InvalidThemeField, 'crestMotif', String(raw.crestMotif));
    }
    if (!CHOICE_NUMERAL_STYLES.includes(raw.choiceNumeral)) {
      return themeFail(
        ThemeParseError.InvalidThemeField,
        'choiceNumeral',
        String(raw.choiceNumeral),
      );
    }
    if (!SURFACE_PATTERNS.includes(raw.surfacePattern)) {
      return themeFail(
        ThemeParseError.InvalidThemeField,
        'surfacePattern',
        String(raw.surfacePattern),
      );
    }
    if (!TRACK_STYLES.includes(raw.trackStyle)) {
      return themeFail(ThemeParseError.InvalidThemeField, 'trackStyle', String(raw.trackStyle));
    }

    if (!isPlainRecord(raw.palette)) {
      return themeFail(ThemeParseError.InvalidThemeColor, 'palette', 'NotAnObject');
    }
    const parsedPalette = {};
    for (const key of PALETTE_KEYS) {
      const colorOutcome = HexColor.parse(raw.palette[key]);
      if (!colorOutcome.ok) {
        return themeFail(ThemeParseError.InvalidThemeColor, `palette.${key}`, colorOutcome.error);
      }
      parsedPalette[key] = colorOutcome.value;
    }

    if (
      isGenericPurpleNeonSlop(parsedPalette.surface, parsedPalette.accentPrimary) ||
      isGenericPurpleNeonSlop(parsedPalette.dialogueBg, parsedPalette.accentAlert)
    ) {
      return themeFail(
        ThemeParseError.RejectedAiSlopPalette,
        'palette',
        'Dark-slate + neon-purple/indigo AI-slop palette is forbidden',
      );
    }

    const surfaceContrast = HexColor.contrastRatio(
      parsedPalette.inkStrong,
      parsedPalette.surface,
    );
    const dialogueContrast = HexColor.contrastRatio(
      parsedPalette.inkStrong,
      parsedPalette.dialogueBg,
    );
    if (surfaceContrast < 4.2 || dialogueContrast < 4.2) {
      return themeFail(
        ThemeParseError.LowTextContrast,
        'palette.inkStrong',
        `Contrast too low (surface=${surfaceContrast.toFixed(2)}, dialogue=${dialogueContrast.toFixed(2)})`,
      );
    }

    const layoutOutcome = LayoutSpec.parse(raw.defaultLayout ?? {});
    if (!layoutOutcome.ok) {
      return themeFail(ThemeParseError.InvalidThemeField, 'defaultLayout', layoutOutcome.error);
    }

    return ok(
      ThemeSpec.assemble({
        id: id.value,
        title: title.value,
        subtitle: subtitle.value,
        eraTag: eraTag.value,
        sectionLabels: {
          meters: metersLabel.value,
          inventory: invLabel.value,
        },
        palette: parsedPalette,
        fontProfile: raw.fontProfile,
        crestMotif: raw.crestMotif,
        choiceNumeral: raw.choiceNumeral,
        surfacePattern: raw.surfacePattern,
        trackStyle: raw.trackStyle,
        defaultLayout: layoutOutcome.value,
        originTag,
      }),
    );
  }

  static parseSynthesisBatch(rawInput, originTag = 'synthesized-zero-key') {
    const list = Array.isArray(rawInput)
      ? rawInput
      : isPlainRecord(rawInput) && Array.isArray(rawInput.themes)
        ? rawInput.themes
        : null;

    if (!list || list.length !== 3) {
      return themeFail(
        ThemeParseError.InvalidSynthesisBatch,
        'themes',
        'Expected exactly 3 distinct art-directed ThemeSpec objects',
      );
    }

    const specs = [];
    const seenIds = new Set();
    const arrangements = new Set();

    for (let i = 0; i < list.length; i += 1) {
      const parsed = ThemeSpecReader.parseObject(list[i], originTag);
      if (!parsed.ok) {
        return themeFail(
          parsed.error.code,
          `themes[${i}].${parsed.error.field}`,
          parsed.error.detail,
        );
      }
      const code = parsed.value.getCode();
      if (seenIds.has(code)) {
        return themeFail(ThemeParseError.InvalidSynthesisBatch, `themes[${i}].id`, 'DuplicateThemeId');
      }
      seenIds.add(code);
      arrangements.add(parsed.value.defaultLayout.arrangement);
      specs.push(parsed.value);
    }

    if (arrangements.size < 2) {
      return themeFail(
        ThemeParseError.InvalidSynthesisBatch,
        'themes.defaultLayout',
        'Synthesized directions must propose at least 2 distinct layout arrangements',
      );
    }

    return ok(Object.freeze(specs));
  }

  static parseSynthesisJson(jsonText, originTag = 'synthesized-byok') {
    if (typeof jsonText !== 'string') {
      return themeFail(ThemeParseError.MalformedThemeJson, '$', 'InputNotString');
    }
    const cleaned = jsonText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    let decoded;
    try {
      decoded = JSON.parse(cleaned);
    } catch (err) {
      return themeFail(
        ThemeParseError.MalformedThemeJson,
        '$',
        err instanceof Error ? err.message : 'JsonSyntaxError',
      );
    }
    return ThemeSpecReader.parseSynthesisBatch(decoded, originTag);
  }
}
