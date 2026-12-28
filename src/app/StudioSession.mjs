import { LayoutSpec } from '../data/LayoutSpec.mjs';
import { ViewportMode } from '../data/TextValue.mjs';
import { ThemeSpec } from '../data/ThemeSpec.mjs';
import { REGION_NAMES } from '../data/WorldCard.mjs';
import { ByokClient, ByokConfig } from '../boundary/ByokClient.mjs';
import { CommandReader } from '../boundary/CommandReader.mjs';
import { NaturalPromptReader } from '../boundary/NaturalPromptReader.mjs';
import { WorldReader } from '../boundary/WorldReader.mjs';
import { CanRedo, CanUndo, HistoryMoveTag, HistoryTimeline } from '../rules/HistoryTimeline.mjs';
import { PartialPatch, PatchOutcomeTag } from '../rules/PartialPatch.mjs';
import { ThemeSynthesizer } from '../rules/ThemeSynthesizer.mjs';
import { ThemeCatalog } from '../ui/ThemeCatalog.mjs';

export const SessionActionTag = Object.freeze({
  FullMount: 'FullMount',
  RegionPatched: 'RegionPatched',
  ThemeChanged: 'ThemeChanged',
  LayoutChanged: 'LayoutChanged',
  ViewportChanged: 'ViewportChanged',
  NoOp: 'NoOp',
  Rejected: 'Rejected',
});

export class StudioSession {
  #timeline;
  #viewportMode;
  #presetId;
  #domPatchCounts;
  #lastStatusMessage;
  #availableThemes;
  #synthesisReport;
  #conversationLog;
  #byokConfig = null;

