export const BODY_BASELINE_KEY = 'pregnancy-body-v1'

export interface BodyBaseline {
  heightCm?: number
  preWeightKg?: number
}

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese'
export type WeightGainStatus = 'low' | 'normal' | 'high'

export interface GainRange {
  min: number
  max: number
}

const TOTAL_GAIN_TABLE: Record<BmiCategory, { w13: GainRange, w40: GainRange }> = {
  underweight: { w13: { min: 0.5, max: 2.0 }, w40: { min: 12.5, max: 18.0 } },
  normal: { w13: { min: 0.5, max: 2.0 }, w40: { min: 11.5, max: 16.0 } },
  overweight: { w13: { min: 0.5, max: 1.5 }, w40: { min: 7.0, max: 11.5 } },
  obese: { w13: { min: 0.0, max: 1.0 }, w40: { min: 5.0, max: 9.0 } },
}

export function calcBmi(heightCm: number, weightKg: number): number | null {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg) || heightCm <= 0 || weightKg <= 0)
    return null
  const meters = heightCm / 100
  return Math.round((weightKg / (meters * meters)) * 10) / 10
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5)
    return 'underweight'
  if (bmi < 24)
    return 'normal'
  if (bmi < 28)
    return 'overweight'
  return 'obese'
}

/**
 * 按孕前 BMI 与当前孕周线性估算推荐累计增重范围（kg）。
 */
export function getRecommendedGainRange(bmi: number, week: number): GainRange {
  const category = getBmiCategory(bmi)
  const { w13, w40 } = TOTAL_GAIN_TABLE[category]
  const w = Math.max(0, Math.min(40, week))
  if (w <= 13) {
    const ratio = w / 13
    return {
      min: Math.round(w13.min * ratio * 10) / 10,
      max: Math.round(w13.max * ratio * 10) / 10,
    }
  }
  const ratio = (w - 13) / (40 - 13)
  return {
    min: Math.round((w13.min + (w40.min - w13.min) * ratio) * 10) / 10,
    max: Math.round((w13.max + (w40.max - w13.max) * ratio) * 10) / 10,
  }
}

export function evaluateWeightGain(gainKg: number, range: GainRange): WeightGainStatus {
  if (gainKg < range.min)
    return 'low'
  if (gainKg > range.max)
    return 'high'
  return 'normal'
}

export function getBodyBaseline(): BodyBaseline {
  try {
    const raw = uni.getStorageSync(BODY_BASELINE_KEY)
    const parsed = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object')
      return {}
    const out: BodyBaseline = {}
    if (typeof parsed.heightCm === 'number' && Number.isFinite(parsed.heightCm) && parsed.heightCm > 0)
      out.heightCm = parsed.heightCm
    if (typeof parsed.preWeightKg === 'number' && Number.isFinite(parsed.preWeightKg) && parsed.preWeightKg > 0)
      out.preWeightKg = parsed.preWeightKg
    return out
  }
  catch {
    return {}
  }
}

export function saveBodyBaseline(data: BodyBaseline) {
  try {
    uni.setStorageSync(BODY_BASELINE_KEY, JSON.stringify(data))
  }
  catch {}
}
