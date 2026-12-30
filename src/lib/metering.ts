/**
 * Traffic Metering Utility (pure, strict anti-double-counting).
 * - Actual traffic × multiplier = billed traffic.
 * - Already-billed data MUST NOT be multiplied again.
 * - Missing multiplier keeps total null/partial rather than guessing 1x.
 */

export interface MeteringInput {
  amountGb: number;
  multiplier: number | null;
  alreadyBilled: boolean;
}

export interface MeteringResult {
  inputGb: number;
  alreadyBilled: boolean;
  appliedMultiplier: number | null;
  billedGb: number | null;
  formula: string;
  warning: string | null;
}

export function calculateBilledTraffic(input: MeteringInput): MeteringResult {
  if (!Number.isFinite(input.amountGb) || input.amountGb < 0) {
    throw new Error('流量数值必须为非负数');
  }
  if (input.alreadyBilled) {
    return {
      inputGb: input.amountGb,
      alreadyBilled: true,
      appliedMultiplier: null,
      billedGb: Math.round((input.amountGb + Number.EPSILON) * 1000) / 1000,
      formula: `${input.amountGb} GB（已计费数据，不再重复乘以倍率）`,
      warning: null,
    };
  }
  if (input.multiplier === null || !Number.isFinite(input.multiplier) || input.multiplier < 0) {
    return {
      inputGb: input.amountGb,
      alreadyBilled: false,
      appliedMultiplier: null,
      billedGb: null,
      formula: `${input.amountGb} GB × 未知倍率 = 待核实`,
      warning: '节点倍率未知，禁止默认按 1 倍计算总计费流量。',
    };
  }
  const billed = Math.round((input.amountGb * input.multiplier + Number.EPSILON) * 1000) / 1000;
  return {
    inputGb: input.amountGb,
    alreadyBilled: false,
    appliedMultiplier: input.multiplier,
    billedGb: billed,
    formula: `${input.amountGb} GB × ${input.multiplier} = ${billed} GB`,
    warning: null,
  };
}

/** Strict GiB -> decimal GB conversion: 1 GiB = 1.073741824 GB */
export function gibToDecimalGb(gib: number): number {
  return Math.round((gib * 1.073741824 + Number.EPSILON) * 10000) / 10000;
}
