export type BagCategory = 'docs' | 'delivery' | 'mom' | 'baby'

interface Bilingual {
  zh: string
  en: string
}

export interface PresetBagItem {
  id: string
  category: BagCategory
  name: Bilingual
  qty: string
}

export interface CustomBagItem {
  id: string
  category: BagCategory
  name: string
  qty?: string
}

export interface BagState {
  checkedIds: string[]
  customItems: CustomBagItem[]
}

export const BAG_STORAGE_KEY = 'pregnancy-bag-v1'

export const BAG_CATEGORIES: BagCategory[] = ['docs', 'delivery', 'mom', 'baby']

export const PRESET_BAG_ITEMS: PresetBagItem[] = [
  // 证件包
  { id: 'b-d1', category: 'docs', name: { zh: '夫妻双方身份证（原件+复印件）', en: 'ID cards (originals & copies)' }, qty: '2' },
  { id: 'b-d2', category: 'docs', name: { zh: '母子健康手册与产检资料袋', en: 'Prenatal handbook & records' }, qty: '1' },
  { id: 'b-d3', category: 'docs', name: { zh: '医保卡 / 就诊卡', en: 'Insurance / hospital card' }, qty: '1' },
  { id: 'b-d4', category: 'docs', name: { zh: '银行卡与少量现金', en: 'Bank card & small cash' }, qty: '1' },
  { id: 'b-d5', category: 'docs', name: { zh: '结婚证与准生证（如需）', en: 'Marriage certificate (if needed)' }, qty: '1' },

  // 产房包
  { id: 'b-l1', category: 'delivery', name: { zh: '产褥垫（大号）', en: 'Large bed pads' }, qty: '1 包' },
  { id: 'b-l2', category: 'delivery', name: { zh: '成人纸尿裤 / 安睡裤', en: 'Maternity underwear pads' }, qty: '1 包' },
  { id: 'b-l3', category: 'delivery', name: { zh: '弯头吸管与水杯', en: 'Bendy straws & water bottle' }, qty: '1 套' },
  { id: 'b-l4', category: 'delivery', name: { zh: '能量零食（红牛/巧克力/面包）', en: 'Energy snacks & drinks' }, qty: '适量' },
  { id: 'b-l5', category: 'delivery', name: { zh: '抽纸与湿巾', en: 'Tissues & wet wipes' }, qty: '2 包' },
  { id: 'b-l6', category: 'delivery', name: { zh: '手机长充电线与充电宝', en: 'Long charger cable & power bank' }, qty: '1 套' },

  // 妈妈住院包
  { id: 'b-m1', category: 'mom', name: { zh: '前开扣哺乳月子服', en: 'Front-open nursing pajamas' }, qty: '2 套' },
  { id: 'b-m2', category: 'mom', name: { zh: '哺乳内衣与防溢乳垫', en: 'Nursing bras & breast pads' }, qty: '2 件' },
  { id: 'b-m3', category: 'mom', name: { zh: '一次性纯棉内裤', en: 'Disposable cotton underwear' }, qty: '10 条' },
  { id: 'b-m4', category: 'mom', name: { zh: '计量型/夜用卫生巾', en: 'Postpartum sanitary pads' }, qty: '2 包' },
  { id: 'b-m5', category: 'mom', name: { zh: '产妇软毛牙刷与洗漱包', en: 'Soft toothbrush & toiletries' }, qty: '1 套' },
  { id: 'b-m6', category: 'mom', name: { zh: '防滑包跟月子鞋', en: 'Non-slip closed-heel slippers' }, qty: '1 双' },
  { id: 'b-m7', category: 'mom', name: { zh: '保温杯与月子帽', en: 'Thermos & light cap' }, qty: '1 套' },

  // 宝宝住院包
  { id: 'b-b1', category: 'baby', name: { zh: 'NB 码纸尿裤', en: 'Newborn diapers (NB)' }, qty: '1 包' },
  { id: 'b-b2', category: 'baby', name: { zh: '婴儿纯棉和尚服 / 连体衣', en: 'Cotton newborn onesies' }, qty: '3 套' },
  { id: 'b-b3', category: 'baby', name: { zh: '包被与纯棉小被毯', en: 'Swaddle blankets' }, qty: '2 条' },
  { id: 'b-b4', category: 'baby', name: { zh: '纯棉口水巾 / 小方巾', en: 'Soft cotton washcloths' }, qty: '4 条' },
  { id: 'b-b5', category: 'baby', name: { zh: '婴儿手口湿巾与棉柔巾', en: 'Baby wipes & dry tissues' }, qty: '2 包' },
  { id: 'b-b6', category: 'baby', name: { zh: '护臀膏与小罐奶粉（备用）', en: 'Diaper cream & backup formula' }, qty: '1 套' },
  { id: 'b-b7', category: 'baby', name: { zh: '出院胎帽与小袜子', en: 'Baby hat & socks' }, qty: '1 套' },
]

function emptyState(): BagState {
  return { checkedIds: [], customItems: [] }
}

export function getBagState(): BagState {
  try {
    const raw = uni.getStorageSync(BAG_STORAGE_KEY)
    const parsed = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object')
      return emptyState()
    return {
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds.filter((i: any) => typeof i === 'string') : [],
      customItems: Array.isArray(parsed.customItems)
        ? parsed.customItems.filter((i: any) => i && typeof i.id === 'string' && typeof i.name === 'string' && BAG_CATEGORIES.includes(i.category))
        : [],
    }
  }
  catch {
    return emptyState()
  }
}

function saveBagState(state: BagState) {
  try {
    uni.setStorageSync(BAG_STORAGE_KEY, JSON.stringify(state))
  }
  catch {}
}

export function toggleBagItem(id: string): BagState {
  const state = getBagState()
  const checkedIds = state.checkedIds.includes(id)
    ? state.checkedIds.filter(i => i !== id)
    : [...state.checkedIds, id]
  const next = { ...state, checkedIds }
  saveBagState(next)
  return next
}

export function addCustomBagItem(category: BagCategory, name: string, qty?: string): BagState {
  const state = getBagState()
  const item: CustomBagItem = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    name: name.trim(),
    qty: qty?.trim() || undefined,
  }
  const next = { ...state, customItems: [item, ...state.customItems] }
  saveBagState(next)
  return next
}

export function removeCustomBagItem(id: string): BagState {
  const state = getBagState()
  const next = {
    checkedIds: state.checkedIds.filter(i => i !== id),
    customItems: state.customItems.filter(i => i.id !== id),
  }
  saveBagState(next)
  return next
}
