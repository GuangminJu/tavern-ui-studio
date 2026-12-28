import { assertNever, ThemeId } from '../data/TextValue.mjs';
import { ThemeSpec } from '../data/ThemeSpec.mjs';
import { ThemeSpecReader } from '../boundary/ThemeSpecReader.mjs';

const CHINESE_CHOICE_NUMERALS = Object.freeze([
  '壹',
  '贰',
  '叁',
  '肆',
  '伍',
  '陆',
  '柒',
  '捌',
  '玖',
  '拾',
]);

const ROMAN_CHOICE_NUMERALS = Object.freeze([
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
]);

const HERITAGE_RAW_SPECS = Object.freeze([
  {
    id: 'archival-folio',
    title: 'Alder & Crown Folio',
    subtitle: '17th-Century Cotton-Rag Vellum & Copperplate Rubrication',
    eraTag: 'ARCHIVAL ENGRAVING',
    sectionLabels: {
      meters: 'Vitals & Humours',
      inventory: 'Carried Relics & Scrip',
    },
    fontProfile: 'editorial-serif',
    crestMotif: 'wax-seal',
    choiceNumeral: 'roman',
    surfacePattern: 'vellum-grain',
    trackStyle: 'copperplate-hatch',
    defaultLayout: {
      arrangement: 'chronicle-stack',
      density: 'comfortable',
      meterColumns: 1,
      choiceLayout: 'stacked-ledger',
    },
    palette: {
      surface: '#F3EDE0',
      plateBg: '#EBE2CF',
      dialogueBg: '#F8F4EA',
      inkStrong: '#1F1712',
      ink: '#33271F',
      inkMuted: '#695849',
      rule: '#CFC3AB',
      ruleStrong: '#8D7C63',
      accentPrimary: '#8E2B22',
      accentAlert: '#8E2B22',
      fillVital: '#2D5C51',
      fillSpirit: '#8A6427',
      fillHazard: '#8E2B22',
      badgeBg: '#8E2B22',
      badgeFg: '#F8F4EA',
    },
  },
  {
    id: 'eastern-xianxia',
    title: '玄素丹青 · Ink & Cinnabar',
    subtitle: 'Song-Dynasty Xuan Mulberry Scroll & Intaglio Vermilion Seal',
    eraTag: '宣纸乌丝栏',
    sectionLabels: {
      meters: '气机 · Meridian & Karma',
      inventory: '行囊 · Natal Artifacts',
    },
    fontProfile: 'songti-scroll',
    crestMotif: 'cinnabar-chop',
    choiceNumeral: 'chinese',
    surfacePattern: 'xuan-laid-lines',
    trackStyle: 'ink-stroke',
    defaultLayout: {
      arrangement: 'chronicle-stack',
      density: 'comfortable',
      meterColumns: 1,
      choiceLayout: 'stacked-ledger',
    },
    palette: {
      surface: '#F7F3E8',
      plateBg: '#F0EADB',
      dialogueBg: '#FBF8F0',
      inkStrong: '#171917',
      ink: '#2A2D29',
      inkMuted: '#5D6058',
      rule: '#CBC4B3',
      ruleStrong: '#393C36',
      accentPrimary: '#B63226',
      accentAlert: '#B63226',
      fillVital: '#3E685E',
      fillSpirit: '#8C6735',
      fillHazard: '#B02E23',
      badgeBg: '#B63226',
      badgeFg: '#FBF8F0',
    },
  },
  {
    id: 'tactical-chronicle',
    title: 'Series-79 Field Chronicle',
    subtitle: '1979 Daylight Anodized Telemetry Chassis & Punch-Tape Log',
    eraTag: 'UNIT-79 // ANALOG TAPE',
    sectionLabels: {
      meters: 'CH-BUS // TELEMETRY GAUGES',
      inventory: 'MANIFEST // STOWED KIT',
    },
    fontProfile: 'industrial-mono',
    crestMotif: 'telemetry-plate',
    choiceNumeral: 'bracket-digits',
    surfacePattern: 'technical-grid',
    trackStyle: 'segmented-ticks',
    defaultLayout: {
      arrangement: 'chronicle-stack',
      density: 'comfortable',
      meterColumns: 1,
      choiceLayout: 'stacked-ledger',
    },
    palette: {
      surface: '#E5E1D6',
      plateBg: '#DAD5C7',
      dialogueBg: '#F4F1E7',
      inkStrong: '#151715',
      ink: '#252825',
      inkMuted: '#565952',
      rule: '#B6B1A2',
      ruleStrong: '#5C594F',
      accentPrimary: '#C94A1E',
      accentAlert: '#C94A1E',
      fillVital: '#2F5E46',
      fillSpirit: '#2B4F71',
      fillHazard: '#C94A1E',
      badgeBg: '#191B18',
      badgeFg: '#F4F1E7',
    },
  },
]);

