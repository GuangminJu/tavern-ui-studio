import { ThemeId } from '../data/TextValue.mjs';
import { WorldCard } from '../data/WorldCard.mjs';

// Module-private token stands in for C++ private constructors in JavaScript ESM.
const ConstructToken = Symbol('HistoryTimeline.Construct');

export const HistoryMoveTag = Object.freeze({
  Moved: 'Moved',
  AtOrigin: 'AtOrigin',
  AtLatest: 'AtLatest',
  NoChange: 'NoChange',
});

function createFrame(stepIndex, card, themeId, touchedRegion, targetKey, summary) {
  return Object.freeze({
    stepIndex,
    card,
    themeId,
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

  static begin(initialCard, initialThemeId, summary = 'Loaded World-JSON baseline') {
    if (!(initialCard instanceof WorldCard)) {
      throw new TypeError('HistoryTimeline.begin expects a WorldCard');
    }
    if (!(initialThemeId instanceof ThemeId)) {
      throw new TypeError('HistoryTimeline.begin expects a ThemeId');
    }
    const rootFrame = createFrame(0, initialCard, initialThemeId, null, null, summary);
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
      touchedRegion,
      targetKey,
      summary,
    );
    return new HistoryTimeline(ConstructToken, [...kept, nextFrame], nextStepIndex);
  }

  commitTheme(nextThemeId) {
    if (!(nextThemeId instanceof ThemeId)) {
      throw new TypeError('HistoryTimeline.commitTheme expects a ThemeId');
    }
    const current = this.getCurrentFrame();
    if (current.themeId.equals(nextThemeId)) {
      return Object.freeze({ tag: HistoryMoveTag.NoChange, timeline: this });
    }
    const kept = this.#frames.slice(0, this.#cursor + 1);
    const nextStepIndex = this.#cursor + 1;
    const nextFrame = createFrame(
      nextStepIndex,
      current.card,
      nextThemeId,
      null,
      'theme',
      `Switched theme -> ${nextThemeId.get()}`,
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
