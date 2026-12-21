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
 * 定时触发（每天北京时间 09:00）：
 * 1. 对今天恰好进入新孕期阶段的用户发送阶段提醒
 * 2. 对今天有开启微信提醒的日历待办用户发送待办提醒
 */
exports.main = async () => {
  if (!common.isConfigured())
    return { code: 'NOT_CONFIGURED' }

  const today = common.todayCN()
  const summary = { today, scanned: 0, sent: 0, todoSent: 0, failed: 0 }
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

      // 1. 阶段首日提醒
      if (quotaLeft > 0 && user.lmp && user.lastSentDate !== today) {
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

      // 2. 日历待办当天提醒
      if (quotaLeft > 0 && user.lastTodoSentDate !== today) {
        const dueTodos = common.todosDueToday(user.calendarTodos, today)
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
              const remainingTodos = (user.calendarTodos || []).filter(item => item && item.date > today)
              await collection.doc(user._id).update({
                quota: quotaLeft,
                lastTodoSentDate: today,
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