const HERITAGE_SPECS_BY_CODE = (() => {
  const map = new Map();
  for (const raw of HERITAGE_RAW_SPECS) {
    const parsed = ThemeSpecReader.parseObject(raw, 'heritage');
    if (!parsed.ok) {
      throw new Error(`Invalid heritage theme ${raw.id}: ${JSON.stringify(parsed.error)}`);
    }
    map.set(raw.id, parsed.value);
  }
  return map;
})();

const FONT_STACKS = Object.freeze({
  'editorial-serif': {
    display: '"Palatino Linotype", "Book Antiqua", "Iowan Old Style", Georgia, serif',
    body: '"Palatino Linotype", "Book Antiqua", Georgia, serif',
    prose: '"Palatino Linotype", "Book Antiqua", Georgia, serif',
    meta: '"Palatino Linotype", Georgia, serif',
    mono: '"Cascadia Mono", Consolas, monospace',
    metaTransform: 'uppercase',
    titleTracking: '0.01em',
  },
  'songti-scroll': {
    display: '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", Georgia, serif',
    body: '"Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif',
    prose: '"Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif',
    meta: '"Songti SC", "Noto Serif SC", Georgia, serif',
    mono: '"Cascadia Mono", Consolas, monospace',
    metaTransform: 'none',
    titleTracking: '0.04em',
  },
  'industrial-mono': {
    display: '"Bahnschrift", "DIN Alternate", "Franklin Gothic Medium", "Segoe UI", sans-serif',
    body: '"Segoe UI", "Bahnschrift", system-ui, sans-serif',
    prose: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    meta: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    mono: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    metaTransform: 'uppercase',
    titleTracking: '0.03em',
  },
  'humanist-sans': {
    display: '"Optima", "Segoe UI", "Helvetica Neue", system-ui, sans-serif',
    body: '"Segoe UI", "Helvetica Neue", system-ui, sans-serif',
    prose: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    meta: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    mono: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    metaTransform: 'uppercase',
    titleTracking: '0.015em',
  },
  'crt-phosphor': {
    display: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    body: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    prose: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    meta: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    mono: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace',
    metaTransform: 'uppercase',
    titleTracking: '0.04em',
  },
  'typewriter-casefile': {
    display: '"Courier New", "Cascadia Mono", Consolas, monospace',
    body: '"Courier New", Georgia, serif',
    prose: '"Courier New", Consolas, monospace',
    meta: '"Courier New", Consolas, monospace',
    mono: '"Courier New", Consolas, monospace',
    metaTransform: 'uppercase',
    titleTracking: '0.02em',
  },
});

