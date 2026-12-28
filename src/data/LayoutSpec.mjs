const ConstructToken = Symbol('LayoutSpec.Construct');

export const LAYOUT_ARRANGEMENTS = Object.freeze([
  'chronicle-stack',
  'dialogue-first',
  'split-hud',
  'tactical-grid',
]);

export const LAYOUT_DENSITIES = Object.freeze(['compact', 'comfortable', 'airy']);
export const METER_COLUMN_COUNTS = Object.freeze([1, 2]);
export const CHOICE_LAYOUT_MODES = Object.freeze(['stacked-ledger', 'compact-grid']);

export class LayoutSpec {
  constructor(token, fields) {
    if (token !== ConstructToken) {
      throw new TypeError('LayoutSpec can only be constructed via LayoutSpec.parse()');
    }
    this.arrangement = fields.arrangement;
    this.density = fields.density;
    this.meterColumns = fields.meterColumns;
    this.choiceLayout = fields.choiceLayout;
    Object.freeze(this);
  }

  static parse(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return Object.freeze({ ok: false, error: 'LayoutNotObject' });
    }

    const arrangement =
      raw.arrangement === undefined ? 'chronicle-stack' : String(raw.arrangement).trim();
    if (!LAYOUT_ARRANGEMENTS.includes(arrangement)) {
      return Object.freeze({ ok: false, error: 'UnknownLayoutArrangement' });
    }

    const density = raw.density === undefined ? 'comfortable' : String(raw.density).trim();
    if (!LAYOUT_DENSITIES.includes(density)) {
      return Object.freeze({ ok: false, error: 'UnknownLayoutDensity' });
    }

    const meterColumns = raw.meterColumns === undefined ? 1 : Number(raw.meterColumns);
    if (!METER_COLUMN_COUNTS.includes(meterColumns)) {
      return Object.freeze({ ok: false, error: 'InvalidMeterColumns' });
    }

    const choiceLayout =
      raw.choiceLayout === undefined ? 'stacked-ledger' : String(raw.choiceLayout).trim();
    if (!CHOICE_LAYOUT_MODES.includes(choiceLayout)) {
      return Object.freeze({ ok: false, error: 'UnknownChoiceLayout' });
    }

    return Object.freeze({
      ok: true,
      value: new LayoutSpec(ConstructToken, {
        arrangement,
        density,
        meterColumns,
        choiceLayout,
      }),
    });
  }

  withPatch(delta) {
    if (!delta || typeof delta !== 'object' || Array.isArray(delta)) {
      return Object.freeze({ ok: false, error: 'LayoutDeltaNotObject' });
    }
    return LayoutSpec.parse({
      arrangement: delta.arrangement ?? this.arrangement,
      density: delta.density ?? this.density,
      meterColumns: delta.meterColumns ?? this.meterColumns,
      choiceLayout: delta.choiceLayout ?? this.choiceLayout,
    });
  }

  equals(other) {
    return (
      other instanceof LayoutSpec &&
      other.arrangement === this.arrangement &&
      other.density === this.density &&
      other.meterColumns === this.meterColumns &&
      other.choiceLayout === this.choiceLayout
    );
  }

  describe() {
    return `${this.arrangement} · ${this.density} · ${this.meterColumns}-col meters · ${this.choiceLayout}`;
  }

  toPlainObject() {
    return {
      arrangement: this.arrangement,
      density: this.density,
      meterColumns: this.meterColumns,
      choiceLayout: this.choiceLayout,
    };
  }
}

export const DEFAULT_LAYOUT_SPEC = LayoutSpec.parse({}).value;
