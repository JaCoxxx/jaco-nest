'use strict'
const common = require('pregnancy-common')

const db = uniCloud.database()
const _ = db.command
const collection = db.collection('pregnancy-subscribers')

const PAGE_SIZE = 100
// 微信：43101 表示用户拒收/额度已用完
const NO_QUOTA = 43101
const CALENDAR_PAGE = 'subpackages/pregnancy/calendar'

/**
 * 定时触发（每 15 分钟检查一次）：
 * 1. 每天 09:00 后对今天恰好进入新孕期阶段的用户发送阶段提醒
 * 2. 对到达设定提示时间（含每天重复）且今日尚未发送的待办/产检发送提醒
 */
exports.main = async () => {
  if (!common.isConfigured())
    return { code: 'NOT_CONFIGURED' }

  const now = Date.now()
  const today = common.todayCN(now)
  const nowHHmm = common.nowTimeCN(now)
  const summary = { today, nowHHmm, scanned: 0, sent: 0, todoSent: 0, failed: 0 }
  let accessToken = null
  let lastId = null

  while (true) {
    const cond = lastId
      ? { quota: _.gt(0), _id: _.gt(lastId) }
      : { quota: _.gt(0) }
    const { data } = await collection
      .where(cond)
      .orderBy('_id', 'asc')
      .limit(PAGE_SIZE)
      .get()
    if (!data.length)
      break
    lastId = data[data.length - 1]._id

    for (const user of data) {
      summary.scanned++
      let quotaLeft = user.quota || 0

      // 1. 阶段首日提醒（北京时间 09:00 后发送）
      if (quotaLeft > 0 && nowHHmm >= '09:00' && user.lmp && user.lastSentDate !== today) {
        const stage = common.stageStartingToday(user.lmp, today)
        if (stage) {
          try {
            accessToken = accessToken || await common.getAccessToken()
            const res = await common.sendSubscribeMessage(accessToken, user.openid, common.buildMessageData(stage, today))
            if (res && res.errcode === 0) {
              quotaLeft = Math.max(0, quotaLeft - 1)
              await collection.doc(user._id).update({ quota: quotaLeft, lastSentDate: today })
              summary.sent++
            }
            else {
              summary.failed++
              if (res && res.errcode === NO_QUOTA) {
                quotaLeft = 0
                await collection.doc(user._id).update({ quota: 0 })
              }
              console.error('send stage failed', user._id, res)
            }
          }
          catch (e) {
            summary.failed++
            console.error('send stage error', user._id, e)
          }
        }
      }

      // 2. 日历待办 / 产检按具体时间提醒（支持每天重复）
      if (quotaLeft > 0) {
        const rawSentMap = user.lastTodoSentMap && typeof user.lastTodoSentMap === 'object' ? user.lastTodoSentMap : {}
        const dueTodos = common.todosDueNow(user.calendarTodos, today, nowHHmm, rawSentMap)
        if (dueTodos.length > 0) {
          try {
            accessToken = accessToken || await common.getAccessToken()
            const res = await common.sendSubscribeMessage(
              accessToken,
              user.openid,
              common.buildTodoMessageData(dueTodos, today),
              CALENDAR_PAGE,
            )
            if (res && res.errcode === 0) {
              quotaLeft = Math.max(0, quotaLeft - 1)
              const nextSentMap = {}
              for (const [k, v] of Object.entries(rawSentMap)) {
                if (v === today)
                  nextSentMap[k] = v
              }
              const sentIds = new Set()
              for (const item of dueTodos) {
                nextSentMap[item.id] = today
                if (!item.repeatDaily)
                  sentIds.add(item.id)
              }
              const remainingTodos = (user.calendarTodos || []).filter(item =>
                item && (item.repeatDaily || (item.date >= today && !sentIds.has(item.id))),
              )
              await collection.doc(user._id).update({
                quota: quotaLeft,
                lastTodoSentDate: today,
                lastTodoSentMap: nextSentMap,
                calendarTodos: remainingTodos,
              })
              summary.todoSent++
            }
            else {
              summary.failed++
              if (res && res.errcode === NO_QUOTA)
                await collection.doc(user._id).update({ quota: 0 })
              console.error('send todo failed', user._id, res)
            }
          }
          catch (e) {
            summary.failed++
            console.error('send todo error', user._id, e)
          }
        }
      }
    }
  }
  console.warn('pregnancy-notify', summary)
  return summary
}
