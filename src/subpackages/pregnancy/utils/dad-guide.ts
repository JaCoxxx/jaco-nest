export type DadPhase = 't1' | 't2' | 't3' | 'postpartum'

interface Bilingual {
  zh: string
  en: string
}

export interface DadDoItem {
  id: string
  phase: DadPhase
  text: Bilingual
  tip?: Bilingual
}

export interface DadDontItem {
  id: string
  title: Bilingual
  reason: Bilingual
  better: Bilingual
}

export interface LocalizedDadDo {
  id: string
  phase: DadPhase
  text: string
  tip?: string
}

export interface LocalizedDadDont {
  id: string
  title: string
  reason: string
  better: string
}

export const DAD_TODOS_KEY = 'pregnancy-dad-todos-v1'
export const DAD_PHASES: DadPhase[] = ['t1', 't2', 't3', 'postpartum']

export const DAD_DO_ITEMS: DadDoItem[] = [
  // 孕早期
  {
    id: 'dd-1',
    phase: 't1',
    text: { zh: '立刻戒烟戒酒，不在家里任何角落吸烟', en: 'Quit smoking and drinking; keep the home smoke-free' },
    tip: { zh: '二手烟与三手烟同样影响胎儿发育', en: 'Secondhand and thirdhand smoke harm fetal growth' },
  },
  {
    id: 'dd-2',
    phase: 't1',
    text: { zh: '主动承担做饭、倒垃圾、清理猫砂等家务', en: 'Take over cooking, trash, and litter box chores' },
    tip: { zh: '帮孕妈远离油烟与弓形虫风险', en: 'Helps avoid kitchen fumes and toxoplasmosis risk' },
  },
  {
    id: 'dd-3',
    phase: 't1',
    text: { zh: '陪她完成确认怀孕 B 超、建档与 NT 检查', en: 'Attend early ultrasound, registration, and NT scan' },
  },
  {
    id: 'dd-4',
    phase: 't1',
    text: { zh: '备好她吃得下的小零食与温水，包容孕吐和嗜睡', en: 'Keep gentle snacks and water handy; stay patient with nausea' },
  },
  {
    id: 'dd-5',
    phase: 't1',
    text: { zh: '提醒每天按时吃叶酸，核对家里常用药安全性', en: 'Remind her to take daily folic acid and check home meds' },
  },

  // 孕中期
  {
    id: 'dd-6',
    phase: 't2',
    text: { zh: '一起做好唐筛/无创、四维大排畸和糖耐预约', en: 'Track Down screening, anatomy scan, and glucose test bookings' },
    tip: { zh: '大排畸与糖耐耗时久，尽量全程陪诊', en: 'Anatomy and glucose visits take hours—try to accompany her' },
  },
  {
    id: 'dd-7',
    phase: 't2',
    text: { zh: '陪她散步、做温和运动，并协助控糖饮食', en: 'Walk together and support balanced, low-sugar meals' },
  },
  {
    id: 'dd-8',
    phase: 't2',
    text: { zh: '学习基础孕期知识，每天留出 10 分钟听她倾诉', en: 'Learn basic pregnancy care and listen to her feelings daily' },
  },
  {
    id: 'dd-9',
    phase: 't2',
    text: { zh: '睡前帮忙轻柔按摩小腿和腰背，缓解水肿与酸痛', en: 'Gently massage her calves and lower back before sleep' },
  },
  {
    id: 'dd-10',
    phase: 't2',
    text: { zh: '一起构思宝宝名字，开始规划大件母婴用品与预算', en: 'Brainstorm baby names and plan big-ticket gear together' },
  },

  // 孕晚期
  {
    id: 'dd-11',
    phase: 't3',
    text: { zh: '每天晚上陪她一起数胎动、记录身体变化', en: 'Help count daily kicks and note changes together' },
  },
  {
    id: 'dd-12',
    phase: 't3',
    text: { zh: '把待产包分成「证件 / 产房 / 住院」放门口顺手处', en: 'Pack and stage documents, labor, and recovery bags by the door' },
  },
  {
    id: 'dd-13',
    phase: 't3',
    text: { zh: '提前踩点去医院的路线、急诊入口与停车位', en: 'Do a dry run of the hospital route, ER entrance, and parking' },
  },
  {
    id: 'dd-14',
    phase: 't3',
    text: { zh: '手机 24 小时保持畅通，36 周后避免喝酒和远行', en: 'Stay reachable 24/7; skip alcohol and long trips from week 36' },
  },
  {
    id: 'dd-15',
    phase: 't3',
    text: { zh: '学会识别真宫缩、破水、见红等临产信号', en: 'Learn to spot true contractions, water breaking, and labor signs' },
  },

  // 待产与月子
  {
    id: 'dd-16',
    phase: 'postpartum',
    text: { zh: '产房内外及时帮她递水擦汗、安抚情绪、对接医生', en: 'Bring water, wipe sweat, calm her, and coordinate with staff' },
  },
  {
    id: 'dd-17',
    phase: 'postpartum',
    text: { zh: '主动学会换尿布、拍嗝、哄睡与冲奶粉', en: 'Learn diaper changes, burping, soothing, and bottle prep' },
  },
  {
    id: 'dd-18',
    phase: 'postpartum',
    text: { zh: '月子期间优先照顾老婆的情绪与休息，不只盯着宝宝', en: 'Prioritize your partner’s rest and mood, not just the baby' },
  },
  {
    id: 'dd-19',
    phase: 'postpartum',
    text: { zh: '提前与双方长辈沟通好育儿边界，有分歧由自己出面沟通', en: 'Set boundaries with relatives early and handle disagreements yourself' },
  },
  {
    id: 'dd-20',
    phase: 'postpartum',
    text: { zh: '记好宝宝出生证明、医保参保与疫苗本办理时间', en: 'Handle birth certificate, insurance, and vaccine card deadlines' },
  },
]