export function formatChoiceIndex(choiceNumeralStyle, zeroBasedIndex) {
  switch (choiceNumeralStyle) {
    case 'roman':
      return `${ROMAN_CHOICE_NUMERALS[zeroBasedIndex] ?? String(zeroBasedIndex + 1)}.`;
    case 'chinese':
      return CHINESE_CHOICE_NUMERALS[zeroBasedIndex] ?? String(zeroBasedIndex + 1);
    case 'bracket-digits':
      return `[${String(zeroBasedIndex + 1).padStart(2, '0')}]`;
    case 'editorial-dash':
      return `0${zeroBasedIndex + 1} —`;
    case 'hex-bus':
      return `0x0${(zeroBasedIndex + 1).toString(16).toUpperCase()}`;
    default:
      return assertNever(choiceNumeralStyle, 'formatChoiceIndex');
  }
}

export function renderCrestMotifSvg(themeSpec, escapedMonogram) {
  const p = themeSpec.palette;
  const accent = p.accentPrimary.get();
  const ink = p.inkStrong.get();
  const bg = p.surface.get();

  switch (themeSpec.crestMotif) {
    case 'wax-seal':
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="${accent}" stroke-width="1.3"/>
        <circle cx="32" cy="32" r="25" fill="none" stroke="${accent}" stroke-width="0.8" stroke-dasharray="2 2"/>
        <path d="M32 5 L34.5 11 L32 9.5 L29.5 11 Z M32 59 L34.5 53 L32 54.5 L29.5 53 Z M5 32 L11 29.5 L9.5 32 L11 34.5 Z M59 32 L53 29.5 L54.5 32 L53 34.5 Z" fill="${accent}"/>
        <text x="32" y="37" text-anchor="middle" font-size="16" font-weight="700" fill="${accent}">${escapedMonogram}</text>
      </svg>`;

    case 'cinnabar-chop':
      return `<svg class="pl-crest-svg pl-cinnabar-chop" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <rect x="5" y="5" width="54" height="54" rx="2" fill="${accent}"/>
        <rect x="9" y="9" width="46" height="46" rx="1" fill="none" stroke="${bg}" stroke-width="1.6"/>
        <path d="M9 17 H15 V9 M49 9 V17 H55 M9 47 H15 V55 M49 55 V47 H55" fill="none" stroke="${bg}" stroke-width="1"/>
        <text x="32" y="39" text-anchor="middle" font-size="18" font-weight="700" fill="${bg}">${escapedMonogram}</text>
      </svg>`;

    case 'telemetry-plate':
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" fill="${p.plateBg.get()}" stroke="${ink}" stroke-width="1.5"/>
        <line x1="3" y1="15" x2="61" y2="15" stroke="${ink}" stroke-width="1"/>
        <circle cx="10" cy="9" r="2.3" fill="${accent}"/>
        <text x="56" y="12" text-anchor="end" font-size="7" font-family="monospace" fill="${ink}">ID-79</text>
        <path d="M12 24 H18 M15 21 V27 M46 50 H52 M49 47 V53" stroke="${p.inkMuted.get()}" stroke-width="1"/>
        <text x="32" y="44" text-anchor="middle" font-size="16" font-weight="700" font-family="monospace" fill="${ink}">${escapedMonogram}</text>
      </svg>`;

    case 'phosphor-reticle':
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <path d="M6 18 V6 H18 M46 6 H58 V18 M58 46 V58 H46 M18 58 H6 V46" fill="none" stroke="${accent}" stroke-width="1.6"/>
        <circle cx="32" cy="32" r="20" fill="none" stroke="${accent}" stroke-width="0.9" stroke-dasharray="4 3"/>
        <line x1="32" y1="8" x2="32" y2="15" stroke="${accent}" stroke-width="1"/>
        <line x1="32" y1="49" x2="32" y2="56" stroke="${accent}" stroke-width="1"/>
        <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" font-family="monospace" fill="${ink}">${escapedMonogram}</text>
      </svg>`;

    case 'editorial-monogram':
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <line x1="6" y1="50" x2="58" y2="50" stroke="${accent}" stroke-width="2"/>
        <text x="32" y="36" text-anchor="middle" font-size="17" font-weight="700" fill="${ink}">${escapedMonogram}</text>
      </svg>`;

    case 'occult-astrolabe':
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="none" stroke="${accent}" stroke-width="1.1"/>
        <polygon points="32,7 54,45 10,45" fill="none" stroke="${p.ruleStrong.get()}" stroke-width="0.8"/>
        <circle cx="32" cy="32" r="17" fill="none" stroke="${accent}" stroke-width="0.9"/>
        <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="${ink}">${escapedMonogram}</text>
      </svg>`;

    default:
      return assertNever(themeSpec.crestMotif, 'renderCrestMotifSvg');
  }
}

export function renderDividerMotifSvg(themeSpec) {
  const accent = themeSpec.palette.accentPrimary.get();
  switch (themeSpec.crestMotif) {
    case 'cinnabar-chop':
      return `<svg class="pl-rule-svg" viewBox="0 0 240 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="4.5" x2="108" y2="4.5" stroke="currentColor" stroke-width="1.1"/>
        <line x1="0" y1="7.5" x2="108" y2="7.5" stroke="currentColor" stroke-width="0.5"/>
        <rect x="115" y="2.5" width="10" height="7" fill="none" stroke="${accent}" stroke-width="1.2"/>
        <line x1="132" y1="4.5" x2="240" y2="4.5" stroke="currentColor" stroke-width="1.1"/>
        <line x1="132" y1="7.5" x2="240" y2="7.5" stroke="currentColor" stroke-width="0.5"/>
      </svg>`;
    case 'telemetry-plate':
    case 'phosphor-reticle':
      return `<svg class="pl-rule-svg" viewBox="0 0 240 10" width="100%" height="10" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="5" x2="240" y2="5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="24" y1="2" x2="24" y2="8" stroke="currentColor" stroke-width="0.9"/>
        <line x1="120" y1="1.5" x2="120" y2="8.5" stroke="${accent}" stroke-width="1.5"/>
        <line x1="216" y1="2" x2="216" y2="8" stroke="currentColor" stroke-width="0.9"/>
      </svg>`;
    default:
      return `<svg class="pl-rule-svg" viewBox="0 0 240 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="6" x2="104" y2="6" stroke="currentColor" stroke-width="0.8"/>
        <polygon points="120,2 126,6 120,10 114,6" fill="none" stroke="${accent}" stroke-width="1"/>
        <circle cx="120" cy="6" r="1.5" fill="${accent}"/>
        <line x1="136" y1="6" x2="240" y2="6" stroke="currentColor" stroke-width="0.8"/>
      </svg>`;
  }
}

export class ThemeCatalog {
  constructor() {
    throw new TypeError('ThemeCatalog is a stateless presentation registry');
  }

  static resolveThemeSpec(themeOrId) {
    if (themeOrId instanceof ThemeSpec) {
      return themeOrId;
    }
    if (themeOrId instanceof ThemeId) {
      const found = HERITAGE_SPECS_BY_CODE.get(themeOrId.get());
      if (!found) {
        throw new Error(`Missing heritage spec for ${themeOrId.get()}`);
      }
      return found;
    }
    throw new TypeError('ThemeCatalog.resolveThemeSpec expects a ThemeSpec or ThemeId');
  }

  static listHeritageSpecs() {
    return ThemeId.VALUES.map((code) => HERITAGE_SPECS_BY_CODE.get(code));
  }

  static compileInlineStyleVars(themeSpec) {
    const spec = ThemeCatalog.resolveThemeSpec(themeSpec);
    const p = spec.palette;
    const f = FONT_STACKS[spec.fontProfile];

    const trackHeight =
      spec.trackStyle === 'segmented-ticks'
        ? '10px'
        : spec.trackStyle === 'hairline-bar'
          ? '6px'
          : '8px';

    const ticks =
      spec.trackStyle === 'segmented-ticks'
        ? 'repeating-linear-gradient(90deg, transparent, transparent calc(25% - 1px), rgba(128,128,120,0.35) calc(25% - 1px), rgba(128,128,120,0.35) 25%)'
        : 'none';

    const makeFill = (hex) =>
      spec.trackStyle === 'copperplate-hatch'
        ? `repeating-linear-gradient(-55deg, ${hex}, ${hex} 3px, rgba(0,0,0,0.18) 3px, rgba(0,0,0,0.18) 5px)`
        : hex;

    return [
      `--pl-surface:${p.surface.get()}`,
      `--pl-plate-bg:${p.plateBg.get()}`,
      `--pl-plate-border:${p.ruleStrong.get()}`,
      `--pl-dialogue-bg:${p.dialogueBg.get()}`,
      `--pl-dialogue-border:${p.rule.get()}`,
      `--pl-dialogue-accent-border:3px solid ${p.accentPrimary.get()}`,
      `--pl-ink-strong:${p.inkStrong.get()}`,
      `--pl-ink:${p.ink.get()}`,
      `--pl-ink-muted:${p.inkMuted.get()}`,
      `--pl-rule:${p.rule.get()}`,
      `--pl-rule-strong:${p.ruleStrong.get()}`,
      `--pl-outer-border:1.5px solid ${p.ruleStrong.get()}`,
      `--pl-inner-frame:1px solid ${p.rule.get()}`,
      `--pl-accent-primary:${p.accentPrimary.get()}`,
      `--pl-accent-alert:${p.accentAlert.get()}`,
      `--pl-accent-hazard:${p.fillHazard.get()}`,
      `--pl-badge-bg:${p.badgeBg.get()}`,
      `--pl-badge-fg:${p.badgeFg.get()}`,
      `--pl-badge-border:${p.badgeBg.get()}`,
      `--pl-track-height:${trackHeight}`,
      `--pl-track-bg:${p.plateBg.get()}`,
      `--pl-track-border:${p.ruleStrong.get()}`,
      `--pl-track-ticks:${ticks}`,
      `--pl-fill-vital:${makeFill(p.fillVital.get())}`,
      `--pl-fill-spirit:${makeFill(p.fillSpirit.get())}`,
      `--pl-fill-hazard:${makeFill(p.fillHazard.get())}`,
      `--pl-fill-neutral:${p.inkMuted.get()}`,
      `--pl-chip-bg:${p.plateBg.get()}`,
      `--pl-chip-border:${p.rule.get()}`,
      `--pl-choice-bg:${p.dialogueBg.get()}`,
      `--pl-choice-hover-bg:${p.plateBg.get()}`,
      `--pl-choice-border:${p.ruleStrong.get()}`,
      `--pl-choice-lead:3px solid ${p.accentPrimary.get()}`,
      `--pl-font-display:${f.display}`,
      `--pl-font-body:${f.body}`,
      `--pl-font-prose:${f.prose}`,
      `--pl-font-meta:${f.meta}`,
      `--pl-font-mono:${f.mono}`,
      `--pl-meta-transform:${f.metaTransform}`,
      `--pl-title-tracking:${f.titleTracking}`,
    ].join(';');
  }

  static buildCardStylesheet() {
    return `
/* === Peachland v2 Tavern-Card Core Layout, Multi-Arrangement & Overflow Containment === */
.pl-card,
.pl-card *,
.pl-card *::before,
.pl-card *::after {
  box-sizing: border-box;
}

.pl-card {
  --pl-card-gap: 14px;
  --pl-card-pad: 16px 15px 18px;
  --pl-card-shadow: 0 6px 20px rgba(24, 20, 15, 0.16);
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--pl-card-gap);
  padding: var(--pl-card-pad);
  background-color: var(--pl-surface);
  color: var(--pl-ink);
  font-family: var(--pl-font-body);
  border: var(--pl-outer-border);
  box-shadow: var(--pl-card-shadow);
  line-height: 1.48;
}

.pl-card[data-surface-pattern="vellum-grain"] {
  background-image: radial-gradient(rgba(120, 98, 70, 0.06) 1px, transparent 0);
  background-size: 14px 14px;
}

.pl-card[data-surface-pattern="xuan-laid-lines"] {
  background-image: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 6px,
    rgba(30, 32, 26, 0.025) 6px,
    rgba(30, 32, 26, 0.025) 7px
  );
}

