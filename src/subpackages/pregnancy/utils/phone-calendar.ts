export interface PhoneCalendarEvent {
  title: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm，默认 09:00 */
  time?: string
  description?: string
  daily?: boolean
}

export type PhoneCalendarResult = 'ok' | 'ics' | 'denied' | 'error'

function parseDateAndTime(dateStr: string, timeStr = '09:00'): { y: number, m: number, d: number, hh: number, mm: number } | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!dm)
    return null
  const tm = /^(\d{2}):(\d{2})$/.exec(timeStr)
  const hh = tm ? Math.min(23, Math.max(0, Number(tm[1]))) : 9
  const mm = tm ? Math.min(59, Math.max(0, Number(tm[2]))) : 0
  return {
    y: Number(dm[1]),
    m: Number(dm[2]),
    d: Number(dm[3]),
    hh,
    mm,
  }
}

export function buildCalendarEventTimestamps(dateStr: string, timeStr = '09:00'): { startTime: number, endTime: number } | null {
  const parsed = parseDateAndTime(dateStr, timeStr)
  if (!parsed)
    return null
  const startMs = new Date(parsed.y, parsed.m - 1, parsed.d, parsed.hh, parsed.mm, 0).getTime()
  if (Number.isNaN(startMs))
    return null
  const startTime = Math.floor(startMs / 1000)
  return { startTime, endTime: startTime + 30 * 60 }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function toIcsLocal(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}T${pad2(date.getHours())}${pad2(date.getMinutes())}00`
}

export function buildIcsContent(event: PhoneCalendarEvent): string | null {
  const parsed = parseDateAndTime(event.date, event.time || '09:00')
  if (!parsed)
    return null
  const start = new Date(parsed.y, parsed.m - 1, parsed.d, parsed.hh, parsed.mm, 0)
  const end = new Date(start.getTime() + 30 * 60 * 1000)
  const uid = `pregnancy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@jaco-nest`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//jaco-nest//Pregnancy Journal//CN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsLocal(new Date())}`,
    `DTSTART:${toIcsLocal(start)}`,
    `DTEND:${toIcsLocal(end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
  ]
  if (event.description)
    lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`)
  if (event.daily)
    lines.push('RRULE:FREQ=DAILY')
  lines.push(
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(event.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  )
  return lines.join('\r\n')
}

export function addToPhoneCalendar(event: PhoneCalendarEvent): Promise<PhoneCalendarResult> {
  const ts = buildCalendarEventTimestamps(event.date, event.time || '09:00')
  if (!ts)
    return Promise.resolve('error')

  // #ifdef MP-WEIXIN
  return new Promise((resolve) => {
    const uniApi = uni as any
    const wxApi = (globalThis as any).wx
    const addRepeat = typeof uniApi?.addPhoneRepeatCalendar === 'function'
      ? uniApi.addPhoneRepeatCalendar
      : wxApi?.addPhoneRepeatCalendar
    const addOnce = typeof uniApi?.addPhoneCalendar === 'function'
      ? uniApi.addPhoneCalendar
      : wxApi?.addPhoneCalendar
    const payload = {
      title: event.title,
      startTime: ts.startTime,
      endTime: ts.endTime,
      description: event.description || '',
      alarm: true,
      alarmOffset: 0,
      success: () => resolve('ok'),
      fail: (err: any) => {
        const msg = String(err?.errMsg || '').toLowerCase()
        resolve(msg.includes('auth') || msg.includes('deny') || msg.includes('permission') ? 'denied' : 'error')
      },
    }
    if (event.daily && typeof addRepeat === 'function') {
      addRepeat({
        ...payload,
        repeatInterval: 'day',
      })
      return
    }
    if (typeof addOnce === 'function') {
      addOnce(payload)
      return
    }
    resolve('error')
  })
  // #endif

  // #ifdef H5
  const ics = buildIcsContent(event)
  if (ics === null)
    return Promise.resolve('error')
  try {
    const blob = new Blob([ics ?? ''], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pregnancy-${event.date}.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return Promise.resolve('ics')
  }
  catch {
    return Promise.resolve('error')
  }
  // #endif

  // #ifndef H5
  return Promise.resolve('error')
  // #endif
}
