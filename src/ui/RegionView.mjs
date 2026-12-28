import { DEFAULT_LAYOUT_SPEC, LayoutSpec } from '../data/LayoutSpec.mjs';
import { assertNever } from '../data/TextValue.mjs';
import { REGION_NAMES, WorldCard } from '../data/WorldCard.mjs';
import { MeterScale } from '../rules/MeterScale.mjs';
import {
  formatChoiceIndex,
  renderCrestMotifSvg,
  renderDividerMotifSvg,
  ThemeCatalog,
} from './ThemeCatalog.mjs';

export function escapeHtml(rawText) {
  return String(rawText)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderChronicleInner(chronicle, spec) {
  const chapter = escapeHtml(chronicle.chapterCode.get());
  const title = escapeHtml(chronicle.worldTitle.get());
  const location = escapeHtml(chronicle.location.get());
  const timestamp = escapeHtml(chronicle.timestamp.get());
  const weather = escapeHtml(chronicle.weatherOrMood.get());
  const era = escapeHtml(spec.eraTag.get());

  return `<header class="pl-chronicle">
    <div class="pl-chronicle-topline">
      <span class="pl-chapter-badge" title="${chapter}">${chapter}</span>
      <span>${era}</span>
    </div>
    <h2 class="pl-world-title">${title}</h2>
    <div class="pl-chronicle-subline">
      <span class="pl-chronicle-meta-item">${location}</span>
      <span class="pl-chronicle-meta-item">· ${timestamp}</span>
      <span class="pl-chronicle-meta-item">· ${weather}</span>
    </div>
  </header>`;
}

function renderActorInner(actor, spec) {
  const name = escapeHtml(actor.name.get());
  const epithet = escapeHtml(actor.epithet.get());
  const allegiance = escapeHtml(actor.allegiance.get());
  const monogram = escapeHtml(actor.monogram.get().slice(0, 3));
  const disposition = escapeHtml(actor.disposition.get());

  return `<div class="pl-actor">
    <div class="pl-crest-wrap">${renderCrestMotifSvg(spec, monogram)}</div>
    <div class="pl-actor-body">
      <div class="pl-actor-head">
        <h3 class="pl-actor-name">${name}</h3>
        <span class="pl-actor-disposition" title="${disposition}">${disposition}</span>
      </div>
      <div class="pl-actor-epithet">${epithet}</div>
      <div class="pl-actor-allegiance">${allegiance}</div>
    </div>
  </div>`;
}

function renderDialogueInner(dialogue, spec) {
  const speaker = escapeHtml(dialogue.speaker.get());
  const utterance = escapeHtml(dialogue.utterance.get());
  const stageHtml = dialogue.stageDirection.isEmpty()
    ? ''
    : `<p class="pl-stage-direction">${escapeHtml(dialogue.stageDirection.get())}</p>`;
  const monologueHtml = dialogue.innerMonologue.isEmpty()
    ? ''
    : `<p class="pl-inner-monologue">${escapeHtml(dialogue.innerMonologue.get())}</p>`;

  return `<div class="pl-dialogue">
    <div class="pl-dialogue-speaker-row">
      <span class="pl-dialogue-speaker" title="${speaker}">${speaker}</span>
      <span>DIALOGUE</span>
    </div>
    ${stageHtml}
    <blockquote class="pl-utterance">${utterance}</blockquote>
    ${monologueHtml}
  </div>
  <div class="pl-divider-ornament">${renderDividerMotifSvg(spec)}</div>`;
}

function renderMetersInner(meters, spec) {
  const sectionLabel = escapeHtml(spec.sectionLabels.meters.get());
  const rowsHtml = meters.items
    .map((slot) => {
      const slotId = escapeHtml(slot.id.get());
      const label = escapeHtml(slot.label.get());
      const tone = escapeHtml(slot.tone.get());
      const scale = MeterScale.measure(slot.range, slot.unit);
      const compactReadout = escapeHtml(scale.compactReadout);
      const exactReadout = escapeHtml(scale.exactReadout);

      let stateFlagHtml = '';
      if (scale.isOvercharged) {
        stateFlagHtml = '<span class="pl-meter-flag">OVER</span>';
      } else if (scale.isNegative) {
        stateFlagHtml = '<span class="pl-meter-flag">DEBT</span>';
      } else if (scale.isZeroCap) {
        stateFlagHtml = '<span class="pl-meter-flag">NULL</span>';
      }

      const overchargeHtml =
        scale.overchargePercent > 0
          ? `<div class="pl-meter-overcharge" style="width:${scale.overchargePercent}%"></div>`
          : '';
      const deficitHtml =
        scale.deficitPercent > 0
          ? `<div class="pl-meter-deficit" style="width:${scale.deficitPercent}%"></div>`
          : '';

      return `<div class="pl-meter-row" data-slot-id="${slotId}" data-tone="${tone}" data-meter-state="${scale.stateTag}">
        <div class="pl-meter-topline">
          <span class="pl-meter-label" title="${label}">${label}</span>
          <span class="pl-meter-readout" title="${exactReadout}">${stateFlagHtml}<span>${compactReadout}</span></span>
        </div>
        <div class="pl-meter-track" role="meter" aria-label="${label}" aria-valuenow="${slot.range.getCurrent()}" aria-valuemin="0" aria-valuemax="${slot.range.getMax()}">
          <div class="pl-meter-fill" style="width:${scale.fillPercent}%"></div>
          ${overchargeHtml}
          ${deficitHtml}
          <div class="pl-meter-ticks"></div>
        </div>
      </div>`;
    })
    .join('\n');

  return `<div class="pl-meters">
    <div class="pl-section-header">
      <span>${sectionLabel}</span>
      <span>${meters.items.length} CH</span>
    </div>
    <div class="pl-meters-grid">
      ${rowsHtml}
    </div>
  </div>`;
}

function renderInventoryInner(inventory, spec) {
  const sectionLabel = escapeHtml(spec.sectionLabels.inventory.get());
  if (inventory.items.length === 0) {
    return `<div class="pl-inventory">
      <div class="pl-section-header"><span>${sectionLabel}</span><span>0</span></div>
    </div>`;
  }

  const chipsHtml = inventory.items
    .map((slot) => {
      const slotId = escapeHtml(slot.id.get());
      const name = escapeHtml(slot.name.get());
      const detail = slot.detail.isEmpty() ? '' : escapeHtml(slot.detail.get());
      const detailHtml = detail
        ? `<span class="pl-inventory-detail" title="${detail}">· ${detail}</span>`
        : '';
      return `<div class="pl-inventory-chip" data-slot-id="${slotId}" title="${name}${detail ? ` (${detail})` : ''}">
        <span class="pl-inventory-name">${name}</span>
        ${detailHtml}
        <span class="pl-inventory-qty">×${slot.quantity.get()}</span>
      </div>`;
    })
    .join('\n');

  return `<div class="pl-inventory">
    <div class="pl-section-header">
      <span>${sectionLabel}</span>
      <span>${inventory.items.length} ITEMS</span>
    </div>
    <div class="pl-inventory-list">
      ${chipsHtml}
    </div>
  </div>`;
}

function renderChoicesInner(choices, spec) {
  const header = escapeHtml(choices.promptHeader.get());
  const buttonsHtml = choices.items
    .map((slot, index) => {
      const slotId = escapeHtml(slot.id.get());
      const indexMark = escapeHtml(formatChoiceIndex(spec.choiceNumeral, index));
      const label = escapeHtml(slot.label.get());
      const cueHtml = slot.cue.isEmpty()
        ? ''
        : `<span class="pl-choice-cue">${escapeHtml(slot.cue.get())}</span>`;
      const riskHtml = slot.riskTag.isEmpty()
        ? ''
        : `<span class="pl-choice-risk" title="${escapeHtml(slot.riskTag.get())}">${escapeHtml(slot.riskTag.get())}</span>`;

      return `<button type="button" class="pl-choice-btn" data-slot-id="${slotId}" data-choice-action="${slotId}">
        <span class="pl-choice-index">${indexMark}</span>
        <span class="pl-choice-content">
          <span class="pl-choice-label">${label}</span>
          ${cueHtml}
        </span>
        ${riskHtml}
      </button>`;
    })
    .join('\n');

  return `<div class="pl-choices">
    <div class="pl-section-header">
      <span>${header}</span>
      <span>${choices.items.length} PATHS</span>
    </div>
    <div class="pl-choices-list">
      ${buttonsHtml}
    </div>
  </div>`;
}

export class RegionView {
  constructor() {
    throw new TypeError('RegionView is a stateless per-region HTML renderer');
  }

  // Pure function of ONLY (card.getRegion(regionName), resolvedThemeSpec).
  // LayoutSpec attributes live on the outer <article class="pl-card">, so layout shifts
  // require ZERO innerHTML re-renders and mutate 0 [data-region] DOM nodes.
  static renderRegionInner(card, regionName, themeOrId) {
    if (!(card instanceof WorldCard)) {
      throw new TypeError('RegionView.renderRegionInner expects a WorldCard');
    }
    const spec = ThemeCatalog.resolveThemeSpec(themeOrId);

    switch (regionName) {
      case 'chronicle':
        return renderChronicleInner(card.chronicle, spec);
      case 'actor':
        return renderActorInner(card.actor, spec);
      case 'dialogue':
        return renderDialogueInner(card.dialogue, spec);
      case 'meters':
        return renderMetersInner(card.meters, spec);
      case 'inventory':
        return renderInventoryInner(card.inventory, spec);
      case 'choices':
        return renderChoicesInner(card.choices, spec);
      default:
        return assertNever(regionName, 'RegionView.renderRegionInner');
    }
  }

  static renderFullCard(card, themeOrId, layoutSpec = null) {
    if (!(card instanceof WorldCard)) {
      throw new TypeError('RegionView.renderFullCard expects a WorldCard');
    }
    const spec = ThemeCatalog.resolveThemeSpec(themeOrId);
    const effectiveLayout = layoutSpec ?? spec.defaultLayout ?? DEFAULT_LAYOUT_SPEC;
    if (!(effectiveLayout instanceof LayoutSpec)) {
      throw new TypeError('RegionView.renderFullCard expects a LayoutSpec');
    }

    const inlineVars = escapeHtml(ThemeCatalog.compileInlineStyleVars(spec));
    const sections = REGION_NAMES.map(
      (regionName) =>
        `<section class="pl-region" data-region="${regionName}">${RegionView.renderRegionInner(
          card,
          regionName,
          spec,
        )}</section>`,
    ).join('\n');

    return `<article class="pl-card" data-theme="${escapeHtml(
      spec.getCode(),
    )}" data-surface-pattern="${escapeHtml(
      spec.surfacePattern,
    )}" data-arrangement="${escapeHtml(
      effectiveLayout.arrangement,
    )}" data-density="${escapeHtml(
      effectiveLayout.density,
    )}" data-meter-cols="${effectiveLayout.meterColumns}" data-choice-layout="${escapeHtml(
      effectiveLayout.choiceLayout,
    )}" style="${inlineVars}">\n${sections}\n</article>`;
  }
}