.pl-card[data-surface-pattern="technical-grid"] {
  background-image:
    linear-gradient(rgba(60, 80, 90, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(60, 80, 90, 0.05) 1px, transparent 1px);
  background-size: 18px 18px;
}

.pl-card[data-surface-pattern="crt-scanlines"] {
  background-image: repeating-linear-gradient(
    0deg,
    rgba(255, 190, 80, 0.03),
    rgba(255, 190, 80, 0.03) 1px,
    transparent 1px,
    transparent 3px
  );
}

.pl-card::before {
  content: "";
  position: absolute;
  inset: 3px;
  border: var(--pl-inner-frame);
  pointer-events: none;
}

/* --- Zero-DOM-Swap Layout Density & Section Arrangements --- */
.pl-card[data-density="compact"] {
  --pl-card-gap: 9px;
  --pl-card-pad: 12px 12px 14px;
}

.pl-card[data-density="airy"] {
  --pl-card-gap: 19px;
  --pl-card-pad: 20px 17px 22px;
}

.pl-region {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  transition: outline-color 180ms ease;
}

/* Default chronicle-stack order */
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="chronicle"] { order: 1; }
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="actor"] { order: 2; }
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="dialogue"] { order: 3; }
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="meters"] { order: 4; }
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="inventory"] { order: 5; }
.pl-card[data-arrangement="chronicle-stack"] .pl-region[data-region="choices"] { order: 6; }

