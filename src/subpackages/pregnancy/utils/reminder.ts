import type { LocalizedStage } from './stages'
import { PREGNANCY_STAGES } from './stages'

export interface StageReminder {
  /** 当前阶段未完成待办数 */
  pending: number
  /** 距下一阶段开始的天数；无下一阶段为 null */
  daysToNextStage: number | null
  nextStageId: string | null
  /** 同一孕周内只提示一次的标识 */
  weekKey: string
}

/**
 * 生成应用内提醒：当前阶段还有几项待办没做，以及下一阶段是否在 7 天内开始。
 */
export function buildStageReminder(stage: LocalizedStage, totalDays: number, doneIds: string[]): StageReminder {
  const pending = stage.todos.filter(i => !doneIds.includes(i.id)).length
  const index = PREGNANCY_STAGES.findIndex(s => s.id === stage.id)
  const next = PREGNANCY_STAGES[index + 1]
  const daysToNextStage = next ? next.startWeek * 7 - totalDays : null
  return {
    pending,
    daysToNextStage,
    nextStageId: next?.id ?? null,
    weekKey: `${stage.id}:${Math.floor(totalDays / 7)}`,
  }
}

export function shouldShowReminder(reminder: StageReminder, dismissedKey: string): boolean {
  if (reminder.weekKey === dismissedKey)
    return false
  return reminder.pending > 0 || (reminder.daysToNextStage !== null && reminder.daysToNextStage <= 7)
}
