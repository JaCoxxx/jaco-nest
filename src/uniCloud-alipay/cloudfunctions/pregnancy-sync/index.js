'use strict'
const common = require('pregnancy-common')

const db = uniCloud.database()
const collection = db.collection('pregnancy-subscribers')

// 单用户累计次数上限，需与客户端 MAX_QUOTA 一致
const MAX_QUOTA = 20

/**
 * 客户端调用：
 * - subscribe：用户同意订阅后，登记 openid、末次月经日/日历待办并累加一次发送额度
 * - update：孕期时间或日历提醒待办变更后同步云端
 * - unsubscribe：清除云端记录
 * - status：查询剩余推送次数
 */
exports.main = async (event) => {
  const { action, code, lmp, calendarTodos } = event || {}
  if (!common.isConfigured())
    return { code: 'NOT_CONFIGURED', message: '云端 secret 或模板 ID 尚未配置' }
  if (!code)
    return { code: 'BAD_REQUEST', message: '缺少 code' }

  let openid
  try {
    openid = await common.code2session(code)
  }
  catch (e) {
    return { code: 'LOGIN_FAILED', message: String(e.message) }
  }

  const found = await collection.where({ openid }).limit(1).get()
  const doc = found.data[0]

  if (action === 'status')
    return { code: 'OK', quota: doc ? doc.quota || 0 : 0 }

  if (action === 'unsubscribe') {
    if (doc)
      await collection.doc(doc._id).remove()
    return { code: 'OK' }
  }

  const hasLmp = typeof lmp === 'string' && lmp.length > 0
  if (hasLmp && !common.isValidDate(lmp))
    return { code: 'BAD_REQUEST', message: '末次月经日期无效' }

  const hasTodos = Array.isArray(calendarTodos)
  const cleanTodos = hasTodos ? common.sanitizeCalendarTodos(calendarTodos, common.todayCN()) : undefined

  if (!hasLmp && !hasTodos)
    return { code: 'BAD_REQUEST', message: '缺少孕期日期或待办列表' }

  const now = Date.now()
  if (!doc) {
    if (action !== 'subscribe')
      return { code: 'NOT_FOUND' }
    const record = { openid, quota: 1, createdAt: now, updatedAt: now }
    if (hasLmp)
      record.lmp = lmp
    if (hasTodos)
      record.calendarTodos = cleanTodos
    await collection.add(record)
    return { code: 'OK', quota: 1 }
  }

  if (action === 'subscribe' && (doc.quota || 0) >= MAX_QUOTA)
    return { code: 'QUOTA_FULL', quota: doc.quota }

  const update = { updatedAt: now }
  if (hasLmp)
    update.lmp = lmp
  if (hasTodos)
    update.calendarTodos = cleanTodos
  const quota = (doc.quota || 0) + (action === 'subscribe' ? 1 : 0)
  update.quota = quota
  await collection.doc(doc._id).update(update)
  return { code: 'OK', quota }
}