/* Dialogue-first literary order: speaker & dialogue take top stage */
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="actor"] { order: 1; }
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="dialogue"] { order: 2; }
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="choices"] { order: 3; }
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="meters"] { order: 4; }
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="inventory"] { order: 5; }
.pl-card[data-arrangement="dialogue-first"] .pl-region[data-region="chronicle"] { order: 6; }

/* Split-HUD order: telemetry/status HUD docked right under actor plate */
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="chronicle"] { order: 1; }
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="actor"] { order: 2; }
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="meters"] { order: 3; }
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="dialogue"] { order: 4; }
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="choices"] { order: 5; }
.pl-card[data-arrangement="split-hud"] .pl-region[data-region="inventory"] { order: 6; }

/* Tactical-grid order: boxed telemetry + inventory panels */
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="chronicle"] { order: 1; }
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="meters"] {
  order: 2;
  padding: 9px 10px;
  background: var(--pl-plate-bg);
  border: 1px solid var(--pl-rule-strong);
}
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="actor"] { order: 3; }
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="dialogue"] { order: 4; }
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="inventory"] {
  order: 5;
  padding: 8px 10px;
  background: var(--pl-plate-bg);
  border: 1px solid var(--pl-rule);
}
.pl-card[data-arrangement="tactical-grid"] .pl-region[data-region="choices"] { order: 6; }

