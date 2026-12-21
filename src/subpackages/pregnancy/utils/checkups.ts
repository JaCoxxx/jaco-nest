interface Bilingual {
  zh: string
  en: string
}

export interface CheckupItem {
  id: string
  order: number
  startWeek: number
  endWeek: number
  title: Bilingual
  detail: Bilingual
  fasting: boolean
  keyCheckup: boolean
}

export interface LocalizedCheckup {
  id: string
  order: number
  startWeek: number
  endWeek: number
  title: string
  detail: string
  fasting: boolean
  keyCheckup: boolean
}

export const CHECKUPS_KEY = 'pregnancy-checkups-v1'
export const CHECKUP_RECORDS_KEY = 'pregnancy-checkup-records-v1'

export interface CheckupRecord {
  visitDate?: string
  bloodPressure?: string
  bloodSugar?: string
  fetalHeart?: string
  note?: string
}

/**
 * 超全 17 次孕检时间表（参考图片整理，具体安排以当地医院为准）
 */
export const CHECKUP_SCHEDULE: CheckupItem[] = [
  {
    id: 'c01',
    order: 1,
    startWeek: 4,
    endWeek: 5,
    title: { zh: '抽血查 HCG', en: 'Blood HCG Test' },
    detail: { zh: '抽血查 HCG 确认是否怀孕', en: 'Confirm pregnancy with a blood HCG test' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c02',
    order: 2,
    startWeek: 5,
    endWeek: 6,
    title: { zh: 'HCG 与孕酮复查', en: 'HCG & Progesterone' },
    detail: { zh: '抽血查看 HCG 翻倍与孕酮水平', en: 'Check HCG doubling rate and progesterone levels' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c03',
    order: 3,
    startWeek: 6,
    endWeek: 8,
    title: { zh: '早孕 B 超', en: 'Early Ultrasound' },
    detail: { zh: '确认宫内妊娠、胎心与胎芽', en: 'Confirm intrauterine pregnancy, heartbeat, and fetal pole' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c04',
    order: 4,
    startWeek: 11,
    endWeek: 14,
    title: { zh: 'NT 超声检查', en: 'NT Ultrasound Scan' },
    detail: { zh: '测量颈项透明层厚度，早期筛查胎儿畸形', en: 'Nuchal translucency scan for early screening' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c05',
    order: 5,
    startWeek: 11,
    endWeek: 12,
    title: { zh: '医院建档', en: 'Hospital Registration' },
    detail: { zh: '建档并做首次系统检查，排查常见疾病', en: 'Register and complete baseline screening labs' },
    fasting: true,
    keyCheckup: true,
  },
  {
    id: 'c06',
    order: 6,
    startWeek: 16,
    endWeek: 16,
    title: { zh: '唐筛 / 无创 DNA', en: 'Down Screening / NIPT' },
    detail: { zh: '筛查唐氏综合征等染色体异常风险', en: 'Screen for Down syndrome and chromosomal risks' },
    fasting: true,
    keyCheckup: true,
  },
  {
    id: 'c07',
    order: 7,
    startWeek: 22,
    endWeek: 24,
    title: { zh: '四维大排畸', en: 'Anatomy Scan (4D)' },
    detail: { zh: '系统超声全面排查胎儿结构畸形', en: 'Detailed ultrasound checking fetal anatomy' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c08',
    order: 8,
    startWeek: 24,
    endWeek: 28,
    title: { zh: 'OGTT 糖耐量筛查', en: '75g OGTT Glucose Test' },
    detail: { zh: '排除妊娠期糖尿病，需提前禁食', en: 'Screen for gestational diabetes (fasting required)' },
    fasting: true,
    keyCheckup: true,
  },
  {
    id: 'c09',
    order: 9,
    startWeek: 28,
    endWeek: 28,
    title: { zh: '乙肝抗原检查', en: 'Hepatitis B Screening' },
    detail: { zh: '排查乙肝病毒感染情况', en: 'Check hepatitis B antigen status' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c10',
    order: 10,
    startWeek: 30,
    endWeek: 30,
    title: { zh: '小排畸超声', en: 'Follow-up Anatomy Scan' },
    detail: { zh: '进一步排查胎儿畸形并评估生长发育', en: 'Further screening and growth assessment' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c11',
    order: 11,
    startWeek: 32,
    endWeek: 32,
    title: { zh: '首次胎心监护', en: 'Fetal Monitoring (1st)' },
    detail: { zh: '开始常规胎心监护，排查胎儿宫内异常', en: 'Start fetal heart rate monitoring' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c12',
    order: 12,
    startWeek: 34,
    endWeek: 34,
    title: { zh: '胎心监护复查', en: 'Fetal Monitoring' },
    detail: { zh: '继续监测胎心变化，排查胎儿异常', en: 'Continue routine fetal heart monitoring' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c13',
    order: 13,
    startWeek: 36,
    endWeek: 36,
    title: { zh: 'GBS 筛查与胎心监护', en: 'GBS Screen & Monitoring' },
    detail: { zh: 'B 族链球菌筛查及常规胎心监护', en: 'Group B Strep swab plus fetal monitoring' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c14',
    order: 14,
    startWeek: 37,
    endWeek: 37,
    title: { zh: '确认胎位与胎心监护', en: 'Position Check & Monitoring' },
    detail: { zh: '足月确认胎位、评估分娩方式并做胎心监护', en: 'Confirm baby position, delivery plan, and monitoring' },
    fasting: false,
    keyCheckup: true,
  },
  {
    id: 'c15',
    order: 15,
    startWeek: 38,
    endWeek: 38,
    title: { zh: '胎心监护', en: 'Fetal Monitoring' },
    detail: { zh: '每周胎心监护，排查胎儿异常', en: 'Weekly fetal heart monitoring' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c16',
    order: 16,
    startWeek: 39,
    endWeek: 39,
    title: { zh: '胎心监护', en: 'Fetal Monitoring' },
    detail: { zh: '每周胎心监护，密切关注临产信号', en: 'Weekly fetal monitoring; watch for labor signs' },
    fasting: false,
    keyCheckup: false,
  },
  {
    id: 'c17',
    order: 17,
    startWeek: 40,
    endWeek: 40,
    title: { zh: '胎心监护与待产评估', en: 'Final Monitoring & Eval' },
    detail: { zh: '胎心监护，随时准备迎接宝宝出生', en: 'Final monitoring and readiness check for delivery' },
    fasting: false,
    keyCheckup: false,
  },
]

export function localizeCheckup(item: CheckupItem, locale: string): LocalizedCheckup {
  const key = locale === 'en-US' ? 'en' : 'zh'
  return {
    id: item.id,
    order: item.order,
    startWeek: item.startWeek,
    endWeek: item.endWeek,
    title: item.title[key],
    detail: item.detail[key],
    fasting: item.fasting,
    keyCheckup: item.keyCheckup,
  }
}

export function getDoneCheckupIds(): string[] {
  try {
    const raw = uni.getStorageSync(CHECKUPS_KEY)
    const list = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return Array.isArray(list) ? list.filter((i): i is string => typeof i === 'string') : []
  }
  catch {
    return []
  }
}

export function toggleCheckup(id: string): string[] {
  const current = getDoneCheckupIds()
  const next = current.includes(id) ? current.filter(i => i !== id) : [...current, id]
  try {
    uni.setStorageSync(CHECKUPS_KEY, JSON.stringify(next))
  }
  catch {}
  return next
}

export function getNextCheckup(currentWeek: number, doneIds: string[]): CheckupItem | null {
  return CHECKUP_SCHEDULE.find(item => !doneIds.includes(item.id) && item.endWeek >= currentWeek)
    ?? CHECKUP_SCHEDULE.find(item => !doneIds.includes(item.id))
    ?? null
}

export function getCheckupRecords(): Record<string, CheckupRecord> {
  try {
    const raw = uni.getStorageSync(CHECKUP_RECORDS_KEY)
    const parsed = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, CheckupRecord>
      : {}
  }
  catch {
    return {}
  }
}

export function saveCheckupRecord(id: string, record: CheckupRecord): Record<string, CheckupRecord> {
  const all = getCheckupRecords()
  const cleaned: CheckupRecord = {
    visitDate: record.visitDate?.trim() || undefined,
    bloodPressure: record.bloodPressure?.trim() || undefined,
    bloodSugar: record.bloodSugar?.trim() || undefined,
    fetalHeart: record.fetalHeart?.trim() || undefined,
    note: record.note?.trim() || undefined,
  }
  if (!cleaned.visitDate && !cleaned.bloodPressure && !cleaned.bloodSugar && !cleaned.fetalHeart && !cleaned.note)
    delete all[id]
  else
    all[id] = cleaned
  try {
    uni.setStorageSync(CHECKUP_RECORDS_KEY, JSON.stringify(all))
  }
  catch {}
  return all
}

export function clearCheckupRecord(id: string): Record<string, CheckupRecord> {
  const all = getCheckupRecords()
  delete all[id]
  try {
    uni.setStorageSync(CHECKUP_RECORDS_KEY, JSON.stringify(all))
  }
  catch {}
  return all
}