export const DAD_DONT_ITEMS: DadDontItem[] = [
  {
    id: 'dn-1',
    title: { zh: '在家抽烟或带一身烟味抱她/接触宝宝', en: 'Smoking at home or coming close smelling of smoke' },
    reason: { zh: '尼古丁和三手烟会残留衣物与家具，持续刺激母婴呼吸道。', en: 'Thirdhand smoke clings to clothes and furniture, irritating airways.' },
    better: { zh: '趁备孕/孕期彻底戒烟，至少在室外抽完洗手换衣后再回家。', en: 'Quit smoking, or change clothes and wash thoroughly after stepping outside.' },
  },
  {
    id: 'dn-2',
    title: { zh: '说「别人怀孕怎么没事，就你矫情」', en: 'Saying “Other women handle pregnancy fine”' },
    reason: { zh: '激素变化与个体体质差异极大，否定感受会让她极度孤独与委屈。', en: 'Hormones and symptoms vary widely; dismissing them hurts deeply.' },
    better: { zh: '先肯定她的辛苦：「我知道你很难受，需要我做什么告诉我」。', en: 'Validate her: “I know this is tough—tell me how I can help.”' },
  },
  {
    id: 'dn-3',
    title: { zh: '评价或调侃她的身材、体重、妊娠纹', en: 'Teasing her weight, body shape, or stretch marks' },
    reason: { zh: '孕期身体变化伴随强烈焦虑，玩笑话容易伤害她的安全感与自信。', en: 'Body changes already trigger anxiety; jokes erode confidence.' },
    better: { zh: '多夸她辛苦又好看，陪她一起做好保湿护理和健康饮食。', en: 'Compliment her effort and beauty; help with skincare and healthy meals.' },
  },
  {
    id: 'dn-4',
    title: { zh: '当「甩手掌柜」，让她独自去产检和做功课', en: 'Skipping checkups and leaving all prep to her' },
    reason: { zh: '关键检查排队久且需要现场决策，一个人扛着压力很大。', en: 'Long queues and key decisions are stressful to handle alone.' },
    better: { zh: '提前调好工作安排陪产检，主动分担待产包和证件准备。', en: 'Block time off for visits and share bag and paperwork prep.' },
  },
  {
    id: 'dn-5',
    title: { zh: '强迫进补或硬塞「偏方/补汤」', en: 'Forcing heavy meals or unproven tonics' },
    reason: { zh: '孕早期强迫进食加重孕吐，中晚期猛补油腻易导致血糖超标和巨大儿。', en: 'Forcing food worsens nausea early on and raises sugar risk later.' },
    better: { zh: '按她胃口准备清淡营养餐，补剂与食疗均遵医嘱。', en: 'Match her appetite with light nutritious meals and follow medical advice.' },
  },
  {
    id: 'dn-6',
    title: { zh: '孕期冷暴力、吵架翻旧账或沉迷游戏不帮忙', en: 'Silent treatment, picking fights, or zoning out on games' },
    reason: { zh: '孕妈长期情绪紧张不仅影响睡眠，还会提高产后抑郁风险。', en: 'Chronic stress hurts sleep and raises postpartum depression risk.' },
    better: { zh: '有事温和沟通，每天放下手机专心陪她聊一会儿。', en: 'Communicate calmly and put phones away to spend focused time together.' },
  },
  {
    id: 'dn-7',
    title: { zh: '孕晚期喝醉酒、关机失联或独自出远门', en: 'Getting drunk, unreachable, or traveling far late in pregnancy' },
    reason: { zh: '36 周后随时可能发动或破水，突发状况必须第一时间到场。', en: 'Labor or water breaking can happen suddenly after week 36.' },
    better: { zh: '36 周起滴酒不沾、手机开响铃，并准备一位应急备用联系人。', en: 'Stay sober with phone ringer on; arrange a backup contact just in case.' },
  },
  {
    id: 'dn-8',
    title: { zh: '轻视出血、剧烈腹痛、胎动骤减等预警信号', en: 'Ignoring bleeding, severe pain, or reduced kicks' },
    reason: { zh: '拖延观察「睡一觉看看」可能错过最佳就医处置时机。', en: 'Waiting it out can delay urgent care when minutes matter.' },
    better: { zh: '宁可白跑一趟医院，发现异常立刻收拾证件送急诊。', en: 'Better safe than sorry—head straight to the hospital if unsure.' },
  },
  {
    id: 'dn-9',
    title: { zh: '月子期间当「传话筒」或偏袒老人指责老婆', en: 'Siding with relatives against your partner postpartum' },
    reason: { zh: '产后激素断崖式下跌，家庭矛盾是引发产后抑郁的头号诱因。', en: 'Postpartum hormone drops make family conflict especially harmful.' },
    better: { zh: '站在老婆这边护好小家，由自己去温和协调双方长辈。', en: 'Back your partner and handle family negotiations gently yourself.' },
  },
  {
    id: 'dn-10',
    title: { zh: '觉得「生完就轻松了」，忽略她的产后恢复', en: 'Assuming recovery is instant after delivery' },
    reason: { zh: '顺产撕裂/侧切或剖宫产刀口恢复加上频繁夜醒，体力透支极严重。', en: 'Physical healing plus sleepless nights is deeply exhausting.' },
    better: { zh: '夜里主动起床搭把手，保证她每天有连续休息的时间。', en: 'Share night shifts so she gets uninterrupted recovery sleep.' },
  },
]

export function localizeDadDo(item: DadDoItem, locale: string): LocalizedDadDo {
  const key = locale === 'en-US' ? 'en' : 'zh'
  return {
    id: item.id,
    phase: item.phase,
    text: item.text[key],
    tip: item.tip?.[key],
  }
}

export function localizeDadDont(item: DadDontItem, locale: string): LocalizedDadDont {
  const key = locale === 'en-US' ? 'en' : 'zh'
  return {
    id: item.id,
    title: item.title[key],
    reason: item.reason[key],
    better: item.better[key],
  }
}

export function getDoneDadTodoIds(): string[] {
  try {
    const raw = uni.getStorageSync(DAD_TODOS_KEY)
    const list = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return Array.isArray(list) ? list.filter((i): i is string => typeof i === 'string') : []
  }
  catch {
    return []
  }
}

export function toggleDadTodo(id: string): string[] {
  const current = getDoneDadTodoIds()
  const next = current.includes(id) ? current.filter(i => i !== id) : [...current, id]
  try {
    uni.setStorageSync(DAD_TODOS_KEY, JSON.stringify(next))
  }
  catch {}
  return next
}
