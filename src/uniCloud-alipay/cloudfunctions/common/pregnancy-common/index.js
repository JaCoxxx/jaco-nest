'use strict'
const config = require('./config')

/** 各阶段起始孕周与提醒文案（与小程序端 stages.ts 保持一致） */
const STAGES = [
  { startWeek: 0, title: '确认怀孕', tip: '验孕确认，开始补充叶酸' },
  { startWeek: 6, title: '建立档案', tip: '做 B 超确认胎心' },
  { startWeek: 10, title: '首次产检与NT', tip: '建档并预约 NT 检查' },
  { startWeek: 14, title: '孕中期开始', tip: '安排唐筛或无创 DNA' },
  { startWeek: 18, title: '胎动与大排畸', tip: '预约 20-24 周大排畸' },
  { startWeek: 23, title: '糖耐量筛查', tip: '24-28 周做 OGTT' },
  { startWeek: 28, title: '孕晚期数胎动', tip: '每天固定时段数胎动' },
  { startWeek: 32, title: '待产准备', tip: '准备待产包，35 周后查 GBS' },
  { startWeek: 37, title: '足月等待', tip: '保持待产包就绪，关注宫缩' },
]

const DAY_MS = 86400000

/** 以东八区计算“今天”，云函数运行环境为 UTC */
function todayCN(now = Date.now()) {
  const d = new Date(now + 8 * 3600 * 1000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** 以东八区计算当前时分 HH:mm */
function nowTimeCN(now = Date.now()) {
  const d = new Date(now + 8 * 3600 * 1000)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

function toUtcDay(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '')
  if (!m)
    return null
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3])
  const d = new Date(t)
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : null
}

function isValidDate(str) {
  return toUtcDay(str) !== null
}

/** 返回今天若恰为某阶段第一天则给出该阶段，否则 null */
function stageStartingToday(lmp, today) {
  const a = toUtcDay(lmp)
  const b = toUtcDay(today)
  if (a === null || b === null)
    return null
  const days = Math.round((b - a) / DAY_MS)
  if (days < 0 || days % 7 !== 0)
    return null
  const week = days / 7
  return STAGES.find(s => s.startWeek === week) || null
}

function formatWechatTime(dateOrDateTime) {
  const raw = String(dateOrDateTime || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw))
    return `${raw} 09:00`
  return raw
}

function buildMessageData(stage, today) {
  const values = { stage: stage.title, date: formatWechatTime(today), tip: stage.tip }
  const data = {}
  for (const [field, source] of Object.entries(config.fieldMap))
    data[field] = { value: String(values[source] || '').slice(0, 20) }
  return data
}

function sanitizeCalendarTodos(list, today) {
  if (!Array.isArray(list))
    return []
  return list
    .filter((item) => {
      if (!item || !isValidDate(item.date) || typeof item.text !== 'string' || !item.text.trim())
        return false
      return Boolean(item.repeatDaily) || item.date >= today
    })
    .slice(0, 50)
    .map((item) => {
      const time = typeof item.remindTime === 'string' && /^\d{2}:\d{2}$/.test(item.remindTime)
        ? item.remindTime
        : '09:00'
      return {
        id: String(item.id || '').slice(0, 64),
        date: item.date,
        text: item.text.trim().slice(0, 50),
        remindTime: time,
        repeatDaily: Boolean(item.repeatDaily),
      }
    })
}

function todosDueToday(calendarTodos, today) {
  if (!Array.isArray(calendarTodos))
    return []
  return calendarTodos.filter((item) => {
    if (!item || typeof item.text !== 'string' || !item.text.trim())
      return false
    return item.repeatDaily ? item.date <= today : item.date === today
  })
}

function todosDueNow(calendarTodos, today, nowHHmm, sentMap = {}) {
  return todosDueToday(calendarTodos, today).filter((item) => {
    const remindTime = typeof item.remindTime === 'string' && /^\d{2}:\d{2}$/.test(item.remindTime)
      ? item.remindTime
      : '09:00'
    if (remindTime > nowHHmm)
      return false
    return sentMap[item.id] !== today
  })
}

function buildTodoMessageData(todos, today) {
  const firstItem = todos[0]
  const first = firstItem ? String(firstItem.text).trim() : ''
  const tip = todos.length > 1 ? `${first.slice(0, 12)}等${todos.length}项` : first
  const timePart = firstItem && /^\d{2}:\d{2}$/.test(firstItem.remindTime || '')
    ? firstItem.remindTime
    : '09:00'
  return buildMessageData({ title: '今日孕期待办', tip }, `${today} ${timePart}`)
}

function isValidConfigValue(value) {
  const str = String(value || '').trim()
  return Boolean(str) && !str.startsWith('REPLACE_')
}

function isConfigured() {
  return isValidConfigValue(config.appid)
    && isValidConfigValue(config.secret)
    && isValidConfigValue(config.templateId)
}

async function request(url, options) {
  const res = await uniCloud.httpclient.request(url, { dataType: 'json', timeout: 8000, ...options })
  return res.data
}

async function code2session(code) {
  const query = `appid=${config.appid}&secret=${config.secret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`
  const data = await request(`https://api.weixin.qq.com/sns/jscode2session?${query}`, { method: 'GET' })
  if (!data || !data.openid)
    throw new Error(`code2session failed: ${data && data.errmsg}`)
  return data.openid
}

async function getAccessToken() {
  const data = await request(`https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${config.appid}&secret=${config.secret}`, { method: 'GET' })
  if (!data || !data.access_token)
    throw new Error(`access_token failed: ${data && data.errmsg}`)
  return data.access_token
}

async function sendSubscribeMessage(accessToken, openid, data, page = config.page) {
  return request(`https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`, {
    method: 'POST',
    contentType: 'json',
    data: {
      touser: openid,
      template_id: config.templateId,
      page,
      miniprogram_state: config.miniprogramState,
      lang: 'zh_CN',
      data,
    },
  })
}

module.exports = {
  config,
  STAGES,
  todayCN,
  nowTimeCN,
  isValidDate,
  stageStartingToday,
  buildMessageData,
  sanitizeCalendarTodos,
  todosDueToday,
  todosDueNow,
  buildTodoMessageData,
  isConfigured,
  code2session,
  getAccessToken,
  sendSubscribeMessage,
}
