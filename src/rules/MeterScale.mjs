import { MeterRange } from '../data/MeterRange.mjs';
import { OptionalLabel } from '../data/TextValue.mjs';

function clampPercent(rawPercent) {
  if (!Number.isFinite(rawPercent) || rawPercent <= 0) {
    return 0;
  }
  if (rawPercent >= 100) {
    return 100;
  }
  return Math.round(rawPercent * 100) / 100;
}

function trimTrailingZeroDecimal(formatted) {
  return formatted.endsWith('.0') ? formatted.slice(0, -2) : formatted;
}

export function formatCompactNumber(value) {
  if (!Number.isFinite(value)) {
    return '0';
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs < 10000) {
    if (Number.isInteger(value)) {
      return `${sign}${Math.trunc(abs).toLocaleString('en-US')}`;
    }
    return `${sign}${trimTrailingZeroDecimal(abs.toFixed(1))}`;
  }

  if (abs < 1_000_000) {
    return `${sign}${trimTrailingZeroDecimal((abs / 1_000).toFixed(1))}K`;
  }

  if (abs < 1_000_000_000) {
    return `${sign}${trimTrailingZeroDecimal((abs / 1_000_000).toFixed(2))}M`;
  }

  if (abs < 1_000_000_000_000) {
    return `${sign}${trimTrailingZeroDecimal((abs / 1_000_000_000).toFixed(2))}B`;
  }

  if (abs < 1_000_000_000_000_000) {
    return `${sign}${trimTrailingZeroDecimal((abs / 1_000_000_000_000).toFixed(2))}T`;
  }

  return `${sign}${abs.toExponential(1).replace('+', '')}`;
}

export class MeterScale {
  constructor() {
    throw new TypeError('MeterScale is a stateless functional-core calculation');
  }

  static measure(range, unitLabel = OptionalLabel.parse('').value) {
    if (!(range instanceof MeterRange)) {
      throw new TypeError('MeterScale.measure expects a MeterRange');
    }
    if (!(unitLabel instanceof OptionalLabel)) {
      throw new TypeError('MeterScale.measure expects an OptionalLabel unit');
    }

    const current = range.getCurrent();
    const max = range.getMax();
    const unit = unitLabel.get();
    const unitSuffix = unit.length === 0 ? '' : unit === '%' ? '%' : ` ${unit}`;

    let fillPercent = 0;
    let overchargePercent = 0;
    let deficitPercent = 0;
    let stateTag = 'normal';

    if (max <= 0) {
      if (current < 0) {
        stateTag = 'negative';
        deficitPercent = 100;
      } else if (current > 0) {
        stateTag = 'overcharged';
        fillPercent = 100;
        overchargePercent = 100;
      } else {
        stateTag = 'zero-cap';
      }
    } else if (current < 0) {
      stateTag = 'negative';
      fillPercent = 0;
      overchargePercent = 0;
      deficitPercent = clampPercent((Math.abs(current) / max) * 100);
    } else if (current > max) {
      stateTag = 'overcharged';
      fillPercent = 100;
      overchargePercent = clampPercent(((current - max) / max) * 100);
    } else {
      stateTag = 'normal';
      fillPercent = clampPercent((current / max) * 100);
    }

    const compactCurrent = formatCompactNumber(current);
    const compactMax = formatCompactNumber(max);
    const compactUnit = unit.length === 0 ? '' : unit === '%' ? '%' : ` ${unit.slice(0, 8)}`;

    const compactReadout = `${compactCurrent} / ${compactMax}${compactUnit}`;
    const exactReadout = `${current} / ${max}${unitSuffix}`;

    return Object.freeze({
      fillPercent,
      overchargePercent,
      deficitPercent,
      stateTag,
      isOvercharged: stateTag === 'overcharged',
      isNegative: stateTag === 'negative',
      isZeroCap: stateTag === 'zero-cap',
      compactReadout,
      exactReadout,
    });
  }
}