  constructor(
    initialCard,
    initialThemeSpec,
    initialViewportMode,
    presetId = 'custom',
    availableThemes = ThemeCatalog.listHeritageSpecs(),
    synthesisReport = null,
  ) {
    this.#availableThemes = Object.freeze([...availableThemes]);
    this.#synthesisReport = synthesisReport;
    this.#timeline = HistoryTimeline.begin(
      initialCard,
      initialThemeSpec,
      `Loaded "${presetId}"`,
      initialThemeSpec.defaultLayout,
    );
    this.#viewportMode = initialViewportMode;
    this.#presetId = presetId;
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
    this.#conversationLog = [];
    this.#lastStatusMessage = `Ready · Loaded "${presetId}"`;
  }

  static #zeroPatchCounts() {
    return {
      chronicle: 0,
      actor: 0,
      dialogue: 0,
      meters: 0,
      inventory: 0,
      choices: 0,
    };
  }

  static #findThemeSpec(rawOrSpec, pool) {
    if (rawOrSpec instanceof ThemeSpec) {
      return rawOrSpec;
    }
    const key = typeof rawOrSpec === 'string' ? rawOrSpec.trim().toLowerCase() : '';
    return (
      pool.find((spec) => spec.getCode() === key) ??
      ThemeCatalog.listHeritageSpecs().find((spec) => spec.getCode() === key) ??
      null
    );
  }

  static fromRawWorld(
    rawWorld,
    rawTheme = 'archival-folio',
    rawViewport = 'mobile-390x844',
    presetId = 'custom',
  ) {
    const parsedCard =
      typeof rawWorld === 'string'
        ? WorldReader.parseJson(rawWorld)
        : WorldReader.parseObject(rawWorld);
    if (!parsedCard.ok) {
      return parsedCard;
    }

    const heritagePool = ThemeCatalog.listHeritageSpecs();
    const resolvedTheme = StudioSession.#findThemeSpec(rawTheme, heritagePool);
    if (!resolvedTheme) {
      return Object.freeze({ ok: false, error: 'UnknownTheme' });
    }

    const parsedViewport = ViewportMode.parse(rawViewport);
    if (!parsedViewport.ok) {
      return parsedViewport;
    }

    return Object.freeze({
      ok: true,
      value: new StudioSession(
        parsedCard.value,
        resolvedTheme,
        parsedViewport.value,
        presetId,
        heritagePool,
        null,
      ),
    });
  }

  getCard() {
    return this.#timeline.getCurrentFrame().card;
  }

  getOriginCard() {
    return this.#timeline.getOriginFrame().card;
  }

  getThemeSpec() {
    return this.#timeline.getCurrentFrame().themeId;
  }

  // Backward-compatible wrapper so callers expecting getThemeId().get() receive the theme code string.
  getThemeId() {
    const spec = this.getThemeSpec();
    return Object.freeze({
      get: () => spec.getCode(),
      equals: (other) => {
        const otherCode =
          typeof other?.get === 'function'
            ? other.get()
            : typeof other?.getCode === 'function'
              ? other.getCode()
              : '';
        return otherCode === spec.getCode();
      },
    });
  }

  getLayoutSpec() {
    return this.#timeline.getCurrentFrame().layoutSpec;
  }

  getAvailableThemes() {
    return this.#availableThemes;
  }

  getSynthesisReport() {
    return this.#synthesisReport;
  }

  getConversationLog() {
    return Object.freeze([...this.#conversationLog]);
  }

  getViewportMode() {
    return this.#viewportMode;
  }

  getPresetId() {
    return this.#presetId;
  }

  getTimeline() {
    return this.#timeline;
  }

  getLastStatusMessage() {
    return this.#lastStatusMessage;
  }

  getUndoJudgement() {
    return CanUndo.getResult(this.#timeline);
  }

  getRedoJudgement() {
    return CanRedo.getResult(this.#timeline);
  }

  // Memory-only BYOK management: never touches Web Storage, cookies, URL, or logs.
  armByokInMemory({ endpointUrl, apiKey, model }) {
    const parsed = ByokConfig.parse({ endpointUrl, apiKey, model });
    if (!parsed.ok) {
      this.#lastStatusMessage = `BYOK rejected at boundary: ${parsed.error.detail}`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: parsed.error,
        message: this.#lastStatusMessage,
      });
    }
    this.#byokConfig = parsed.value;
    this.#lastStatusMessage = `Armed ${parsed.value.secret.statusBadge()} for ${parsed.value.model.get()} (RAM only, zero storage)`;
    return Object.freeze({
      tag: SessionActionTag.NoOp,
      message: this.#lastStatusMessage,
    });
  }

  clearByokFromMemory() {
    this.#byokConfig = null;
    this.#lastStatusMessage = 'Purged BYOK key from memory (falling back to zero-key engine)';
    return Object.freeze({
      tag: SessionActionTag.NoOp,
      message: this.#lastStatusMessage,
    });
  }

  hasByokArmed() {
    return this.#byokConfig !== null;
  }

  getByokStatusLabel() {
    if (!this.#byokConfig) {
      return 'ZERO-KEY ENGINE ACTIVE (No API key required)';
    }
    return `${this.#byokConfig.secret.statusBadge()} · ${this.#byokConfig.model.get()}`;
  }

  getRegionAuditRows() {
    const currentCard = this.getCard();
    const originCard = this.getOriginCard();
    const currentFrame = this.#timeline.getCurrentFrame();

    return REGION_NAMES.map((regionName) => {
      const sameRefAsOrigin =
        currentCard.getRegion(regionName) === originCard.getRegion(regionName);
      const digest = currentCard.digestRegion(regionName);
      const originDigest = originCard.digestRegion(regionName);
      return Object.freeze({
        regionName,
        digest,
        originDigest,
        sameRefAsOrigin,
        digestUnchangedFromOrigin: digest === originDigest,
        justTouched: currentFrame.touchedRegion === regionName,
        domPatchCount: this.#domPatchCounts[regionName],
      });
    });
  }

  restoreHeritageThemes() {
    const heritage = ThemeCatalog.listHeritageSpecs();
    this.#availableThemes = heritage;
    this.#synthesisReport = null;
    return this.switchTheme(heritage[0]);
  }

  // Zero-Key Unseen World-JSON -> 3 Bespoke Art-Directed Themes & Layouts
  analyzeAndSynthesizeWorld(jsonText, nextPresetId = 'unseen-world') {
    const parsed = WorldReader.parseJson(jsonText);
    if (!parsed.ok) {
      const err = parsed.error;
      this.#lastStatusMessage = `Boundary rejected World-JSON: ${err.code} at ${err.field} (${err.reason})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: err,
        message: this.#lastStatusMessage,
      });
    }

    const synth = ThemeSynthesizer.synthesizeForWorld(parsed.value);
    this.#availableThemes = synth.themes;
    const primaryTheme = synth.themes[0];
    this.#synthesisReport = Object.freeze({
      source: 'zero-key',
      detectedFamily: synth.detectedFamily,
      familyLabel: synth.familyLabel,
      worldTitle: synth.worldTitle,
      themeCount: synth.themes.length,
    });
    this.#timeline = HistoryTimeline.begin(
      parsed.value,
      primaryTheme,
      `Synthesized 3 bespoke themes for "${synth.worldTitle}"`,
      primaryTheme.defaultLayout,
    );
    this.#presetId = nextPresetId;
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
    this.#conversationLog = [];
    this.#lastStatusMessage = `Synthesized 3 bespoke themes (${synth.familyLabel}) -> applied "${primaryTheme.title.get()}"`;

    return Object.freeze({
      tag: SessionActionTag.FullMount,
      synthesisReport: this.#synthesisReport,
      message: this.#lastStatusMessage,
    });
  }

  async synthesizeViaByokIfArmed(jsonText, fetchImpl = globalThis.fetch) {
    const parsed = WorldReader.parseJson(jsonText);
    if (!parsed.ok) {
      const err = parsed.error;
      this.#lastStatusMessage = `Boundary rejected World-JSON: ${err.code} at ${err.field} (${err.reason})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: err,
        message: this.#lastStatusMessage,
      });
    }

    if (!this.#byokConfig) {
      return this.analyzeAndSynthesizeWorld(jsonText, 'unseen-zero-key');
    }

    const byokOutcome = await ByokClient.synthesizeThemes({
      config: this.#byokConfig,
      card: parsed.value,
      fetchImpl,
    });
    if (!byokOutcome.ok) {
      this.#lastStatusMessage = `BYOK synthesis rejected (${byokOutcome.error.code}: ${byokOutcome.error.detail})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: byokOutcome.error,
        message: this.#lastStatusMessage,
      });
    }

    const themes = byokOutcome.value;
    this.#availableThemes = themes;
    const primaryTheme = themes[0];
    this.#synthesisReport = Object.freeze({
      source: 'byok',
      detectedFamily: 'byok-llm',
      familyLabel: `BYOK (${this.#byokConfig.model.get()}) Bespoke Synthesis`,
      worldTitle: parsed.value.chronicle.worldTitle.get(),
      themeCount: themes.length,
    });
    this.#timeline = HistoryTimeline.begin(
      parsed.value,
      primaryTheme,
      `BYOK synthesized 3 bespoke themes for "${parsed.value.chronicle.worldTitle.get()}"`,
      primaryTheme.defaultLayout,
    );
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
    this.#conversationLog = [];
    this.#lastStatusMessage = `BYOK synthesized 3 validated non-slop themes -> "${primaryTheme.title.get()}"`;
    return Object.freeze({
      tag: SessionActionTag.FullMount,
      synthesisReport: this.#synthesisReport,
      message: this.#lastStatusMessage,
    });
  }

  loadWorldJson(jsonText, nextPresetId = 'custom-json', optionalThemeRaw = null) {
    const parsed = WorldReader.parseJson(jsonText);
    if (!parsed.ok) {
      const err = parsed.error;
      this.#lastStatusMessage = `Boundary rejected World-JSON: ${err.code} at ${err.field} (${err.reason})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: err,
        message: this.#lastStatusMessage,
      });
    }

    let nextTheme = this.getThemeSpec();
    if (optionalThemeRaw !== null) {
      const candidate = StudioSession.#findThemeSpec(optionalThemeRaw, this.#availableThemes);
      if (candidate) {
        nextTheme = candidate;
      }
    }

    this.#timeline = HistoryTimeline.begin(
      parsed.value,
      nextTheme,
      `Imported World-JSON (${nextPresetId})`,
      nextTheme.defaultLayout,
    );
    this.#presetId = nextPresetId;
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
    this.#conversationLog = [];
    this.#lastStatusMessage = `Imported valid World-JSON (${nextPresetId}) · 6 regions frozen`;
    return Object.freeze({
      tag: SessionActionTag.FullMount,
      message: this.#lastStatusMessage,
    });
  }

  // Multi-turn bilingual (EN + ZH) natural-language conversation execution (zero-key synchronous)
  executeNaturalTurn(promptText) {
    const planOutcome = NaturalPromptReader.resolve(
      promptText,
      this.getCard(),
      this.getLayoutSpec(),
      this.#availableThemes,
    );
    if (!planOutcome.ok) {
      const err = planOutcome.error;
      this.#lastStatusMessage = `Turn rejected: ${err.code} (${err.detail})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: err,
        message: this.#lastStatusMessage,
      });
    }
    return this.#commitConversationPlan(promptText, planOutcome.value, 'zero-key');
  }

  // Multi-turn bilingual conversation using BYOK if armed, or zero-key otherwise
  async executeConversationTurnAsync(promptText, fetchImpl = globalThis.fetch) {
    if (!this.#byokConfig) {
      return this.executeNaturalTurn(promptText);
    }
    const trimmed = typeof promptText === 'string' ? promptText.trim() : '';
    if (trimmed.startsWith('@') || trimmed.startsWith('{')) {
      return this.executeNaturalTurn(trimmed);
    }

    const byokPlan = await ByokClient.resolveConversationTurn({
      config: this.#byokConfig,
      promptText: trimmed,
      card: this.getCard(),
      currentLayout: this.getLayoutSpec(),
      availableThemes: this.#availableThemes,
      fetchImpl,
    });
    if (!byokPlan.ok) {
      this.#lastStatusMessage = `BYOK turn rejected (${byokPlan.error.code}: ${byokPlan.error.detail})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: byokPlan.error,
        message: this.#lastStatusMessage,
      });
    }
    return this.#commitConversationPlan(trimmed, byokPlan.value, 'byok');
  }

  #commitConversationPlan(promptText, plan, engineLabel) {
    let primaryOutcome = null;
    const actionBadges = [];

    for (const step of plan.steps) {
      if (step.stepKind === 'switch-theme') {
        const res = this.switchTheme(step.nextTheme, true);
        primaryOutcome = res;
        actionBadges.push(`THEME -> ${step.nextTheme.getCode()}`);
      } else if (step.stepKind === 'update-layout') {
        const res = this.updateLayout(step.nextLayout, step.summary);
        if (!primaryOutcome || primaryOutcome.tag === SessionActionTag.NoOp) {
          primaryOutcome = res;
        }
        actionBadges.push(`LAYOUT -> ${step.nextLayout.describe()}`);
      } else if (step.stepKind === 'apply-patch') {
        const res = this.applyCommand(step.command);
        if (res.tag === SessionActionTag.Rejected) {
          return res;
        }
        primaryOutcome = res;
        actionBadges.push(`PATCH [${step.command.targetRegion}]`);
      }
    }

    const finalOutcome =
      primaryOutcome ??
      Object.freeze({ tag: SessionActionTag.NoOp, message: 'No changes required' });

    this.#conversationLog.push(
      Object.freeze({
        turnNumber: this.#conversationLog.length + 1,
        engine: engineLabel,
        userPrompt: promptText,
        badges: Object.freeze(actionBadges),
        outcomeTag: finalOutcome.tag,
        touchedRegion: finalOutcome.touchedRegion ?? null,
        reply: this.#lastStatusMessage,
      }),
    );

    return finalOutcome;
  }

  executeDirective(rawDirective) {
    const commandOutcome = CommandReader.parseDirective(rawDirective);
    if (!commandOutcome.ok) {
      const err = commandOutcome.error;
      this.#lastStatusMessage = `Command rejected at boundary: ${err.code} (${err.detail})`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: err,
        message: this.#lastStatusMessage,
      });
    }
    return this.applyCommand(commandOutcome.value);
  }

  applyCommand(command) {
    const currentCard = this.getCard();
    const outcome = PartialPatch.apply(currentCard, command);

    switch (outcome.tag) {
      case PatchOutcomeTag.Applied: {
        this.#timeline = this.#timeline.commitPatch(
          outcome.card,
          outcome.touchedRegion,
          outcome.targetKey,
          outcome.summary,
        );
        this.#domPatchCounts[outcome.touchedRegion] += 1;
        this.#lastStatusMessage = `${outcome.summary} · 5 untouched regions kept === identity`;
        return Object.freeze({
          tag: SessionActionTag.RegionPatched,
          touchedRegion: outcome.touchedRegion,
          targetKey: outcome.targetKey,
          summary: outcome.summary,
          message: this.#lastStatusMessage,
        });
      }

      case PatchOutcomeTag.NoChange: {
        this.#lastStatusMessage = `No change on ${outcome.targetKey} (already holds target value)`;
        return Object.freeze({
          tag: SessionActionTag.NoOp,
          message: this.#lastStatusMessage,
        });
      }

      case PatchOutcomeTag.SlotNotFound: {
        this.#lastStatusMessage = `Patch rejected: slot "${outcome.slotId}" not found in ${outcome.targetRegion}`;
        return Object.freeze({
          tag: SessionActionTag.Rejected,
          error: { code: 'SlotNotFound', detail: outcome.slotId },
          message: this.#lastStatusMessage,
        });
      }

      case PatchOutcomeTag.InvalidMeterRange: {
        this.#lastStatusMessage = `Patch rejected: invalid range on "${outcome.slotId}" (${outcome.detail})`;
        return Object.freeze({
          tag: SessionActionTag.Rejected,
          error: { code: 'InvalidMeterRange', detail: outcome.detail },
          message: this.#lastStatusMessage,
        });
      }

      default:
        throw new Error(`Unhandled PatchOutcomeTag: ${String(outcome.tag)}`);
    }
  }

  updateLayout(layoutOrDelta, optionalSummary = null) {
    let nextLayout;
    if (layoutOrDelta instanceof LayoutSpec) {
      nextLayout = layoutOrDelta;
    } else {
      const merged = this.getLayoutSpec().withPatch(layoutOrDelta);
      if (!merged.ok) {
        this.#lastStatusMessage = `Invalid layout change: ${merged.error}`;
        return Object.freeze({
          tag: SessionActionTag.Rejected,
          error: { code: merged.error, detail: String(merged.error) },
          message: this.#lastStatusMessage,
        });
      }
      nextLayout = merged.value;
    }

    const move = this.#timeline.commitLayout(nextLayout, optionalSummary);
    if (move.tag === HistoryMoveTag.NoChange) {
      this.#lastStatusMessage = `Layout already set to ${nextLayout.describe()}`;
      return Object.freeze({
        tag: SessionActionTag.NoOp,
        message: this.#lastStatusMessage,
      });
    }

    this.#timeline = move.timeline;
    this.#lastStatusMessage = `Layout -> ${nextLayout.describe()} · All 6 regions & DOM nodes untouched (0 swaps)`;
    return Object.freeze({
      tag: SessionActionTag.LayoutChanged,
      layoutSpec: nextLayout,
      message: this.#lastStatusMessage,
    });
  }

  switchTheme(rawOrSpec, adoptThemeDefaultLayout = false) {
    const resolved = StudioSession.#findThemeSpec(rawOrSpec, this.#availableThemes);
    if (!resolved) {
      this.#lastStatusMessage = `Unknown theme: ${String(rawOrSpec)}`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: { code: 'UnknownTheme', detail: String(rawOrSpec) },
        message: this.#lastStatusMessage,
      });
    }

    const nextLayout = adoptThemeDefaultLayout ? resolved.defaultLayout : null;
    const move = this.#timeline.commitTheme(resolved, nextLayout);
    if (move.tag === HistoryMoveTag.NoChange) {
      return Object.freeze({
        tag: SessionActionTag.NoOp,
        message: `Theme is already ${resolved.getCode()}`,
      });
    }

    this.#timeline = move.timeline;
    this.#lastStatusMessage = `Switched theme to "${resolved.title.get()}" · WorldCard IR untouched (===)`;
    return Object.freeze({
      tag: SessionActionTag.ThemeChanged,
      themeSpec: resolved,
      message: this.#lastStatusMessage,
    });
  }

  switchViewport(rawViewportMode) {
    const parsed = ViewportMode.parse(rawViewportMode);
    if (!parsed.ok) {
      this.#lastStatusMessage = `Unknown viewport mode: ${String(rawViewportMode)}`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: { code: parsed.error, detail: String(rawViewportMode) },
        message: this.#lastStatusMessage,
      });
    }
    if (this.#viewportMode.equals(parsed.value)) {
      return Object.freeze({ tag: SessionActionTag.NoOp, message: 'Viewport unchanged' });
    }
    this.#viewportMode = parsed.value;
    this.#lastStatusMessage = `Viewport -> ${parsed.value.get()}`;
    return Object.freeze({
      tag: SessionActionTag.ViewportChanged,
      viewportMode: parsed.value,
      message: this.#lastStatusMessage,
    });
  }

  undo() {
    const beforeCard = this.getCard();
    const beforeTheme = this.getThemeSpec();
    const beforeLayout = this.getLayoutSpec();
    const move = this.#timeline.undo();
    if (move.tag !== HistoryMoveTag.Moved) {
      this.#lastStatusMessage = 'Already at initial baseline';
      return Object.freeze({ tag: SessionActionTag.NoOp, message: this.#lastStatusMessage });
    }

    this.#timeline = move.timeline;
    return this.#classifyTimelineTransition('Undo', beforeCard, beforeTheme, beforeLayout);
  }

  redo() {
    const beforeCard = this.getCard();
    const beforeTheme = this.getThemeSpec();
    const beforeLayout = this.getLayoutSpec();
    const move = this.#timeline.redo();
    if (move.tag !== HistoryMoveTag.Moved) {
      this.#lastStatusMessage = 'Already at latest step';
      return Object.freeze({ tag: SessionActionTag.NoOp, message: this.#lastStatusMessage });
    }

    this.#timeline = move.timeline;
    return this.#classifyTimelineTransition('Redo', beforeCard, beforeTheme, beforeLayout);
  }

  #classifyTimelineTransition(directionLabel, beforeCard, beforeTheme, beforeLayout) {
    const afterFrame = this.#timeline.getCurrentFrame();
    const afterCard = afterFrame.card;
    const afterTheme = afterFrame.themeId;
    const afterLayout = afterFrame.layoutSpec;

    if (!beforeTheme.equals(afterTheme)) {
      this.#lastStatusMessage = `${directionLabel} -> step #${afterFrame.stepIndex} (${afterFrame.summary})`;
      return Object.freeze({
        tag: SessionActionTag.ThemeChanged,
        themeSpec: afterTheme,
        message: this.#lastStatusMessage,
      });
    }

    if (beforeCard === afterCard && !beforeLayout.equals(afterLayout)) {
      this.#lastStatusMessage = `${directionLabel} -> step #${afterFrame.stepIndex} · Restored layout (${afterLayout.describe()}, 0 DOM swaps)`;
      return Object.freeze({
        tag: SessionActionTag.LayoutChanged,
        layoutSpec: afterLayout,
        message: this.#lastStatusMessage,
      });
    }

    const changedRegions = REGION_NAMES.filter(
      (name) => beforeCard.getRegion(name) !== afterCard.getRegion(name),
    );

    if (changedRegions.length === 1) {
      const onlyRegion = changedRegions[0];
      this.#domPatchCounts[onlyRegion] += 1;
      this.#lastStatusMessage = `${directionLabel} -> step #${afterFrame.stepIndex} · Surgically restored [${onlyRegion}]`;
      return Object.freeze({
        tag: SessionActionTag.RegionPatched,
        touchedRegion: onlyRegion,
        targetKey: onlyRegion,
        summary: afterFrame.summary,
        message: this.#lastStatusMessage,
      });
    }

    this.#lastStatusMessage = `${directionLabel} -> step #${afterFrame.stepIndex}`;
    return Object.freeze({
      tag: SessionActionTag.FullMount,
      message: this.#lastStatusMessage,
    });
  }
}
