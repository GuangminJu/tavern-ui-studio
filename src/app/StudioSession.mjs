import { ThemeId, ViewportMode } from '../data/TextValue.mjs';
import { REGION_NAMES } from '../data/WorldCard.mjs';
import { CommandReader } from '../boundary/CommandReader.mjs';
import { WorldReader } from '../boundary/WorldReader.mjs';
import { CanRedo, CanUndo, HistoryMoveTag, HistoryTimeline } from '../rules/HistoryTimeline.mjs';
import { PartialPatch, PatchOutcomeTag } from '../rules/PartialPatch.mjs';

export const SessionActionTag = Object.freeze({
  FullMount: 'FullMount',
  RegionPatched: 'RegionPatched',
  ThemeChanged: 'ThemeChanged',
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

  constructor(initialCard, initialThemeId, initialViewportMode, presetId = 'custom') {
    this.#timeline = HistoryTimeline.begin(
      initialCard,
      initialThemeId,
      `Loaded preset "${presetId}"`,
    );
    this.#viewportMode = initialViewportMode;
    this.#presetId = presetId;
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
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

  static fromRawWorld(rawWorld, rawTheme = 'archival-folio', rawViewport = 'mobile-390x844', presetId = 'custom') {
    const parsedCard =
      typeof rawWorld === 'string'
        ? WorldReader.parseJson(rawWorld)
        : WorldReader.parseObject(rawWorld);
    if (!parsedCard.ok) {
      return parsedCard;
    }

    const parsedTheme = ThemeId.parse(rawTheme);
    if (!parsedTheme.ok) {
      return parsedTheme;
    }

    const parsedViewport = ViewportMode.parse(rawViewport);
    if (!parsedViewport.ok) {
      return parsedViewport;
    }

    return Object.freeze({
      ok: true,
      value: new StudioSession(
        parsedCard.value,
        parsedTheme.value,
        parsedViewport.value,
        presetId,
      ),
    });
  }

  getCard() {
    return this.#timeline.getCurrentFrame().card;
  }

  getOriginCard() {
    return this.#timeline.getOriginFrame().card;
  }

  getThemeId() {
    return this.#timeline.getCurrentFrame().themeId;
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

  getRegionAuditRows() {
    const currentCard = this.getCard();
    const originCard = this.getOriginCard();
    const currentFrame = this.#timeline.getCurrentFrame();

    return REGION_NAMES.map((regionName) => {
      const sameRefAsOrigin = currentCard.getRegion(regionName) === originCard.getRegion(regionName);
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

    let nextTheme = this.getThemeId();
    if (optionalThemeRaw !== null) {
      const themeOutcome = ThemeId.parse(optionalThemeRaw);
      if (themeOutcome.ok) {
        nextTheme = themeOutcome.value;
      }
    }

    this.#timeline = HistoryTimeline.begin(
      parsed.value,
      nextTheme,
      `Imported World-JSON (${nextPresetId})`,
    );
    this.#presetId = nextPresetId;
    this.#domPatchCounts = StudioSession.#zeroPatchCounts();
    this.#lastStatusMessage = `Imported valid World-JSON (${nextPresetId}) · 6 regions frozen`;
    return Object.freeze({
      tag: SessionActionTag.FullMount,
      message: this.#lastStatusMessage,
    });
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

  switchTheme(rawThemeId) {
    const parsed = ThemeId.parse(rawThemeId);
    if (!parsed.ok) {
      this.#lastStatusMessage = `Unknown theme: ${String(rawThemeId)}`;
      return Object.freeze({
        tag: SessionActionTag.Rejected,
        error: { code: parsed.error, detail: String(rawThemeId) },
        message: this.#lastStatusMessage,
      });
    }

    const move = this.#timeline.commitTheme(parsed.value);
    if (move.tag === HistoryMoveTag.NoChange) {
      return Object.freeze({
        tag: SessionActionTag.NoOp,
        message: `Theme is already ${parsed.value.get()}`,
      });
    }

    this.#timeline = move.timeline;
    this.#lastStatusMessage = `Switched theme to ${parsed.value.get()} · WorldCard IR untouched (===)`;
    return Object.freeze({
      tag: SessionActionTag.ThemeChanged,
      themeId: parsed.value,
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
    const beforeTheme = this.getThemeId();
    const move = this.#timeline.undo();
    if (move.tag !== HistoryMoveTag.Moved) {
      this.#lastStatusMessage = 'Already at initial baseline';
      return Object.freeze({ tag: SessionActionTag.NoOp, message: this.#lastStatusMessage });
    }

    this.#timeline = move.timeline;
    return this.#classifyTimelineTransition('Undo', beforeCard, beforeTheme);
  }

  redo() {
    const beforeCard = this.getCard();
    const beforeTheme = this.getThemeId();
    const move = this.#timeline.redo();
    if (move.tag !== HistoryMoveTag.Moved) {
      this.#lastStatusMessage = 'Already at latest step';
      return Object.freeze({ tag: SessionActionTag.NoOp, message: this.#lastStatusMessage });
    }

    this.#timeline = move.timeline;
    return this.#classifyTimelineTransition('Redo', beforeCard, beforeTheme);
  }

  #classifyTimelineTransition(directionLabel, beforeCard, beforeTheme) {
    const afterFrame = this.#timeline.getCurrentFrame();
    const afterCard = afterFrame.card;
    const afterTheme = afterFrame.themeId;

    if (!beforeTheme.equals(afterTheme)) {
      this.#lastStatusMessage = `${directionLabel} -> step #${afterFrame.stepIndex} (${afterFrame.summary})`;
      return Object.freeze({
        tag: SessionActionTag.ThemeChanged,
        themeId: afterTheme,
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