.pl-region[data-just-patched="true"] {
  outline: 2px solid var(--pl-accent-alert);
  outline-offset: 3px;
}

/* --- Region 1: Chronicle Header --- */
.pl-chronicle {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--pl-rule);
}

.pl-chronicle-topline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  font-family: var(--pl-font-meta);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: var(--pl-meta-transform);
  color: var(--pl-ink-muted);
}

.pl-chapter-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  background: var(--pl-badge-bg);
  color: var(--pl-badge-fg);
  border: 1px solid var(--pl-badge-border);
  font-weight: 700;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pl-world-title {
  margin: 0;
  font-family: var(--pl-font-display);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.24;
  letter-spacing: var(--pl-title-tracking);
  color: var(--pl-ink-strong);
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pl-chronicle-subline {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-family: var(--pl-font-meta);
  font-size: 11.5px;
  color: var(--pl-ink-muted);
  overflow-wrap: anywhere;
}

.pl-chronicle-meta-item {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}

/* --- Region 2: Actor Plate --- */
.pl-actor {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  padding: 10px 11px;
  background: var(--pl-plate-bg);
  border: 1px solid var(--pl-plate-border);
}

.pl-crest-wrap {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pl-actor-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pl-actor-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 8px;
}

.pl-actor-name {
  margin: 0;
  font-family: var(--pl-font-display);
  font-size: 16.5px;
  font-weight: 700;
  color: var(--pl-ink-strong);
  overflow-wrap: anywhere;
}

.pl-actor-disposition {
  font-family: var(--pl-font-meta);
  font-size: 10.5px;
  padding: 1px 6px;
  border: 1px solid var(--pl-rule-strong);
  color: var(--pl-accent-primary);
  background: var(--pl-surface);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pl-actor-epithet {
  font-size: 12.5px;
  color: var(--pl-ink);
  overflow-wrap: anywhere;
}

.pl-actor-allegiance {
  font-family: var(--pl-font-meta);
  font-size: 11px;
  color: var(--pl-ink-muted);
  overflow-wrap: anywhere;
}

/* --- Region 3: Dialogue Stage & Utterance --- */
.pl-dialogue {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 13px 13px 14px;
  background: var(--pl-dialogue-bg);
  border: 1px solid var(--pl-dialogue-border);
  border-left: var(--pl-dialogue-accent-border);
}

.pl-dialogue-speaker-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--pl-font-meta);
  font-size: 11px;
  letter-spacing: 0.07em;
  text-transform: var(--pl-meta-transform);
  color: var(--pl-accent-primary);
  font-weight: 700;
}

