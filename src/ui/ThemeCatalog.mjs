import { assertNever, ThemeId } from '../data/TextValue.mjs';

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

const THEME_SPECS = Object.freeze({
  'archival-folio': Object.freeze({
    id: 'archival-folio',
    title: 'Alder & Crown Folio',
    subtitle: '17th-Century Cotton-Rag Vellum & Copperplate Rubrication',
    eraTag: 'ARCHIVAL ENGRAVING',
    sectionLabels: Object.freeze({
      meters: 'Vitals & Humours',
      inventory: 'Carried Relics & Scrip',
    }),
    choiceIndex(zeroBasedIndex) {
      return `${ROMAN_CHOICE_NUMERALS[zeroBasedIndex] ?? String(zeroBasedIndex + 1)}.`;
    },
    renderCrestSvg(escapedMonogram) {
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="1.2"/>
        <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-width="0.7" stroke-dasharray="2 2"/>
        <path d="M32 5 L34.5 11 L32 9.5 L29.5 11 Z M32 59 L34.5 53 L32 54.5 L29.5 53 Z M5 32 L11 29.5 L9.5 32 L11 34.5 Z M59 32 L53 29.5 L54.5 32 L53 34.5 Z" fill="currentColor"/>
        <text x="32" y="37" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">${escapedMonogram}</text>
      </svg>`;
    },
    renderDividerSvg() {
      return `<svg class="pl-rule-svg" viewBox="0 0 240 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="6" x2="104" y2="6" stroke="currentColor" stroke-width="0.8"/>
        <polygon points="120,2 126,6 120,10 114,6" fill="none" stroke="currentColor" stroke-width="1"/>
        <circle cx="120" cy="6" r="1.5" fill="currentColor"/>
        <line x1="136" y1="6" x2="240" y2="6" stroke="currentColor" stroke-width="0.8"/>
      </svg>`;
    },
  }),

  'eastern-xianxia': Object.freeze({
    id: 'eastern-xianxia',
    title: '玄素丹青 · Ink & Cinnabar',
    subtitle: 'Song-Dynasty Xuan Mulberry Scroll & Intaglio Vermilion Seal',
    eraTag: '宣纸乌丝栏',
    sectionLabels: Object.freeze({
      meters: '气机 · Meridian & Karma',
      inventory: '行囊 · Natal Artifacts',
    }),
    choiceIndex(zeroBasedIndex) {
      return CHINESE_CHOICE_NUMERALS[zeroBasedIndex] ?? `${zeroBasedIndex + 1}`;
    },
    renderCrestSvg(escapedMonogram) {
      return `<svg class="pl-crest-svg pl-cinnabar-chop" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <rect x="5" y="5" width="54" height="54" rx="2" fill="#B63226"/>
        <rect x="9" y="9" width="46" height="46" rx="1" fill="none" stroke="#F7F3E8" stroke-width="1.6"/>
        <path d="M9 17 H15 V9 M49 9 V17 H55 M9 47 H15 V55 M49 55 V47 H55" fill="none" stroke="#F7F3E8" stroke-width="1"/>
        <text x="32" y="39" text-anchor="middle" font-size="19" font-weight="700" fill="#F7F3E8">${escapedMonogram}</text>
      </svg>`;
    },
    renderDividerSvg() {
      return `<svg class="pl-rule-svg" viewBox="0 0 240 12" width="100%" height="12" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="4.5" x2="108" y2="4.5" stroke="currentColor" stroke-width="1.1"/>
        <line x1="0" y1="7.5" x2="108" y2="7.5" stroke="currentColor" stroke-width="0.5"/>
        <rect x="115" y="2.5" width="10" height="7" fill="none" stroke="#B63226" stroke-width="1.1"/>
        <line x1="132" y1="4.5" x2="240" y2="4.5" stroke="currentColor" stroke-width="1.1"/>
        <line x1="132" y1="7.5" x2="240" y2="7.5" stroke="currentColor" stroke-width="0.5"/>
      </svg>`;
    },
  }),

  'tactical-chronicle': Object.freeze({
    id: 'tactical-chronicle',
    title: 'Series-79 Field Chronicle',
    subtitle: '1979 Daylight Anodized Telemetry Chassis & Punch-Tape Log',
    eraTag: 'UNIT-79 // ANALOG TAPE',
    sectionLabels: Object.freeze({
      meters: 'CH-BUS // TELEMETRY GAUGES',
      inventory: 'MANIFEST // STOWED KIT',
    }),
    choiceIndex(zeroBasedIndex) {
      return `[${String(zeroBasedIndex + 1).padStart(2, '0')}]`;
    },
    renderCrestSvg(escapedMonogram) {
      return `<svg class="pl-crest-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" fill="#DCD7C9" stroke="#191B18" stroke-width="1.5"/>
        <line x1="3" y1="15" x2="61" y2="15" stroke="#191B18" stroke-width="1"/>
        <circle cx="10" cy="9" r="2.2" fill="#C94A1E"/>
        <text x="56" y="12" text-anchor="end" font-size="7" font-family="monospace" fill="#191B18">ID-79</text>
        <path d="M12 24 H18 M15 21 V27 M46 50 H52 M49 47 V53" stroke="#6E6A5E" stroke-width="1"/>
        <text x="32" y="44" text-anchor="middle" font-size="17" font-weight="700" font-family="monospace" fill="#191B18">${escapedMonogram}</text>
      </svg>`;
    },
    renderDividerSvg() {
      return `<svg class="pl-rule-svg" viewBox="0 0 240 10" width="100%" height="10" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="5" x2="240" y2="5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="20" y1="2" x2="20" y2="8" stroke="currentColor" stroke-width="0.9"/>
        <line x1="60" y1="3" x2="60" y2="7" stroke="currentColor" stroke-width="0.7"/>
        <line x1="120" y1="1.5" x2="120" y2="8.5" stroke="#C94A1E" stroke-width="1.3"/>
        <line x1="180" y1="3" x2="180" y2="7" stroke="currentColor" stroke-width="0.7"/>
        <line x1="220" y1="2" x2="220" y2="8" stroke="currentColor" stroke-width="0.9"/>
      </svg>`;
    },
  }),
});

export class ThemeCatalog {
  constructor() {
    throw new TypeError('ThemeCatalog is a stateless presentation registry');
  }

  static getSpec(themeId) {
    if (!(themeId instanceof ThemeId)) {
      throw new TypeError('ThemeCatalog.getSpec expects a ThemeId');
    }
    const code = themeId.get();
    switch (code) {
      case 'archival-folio':
      case 'eastern-xianxia':
      case 'tactical-chronicle':
        return THEME_SPECS[code];
      default:
        return assertNever(code, 'ThemeCatalog.getSpec');
    }
  }

  static listSpecs() {
    return ThemeId.VALUES.map((code) => THEME_SPECS[code]);
  }

  static buildCardStylesheet() {
    return `
/* === Peachland Tavern-Card Core Layout & Overflow Containment === */
.pl-card,
.pl-card *,
.pl-card *::before,
.pl-card *::after {
  box-sizing: border-box;
}

.pl-card {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 15px 18px;
  background: var(--pl-surface);
  color: var(--pl-ink);
  font-family: var(--pl-font-body);
  border: var(--pl-outer-border);
  box-shadow: var(--pl-card-shadow);
  line-height: 1.48;
}

.pl-card::before {
  content: "";
  position: absolute;
  inset: 3px;
  border: var(--pl-inner-frame);
  pointer-events: none;
}

.pl-region {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  transition: outline-color 180ms ease;
}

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
  color: var(--pl-crest-fg);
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

/* --- Region 4: Overflow-Proof Dynamic Status Meters --- */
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
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  min-width: 0;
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
  gap: 8px;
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

.pl-meter-flag {
  font-size: 9.5px;
  padding: 0 4px;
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

/* --- Region 6: Interactive Choices --- */
.pl-choices-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  min-width: 0;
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
  margin: -2px 0;
}

/* ==========================================================================
   THEME 1: archival-folio (17th-Century Cotton-Rag Vellum & Copperplate)
   ========================================================================== */
.pl-card[data-theme="archival-folio"] {
  --pl-surface: #f3ede0;
  --pl-plate-bg: #ebe2cf;
  --pl-plate-border: #b8aa90;
  --pl-dialogue-bg: #f8f4ea;
  --pl-dialogue-border: #c5b89f;
  --pl-dialogue-accent-border: 3px solid #8e2b22;
  --pl-ink-strong: #1f1712;
  --pl-ink: #33271f;
  --pl-ink-muted: #695849;
  --pl-rule: #cfc3ab;
  --pl-rule-strong: #8d7c63;
  --pl-outer-border: 1.5px solid #2c2119;
  --pl-inner-frame: 1px solid #9d8d73;
  --pl-card-shadow: 0 6px 20px rgba(34, 24, 15, 0.14);
  --pl-accent-primary: #8e2b22;
  --pl-accent-alert: #8e2b22;
  --pl-accent-hazard: #8e2b22;
  --pl-crest-fg: #7a241c;
  --pl-badge-bg: #8e2b22;
  --pl-badge-fg: #f8f4ea;
  --pl-badge-border: #681c15;
  --pl-track-height: 9px;
  --pl-track-bg: #e4dac5;
  --pl-track-border: #7f6f58;
  --pl-track-ticks: none;
  --pl-fill-vital: repeating-linear-gradient(-55deg, #2d5c51, #2d5c51 3px, #234940 3px, #234940 5px);
  --pl-fill-spirit: repeating-linear-gradient(-55deg, #8a6427, #8a6427 3px, #6f4f1c 3px, #6f4f1c 5px);
  --pl-fill-hazard: repeating-linear-gradient(-55deg, #8e2b22, #8e2b22 3px, #6e1e17 3px, #6e1e17 5px);
  --pl-fill-neutral: #58493a;
  --pl-chip-bg: #ebe2cf;
  --pl-chip-border: #b6a68b;
  --pl-choice-bg: #f7f2e7;
  --pl-choice-hover-bg: #e9dec8;
  --pl-choice-border: #b4a488;
  --pl-choice-lead: 3px solid #2c2119;
  --pl-font-display: "Palatino Linotype", "Book Antiqua", "Iowan Old Style", Georgia, serif;
  --pl-font-body: "Palatino Linotype", "Book Antiqua", Georgia, serif;
  --pl-font-prose: "Palatino Linotype", "Book Antiqua", Georgia, serif;
  --pl-font-meta: "Palatino Linotype", Georgia, serif;
  --pl-font-mono: "Courier New", Consolas, monospace;
  --pl-meta-transform: uppercase;
  --pl-title-tracking: 0.01em;
  background-image: radial-gradient(rgba(82, 61, 38, 0.045) 1px, transparent 0);
  background-size: 14px 14px;
}

/* ==========================================================================
   THEME 2: eastern-xianxia (Song-Dynasty Xuan Scroll & Cinnabar Chop Seal)
   ========================================================================== */
.pl-card[data-theme="eastern-xianxia"] {
  --pl-surface: #f7f3e8;
  --pl-plate-bg: #f0eadb;
  --pl-plate-border: #2a2c28;
  --pl-dialogue-bg: #fbf8f0;
  --pl-dialogue-border: #9f9887;
  --pl-dialogue-accent-border: 3px solid #b63226;
  --pl-ink-strong: #171917;
  --pl-ink: #2a2d29;
  --pl-ink-muted: #5d6058;
  --pl-rule: #cbc4b3;
  --pl-rule-strong: #393c36;
  --pl-outer-border: 2px solid #1b1d1a;
  --pl-inner-frame: 1px solid #1b1d1a;
  --pl-card-shadow: 0 6px 18px rgba(22, 24, 20, 0.13);
  --pl-accent-primary: #b63226;
  --pl-accent-alert: #b63226;
  --pl-accent-hazard: #9e2419;
  --pl-crest-fg: #b63226;
  --pl-badge-bg: transparent;
  --pl-badge-fg: #b63226;
  --pl-badge-border: #b63226;
  --pl-track-height: 7px;
  --pl-track-bg: #e7e0cf;
  --pl-track-border: #3a3d37;
  --pl-track-ticks: none;
  --pl-fill-vital: linear-gradient(90deg, #355c53, #4a786d);
  --pl-fill-spirit: linear-gradient(90deg, #7d5c2d, #9b743c);
  --pl-fill-hazard: linear-gradient(90deg, #96251b, #c0392b);
  --pl-fill-neutral: #2f332e;
  --pl-chip-bg: #f1ebdc;
  --pl-chip-border: #8b8473;
  --pl-choice-bg: #faf6ec;
  --pl-choice-hover-bg: #ede5d2;
  --pl-choice-border: #8e8777;
  --pl-choice-lead: 3px solid #b63226;
  --pl-font-display: "Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", Georgia, serif;
  --pl-font-body: "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif;
  --pl-font-prose: "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif;
  --pl-font-meta: "Songti SC", "Noto Serif SC", Georgia, serif;
  --pl-font-mono: "Cascadia Mono", Consolas, monospace;
  --pl-meta-transform: none;
  --pl-title-tracking: 0.04em;
  background-image: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 6px,
    rgba(30, 32, 26, 0.022) 6px,
    rgba(30, 32, 26, 0.022) 7px
  );
}

/* ==========================================================================
   THEME 3: tactical-chronicle (Series-79 Daylight Analog Telemetry Chassis)
   ========================================================================== */
.pl-card[data-theme="tactical-chronicle"] {
  --pl-surface: #e5e1d6;
  --pl-plate-bg: #dad5c7;
  --pl-plate-border: #767266;
  --pl-dialogue-bg: #f4f1e7;
  --pl-dialogue-border: #767266;
  --pl-dialogue-accent-border: 4px solid #c94a1e;
  --pl-ink-strong: #151715;
  --pl-ink: #252825;
  --pl-ink-muted: #565952;
  --pl-rule: #b6b1a2;
  --pl-rule-strong: #5c594f;
  --pl-outer-border: 2px solid #191b18;
  --pl-inner-frame: 1px solid #969183;
  --pl-card-shadow: 4px 4px 0 rgba(25, 27, 24, 0.22);
  --pl-accent-primary: #c94a1e;
  --pl-accent-alert: #c94a1e;
  --pl-accent-hazard: #b02a1c;
  --pl-crest-fg: #191b18;
  --pl-badge-bg: #191b18;
  --pl-badge-fg: #f4f1e7;
  --pl-badge-border: #191b18;
  --pl-track-height: 11px;
  --pl-track-bg: #d1ccbe;
  --pl-track-border: #191b18;
  --pl-track-ticks: repeating-linear-gradient(
    90deg,
    transparent,
    transparent calc(25% - 1px),
    rgba(25, 27, 24, 0.35) calc(25% - 1px),
    rgba(25, 27, 24, 0.35) 25%
  );
  --pl-fill-vital: #2f5e46;
  --pl-fill-spirit: #2b4f71;
  --pl-fill-hazard: #c94a1e;
  --pl-fill-neutral: #3d403b;
  --pl-chip-bg: #f0ede3;
  --pl-chip-border: #6f6b5f;
  --pl-choice-bg: #f2efe5;
  --pl-choice-hover-bg: #dfd9c9;
  --pl-choice-border: #191b18;
  --pl-choice-lead: 4px solid #191b18;
  --pl-font-display: "Bahnschrift", "DIN Alternate", "Franklin Gothic Medium", "Segoe UI", sans-serif;
  --pl-font-body: "Segoe UI", "Bahnschrift", system-ui, sans-serif;
  --pl-font-prose: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
  --pl-font-meta: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
  --pl-font-mono: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
  --pl-meta-transform: uppercase;
  --pl-title-tracking: 0.03em;
}
`;
  }
}
