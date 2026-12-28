import { DEFAULT_LAYOUT_SPEC, LayoutSpec } from '../data/LayoutSpec.mjs';
import { ThemeId } from '../data/TextValue.mjs';
import { ThemeSpec } from '../data/ThemeSpec.mjs';
import { WorldCard } from '../data/WorldCard.mjs';

const ConstructToken = Symbol('HistoryTimeline.Construct');

export const HistoryMoveTag = Object.freeze({
  Moved: 'Moved',
  AtOrigin: 'AtOrigin',
  AtLatest: 'AtLatest',
  NoChange: 'NoChange',
});

function isValidThemeToken(candidate) {
  return candidate instanceof ThemeId || candidate instanceof ThemeSpec;
}

function themeCodeOf(themeToken) {
  return themeToken instanceof ThemeSpec ? themeToken.getCode() : themeToken.get();
}

function createFrame(
  stepIndex,
  card,
  themeToken,
  layoutSpec,
  touchedRegion,
  targetKey,
  summary,
) {
  return Object.freeze({
    stepIndex,
    card,
    themeId: themeToken,
    layoutSpec,
    touchedRegion,
    targetKey,
    summary,
  });
}

export class CanUndo {
  constructor(token, targetSummary) {
    if (token !== ConstructToken) {
      throw new TypeError('CanUndo can only be produced via CanUndo.getResult()');
    }
    this.targetSummary = targetSummary;
    Object.freeze(this);
  }

  static getResult(timeline) {
    if (timeline.getCursor() <= 0) {
      return null;
    }
    const previousFrame = timeline.getFrames()[timeline.getCursor() - 1];
    return new CanUndo(ConstructToken, previousFrame.summary);
  }
}

export class CanRedo {
  constructor(token, targetSummary) {
    if (token !== ConstructToken) {
      throw new TypeError('CanRedo can only be produced via CanRedo.getResult()');
    }
    this.targetSummary = targetSummary;
    Object.freeze(this);
  }

  static getResult(timeline) {
    const frames = timeline.getFrames();
    if (timeline.getCursor() >= frames.length - 1) {
      return null;
    }
    const nextFrame = frames[timeline.getCursor() + 1];
    return new CanRedo(ConstructToken, nextFrame.summary);
  }
}

export class HistoryTimeline {
  constructor(token, frames, cursor) {
    if (token !== ConstructToken) {
      throw new TypeError('HistoryTimeline can only be constructed via HistoryTimeline.begin()');
    }
    this.#frames = Object.freeze(frames);
    this.#cursor = cursor;
    Object.freeze(this);
  }

  #frames;
  #cursor;

  static begin(
    initialCard,
    initialTheme,
    summary = 'Loaded World-JSON baseline',
    initialLayout = DEFAULT_LAYOUT_SPEC,
  ) {
    if (!(initialCard instanceof WorldCard)) {
      throw new TypeError('HistoryTimeline.begin expects a WorldCard');
    }
    if (!isValidThemeToken(initialTheme)) {
      throw new TypeError('HistoryTimeline.begin expects a ThemeSpec or ThemeId');
    }
    if (!(initialLayout instanceof LayoutSpec)) {
      throw new TypeError('HistoryTimeline.begin expects a LayoutSpec');
    }
    const rootFrame = createFrame(
      0,
      initialCard,
      initialTheme,
      initialLayout,
      null,
      null,
      summary,
    );
    return new HistoryTimeline(ConstructToken, [rootFrame], 0);
  }

  getCurrentFrame() {
    return this.#frames[this.#cursor];
  }

  getOriginFrame() {
    return this.#frames[0];
  }

  getCursor() {
    return this.#cursor;
  }

  getFrames() {
    return this.#frames;
  }

  commitPatch(nextCard, touchedRegion, targetKey, summary) {
    if (!(nextCard instanceof WorldCard)) {
      throw new TypeError('HistoryTimeline.commitPatch expects a WorldCard');
    }
    const current = this.getCurrentFrame();
    const kept = this.#frames.slice(0, this.#cursor + 1);
    const nextStepIndex = this.#cursor + 1;
    const nextFrame = createFrame(
      nextStepIndex,
      nextCard,
      current.themeId,
      current.layoutSpec,
      touchedRegion,
      targetKey,
      summary,
    );
    return new HistoryTimeline(ConstructToken, [...kept, nextFrame], nextStepIndex);
  }

  commitTheme(nextTheme, optionalNextLayout = null) {
    if (!isValidThemeToken(nextTheme)) {
      throw new TypeError('HistoryTimeline.commitTheme expects a ThemeSpec or ThemeId');
    }
    const current = this.getCurrentFrame();
    const effectiveLayout = optionalNextLayout ?? current.layoutSpec;
    if (!(effectiveLayout instanceof LayoutSpec)) {
      throw new TypeError('HistoryTimeline.commitTheme optional layout must be LayoutSpec');
    }

    if (
      current.themeId.equals(nextTheme) &&
      current.layoutSpec.equals(effectiveLayout)
    ) {
      return Object.freeze({ tag: HistoryMoveTag.NoChange, timeline: this });
    }

    const kept = this.#frames.slice(0, this.#cursor + 1);
    const nextStepIndex = this.#cursor + 1;
    const label =
      nextTheme instanceof ThemeSpec
        ? `${nextTheme.title.get()} (${nextTheme.getCode()})`
        : themeCodeOf(nextTheme);
    const nextFrame = createFrame(
      nextStepIndex,
      current.card,
      nextTheme,
      effectiveLayout,
      null,
      'theme',
      `Switched theme -> ${label}`,
    );
    return Object.freeze({
      tag: HistoryMoveTag.Moved,
      timeline: new HistoryTimeline(ConstructToken, [...kept, nextFrame], nextStepIndex),
    });
  }

  commitLayout(nextLayout, summary = null) {
    if (!(nextLayout instanceof LayoutSpec)) {
      throw new TypeError('HistoryTimeline.commitLayout expects a LayoutSpec');
    }
    const current = this.getCurrentFrame();
    if (current.layoutSpec.equals(nextLayout)) {
      return Object.freeze({ tag: HistoryMoveTag.NoChange, timeline: this });
    }
    const kept = this.#frames.slice(0, this.#cursor + 1);
    const nextStepIndex = this.#cursor + 1;
    const nextFrame = createFrame(
      nextStepIndex,
      current.card,
      current.themeId,
      nextLayout,
      null,
      'layout',
      summary ?? `Layout -> ${nextLayout.describe()}`,
    );
    return Object.freeze({
      tag: HistoryMoveTag.Moved,
      timeline: new HistoryTimeline(ConstructToken, [...kept, nextFrame], nextStepIndex),
    });
  }

  undo() {
    if (!CanUndo.getResult(this)) {
      return Object.freeze({ tag: HistoryMoveTag.AtOrigin, timeline: this });
    }
    return Object.freeze({
      tag: HistoryMoveTag.Moved,
      timeline: new HistoryTimeline(ConstructToken, [...this.#frames], this.#cursor - 1),
    });
  }

  redo() {
    if (!CanRedo.getResult(this)) {
      return Object.freeze({ tag: HistoryMoveTag.AtLatest, timeline: this });
    }
    return Object.freeze({
      tag: HistoryMoveTag.Moved,
      timeline: new HistoryTimeline(ConstructToken, [...this.#frames], this.#cursor + 1),
    });
  }
}