.pl-dialogue-speaker {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pl-stage-direction {
  margin: 0;
  font-size: 12.5px;
  font-style: italic;
  color: var(--pl-ink-muted);
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pl-utterance {
  margin: 0;
  font-family: var(--pl-font-prose);
  font-size: 14.5px;
  line-height: 1.62;
  color: var(--pl-ink-strong);
  white-space: pre-line;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pl-inner-monologue {
  margin: 0;
  padding-top: 8px;
  border-top: 1px dashed var(--pl-rule);
  font-size: 12px;
  color: var(--pl-ink-muted);
  overflow-wrap: anywhere;
  word-break: break-word;
}

/* --- Region 4: Overflow-Proof Dynamic Status Meters (1-Col & 2-Col) --- */
.pl-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-family: var(--pl-font-meta);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: var(--pl-meta-transform);
  color: var(--pl-ink-muted);
}

.pl-meters-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 9px;
  width: 100%;
  min-width: 0;
}

.pl-card[data-meter-cols="2"] .pl-meters-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 10px;
}

.pl-meter-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

.pl-meter-topline {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.pl-meter-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--pl-ink-strong);
}

.pl-card[data-meter-cols="2"] .pl-meter-label {
  font-size: 11.5px;
}

.pl-meter-readout {
  flex-shrink: 0;
  max-width: 156px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--pl-font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--pl-ink);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pl-card[data-meter-cols="2"] .pl-meter-readout {
  font-size: 10.5px;
  max-width: 96px;
}

.pl-meter-flag {
  font-size: 9px;
  padding: 0 3px;
  border: 1px solid currentColor;
  letter-spacing: 0.04em;
  font-weight: 700;
}

.pl-meter-row[data-meter-state="overcharged"] .pl-meter-readout {
  color: var(--pl-accent-alert);
}

.pl-meter-row[data-meter-state="negative"] .pl-meter-readout {
  color: var(--pl-accent-hazard);
}

.pl-meter-track {
  position: relative;
  width: 100%;
  max-width: 100%;
  height: var(--pl-track-height);
  background: var(--pl-track-bg);
  border: 1px solid var(--pl-track-border);
  overflow: hidden;
}

.pl-meter-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  max-width: 100%;
  background: var(--pl-fill-neutral);
}

.pl-meter-row[data-tone="vital"] .pl-meter-fill {
  background: var(--pl-fill-vital);
}

.pl-meter-row[data-tone="spirit"] .pl-meter-fill {
  background: var(--pl-fill-spirit);
}

.pl-meter-row[data-tone="hazard"] .pl-meter-fill {
  background: var(--pl-fill-hazard);
}

.pl-meter-overcharge {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  max-width: 100%;
  background: repeating-linear-gradient(
    -45deg,
    var(--pl-accent-alert),
    var(--pl-accent-alert) 4px,
    rgba(255, 255, 255, 0.32) 4px,
    rgba(255, 255, 255, 0.32) 7px
  );
  border-left: 1.5px solid var(--pl-surface);
}

.pl-meter-deficit {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  max-width: 100%;
  background: repeating-linear-gradient(
    45deg,
    rgba(165, 38, 30, 0.32),
    rgba(165, 38, 30, 0.32) 3px,
    transparent 3px,
    transparent 6px
  );
  border-right: 1.5px solid var(--pl-accent-hazard);
}

.pl-meter-ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: var(--pl-track-ticks);
}

/* --- Region 5: Inventory Ledger --- */
.pl-inventory-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.pl-inventory-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  padding: 4px 8px;
  background: var(--pl-chip-bg);
  border: 1px solid var(--pl-chip-border);
  font-size: 12px;
}

.pl-inventory-name {
  font-weight: 600;
  color: var(--pl-ink-strong);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pl-inventory-detail {
  color: var(--pl-ink-muted);
  font-size: 11px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pl-inventory-qty {
  flex-shrink: 0;
  font-family: var(--pl-font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--pl-accent-primary);
}

/* --- Region 6: Interactive Choices (Stacked & Compact Grid) --- */
.pl-choices-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
  width: 100%;
  min-width: 0;
}

.pl-card[data-choice-layout="compact-grid"] .pl-choices-list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.pl-choice-btn {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  text-align: left;
  cursor: pointer;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 8px;
  padding: 9px 11px;
  background: var(--pl-choice-bg);
  color: var(--pl-ink-strong);
  border: 1px solid var(--pl-choice-border);
  border-left: var(--pl-choice-lead);
  font-family: var(--pl-font-body);
  transition: background-color 120ms ease, border-color 120ms ease;
}

.pl-card[data-choice-layout="compact-grid"] .pl-choice-btn {
  grid-template-columns: auto minmax(0, 1fr);
  padding: 7px 8px;
  gap: 6px;
}

.pl-card[data-choice-layout="compact-grid"] .pl-choice-risk {
  grid-column: 1 / -1;
  justify-self: start;
}

.pl-choice-btn:hover,
.pl-choice-btn:focus-visible {
  background: var(--pl-choice-hover-bg);
  border-color: var(--pl-accent-primary);
  outline: none;
}

.pl-choice-index {
  font-family: var(--pl-font-meta);
  font-size: 12px;
  font-weight: 700;
  color: var(--pl-accent-primary);
  flex-shrink: 0;
}

.pl-choice-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pl-choice-label {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.38;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pl-card[data-choice-layout="compact-grid"] .pl-choice-label {
  font-size: 12px;
}

.pl-choice-cue {
  font-size: 11.5px;
  color: var(--pl-ink-muted);
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pl-choice-risk {
  flex-shrink: 0;
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--pl-font-meta);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 1px 5px;
  color: var(--pl-accent-alert);
  border: 1px solid var(--pl-accent-alert);
}

.pl-divider-ornament {
  color: var(--pl-rule-strong);
  line-height: 0;
  margin: 6px 0 -2px;
}
`;
  }
}
