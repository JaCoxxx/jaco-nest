export type SafetyCategory = 'food' | 'care' | 'activity' | 'medicine'
export type SafetyLevel = 'safe' | 'moderate' | 'caution' | 'avoid'

interface Bilingual {
  zh: string
  en: string
}

export interface SafetyItem {
  id: string
  category: SafetyCategory
  level: SafetyLevel
  name: Bilingual
  reason: Bilingual
  keywords?: string[]
}

export interface LocalizedSafetyItem {
  id: string
  category: SafetyCategory
  level: SafetyLevel
  name: string
  reason: string
}

export const SAFETY_CATEGORIES: SafetyCategory[] = ['food', 'care', 'activity', 'medicine']
export const SAFETY_LEVELS: SafetyLevel[] = ['safe', 'moderate', 'caution', 'avoid']

export const SAFETY_GUIDE_ITEMS: SafetyItem[] = [
  // 饮食
  {
    id: 'f1',
    category: 'food',
    level: 'safe',
    name: { zh: '熟透的鸡蛋与瘦肉', en: 'Fully cooked eggs & lean meat' },
    reason: { zh: '提供优质蛋白、铁和维生素，注意彻底加热煮熟避免沙门氏菌。', en: 'Great source of protein and iron; cook thoroughly to avoid bacteria.' },
    keywords: ['鸡蛋', '牛肉', '猪肉', '鸡肉', 'egg', 'meat'],
  },
  {
    id: 'f2',
    category: 'food',
    level: 'safe',
    name: { zh: '巴氏杀菌牛奶与酸奶', en: 'Pasteurized milk & yogurt' },
    reason: { zh: '补钙优质来源，注意避免未杀菌的生鲜奶。', en: 'Safe calcium source; avoid unpasteurized raw milk.' },
    keywords: ['奶', '补钙', 'milk', 'dairy'],
  },
  {
    id: 'f3',
    category: 'food',
    level: 'safe',
    name: { zh: '低汞深海鱼（三文鱼/鳕鱼）', en: 'Low-mercury fish (salmon, cod)' },
    reason: { zh: '富含 DHA，建议每周 1–2 次并充分煮熟。', en: 'Rich in DHA; enjoy cooked 1–2 times weekly.' },
    keywords: ['鱼', '海鲜', 'dha', 'fish'],
  },
  {
    id: 'f4',
    category: 'food',
    level: 'moderate',
    name: { zh: '咖啡 / 浓茶', en: 'Coffee / strong tea' },
    reason: { zh: '每天咖啡因建议不超过 200mg（约 1 杯普通美式）。', en: 'Limit total caffeine to under 200 mg per day.' },
    keywords: ['咖啡因', '奶茶', '茶', 'coffee', 'tea', 'caffeine'],
  },
  {
    id: 'f5',
    category: 'food',
    level: 'moderate',
    name: { zh: '西瓜 / 高糖水果', en: 'Watermelon / sweet fruits' },
    reason: { zh: '可适量食用，血糖偏高或控糖期注意控制份量。', en: 'Fine in moderation; watch portions if monitoring blood sugar.' },
    keywords: ['水果', '芒果', '榴莲', 'fruit', 'sugar'],
  },
  {
    id: 'f6',
    category: 'food',
    level: 'moderate',
    name: { zh: '动物肝脏', en: 'Animal liver' },
    reason: { zh: '补铁效果好，但维生素 A 含量高，每周少量 1–2 次即可。', en: 'Iron-rich, yet high in vitamin A; keep portions small and occasional.' },
    keywords: ['猪肝', '补铁', 'liver', 'iron'],
  },
  {
    id: 'f7',
    category: 'food',
    level: 'caution',
    name: { zh: '冷饮 / 冰淇淋', en: 'Iced drinks / ice cream' },
    reason: { zh: '少量尝鲜一般无碍，但过量易刺激肠胃引起腹泻或糖分超标。', en: 'Occasional bites are fine, but excess may upset digestion or spike sugar.' },
    keywords: ['冰', '雪糕', '冷', 'ice'],
  },
  {
    id: 'f8',
    category: 'food',
    level: 'caution',
    name: { zh: '螃蟹 / 贝类海鲜', en: 'Crab / shellfish' },
    reason: { zh: '并非绝对禁忌，但易过敏或滋生细菌，须完全蒸熟且少量食用。', en: 'Must be fully cooked and eaten in small amounts; watch for allergies.' },
    keywords: ['海鲜', '大闸蟹', '生蚝', 'crab', 'shellfish'],
  },
  {
    id: 'f9',
    category: 'food',
    level: 'avoid',
    name: { zh: '酒精与含酒精食品', en: 'Alcohol & alcoholic desserts' },
    reason: { zh: '酒精可通过胎盘影响胎儿发育，孕期应完全避免（含米酒、提拉米苏）。', en: 'Alcohol crosses the placenta; avoid completely throughout pregnancy.' },
    keywords: ['酒', '啤酒', '红酒', '米酒', 'alcohol', 'wine'],
  },
  {
    id: 'f10',
    category: 'food',
    level: 'avoid',
    name: { zh: '生鱼片 / 溏心蛋 / 生肉', en: 'Raw fish / runny eggs / raw meat' },
    reason: { zh: '存在李斯特菌、寄生虫或沙门氏菌风险，务必彻底煮熟。', en: 'Risk of Listeria, parasites, or Salmonella; cook all animal foods fully.' },
    keywords: ['刺身', '寿司', '牛排', 'sushi', 'raw'],
  },
  {
    id: 'f11',
    category: 'food',
    level: 'avoid',
    name: { zh: '高汞鱼类（鲨鱼/旗鱼/方头鱼）', en: 'High-mercury fish (shark, swordfish)' },
    reason: { zh: '汞含量过高可能影响胎儿神经系统发育，应避免食用。', en: 'Excess mercury can harm fetal nervous system development.' },
    keywords: ['汞', '金枪鱼', 'mercury'],
  },

  // 护肤美容
  {
    id: 'c1',
    category: 'care',
    level: 'safe',
    name: { zh: '基础保湿霜 / 温和洁面', en: 'Gentle cleanser & moisturizer' },
    reason: { zh: '成分简单的保湿、玻尿酸、神经酰胺类护肤品可安心使用。', en: 'Simple hydrating formulas (hyaluronic acid, ceramides) are safe.' },
    keywords: ['护肤', '面霜', '保湿', 'skincare'],
  },
  {
    id: 'c2',
    category: 'care',
    level: 'safe',
    name: { zh: '物理防晒霜', en: 'Mineral sunscreen' },
    reason: { zh: '含氧化锌或二氧化钛的物理防晒更温和，有助于减少孕期色斑。', en: 'Zinc oxide or titanium dioxide sunscreens are gentle and effective.' },
    keywords: ['防晒', 'sunscreen'],
  },
  {
    id: 'c3',
    category: 'care',
    level: 'moderate',
    name: { zh: '温和淡妆 / 口红', en: 'Light makeup / lipstick' },
    reason: { zh: '选择正规品牌、成分透明的彩妆，进食前可先擦净唇妆。', en: 'Use reputable products and wipe off lipstick before eating.' },
    keywords: ['化妆', '口红', 'makeup'],
  },
  {
    id: 'c4',
    category: 'care',
    level: 'caution',
    name: { zh: '染发 / 烫发', en: 'Hair dye / perms' },
    reason: { zh: '化学药剂气味刺激且孕早期更敏感，一般建议孕期尽量推迟或避免。', en: 'Fumes and chemicals are irritating; best postponed if possible.' },
    keywords: ['染发', '烫发', 'hair dye'],
  },
  {
    id: 'c5',
    category: 'care',
    level: 'caution',
    name: { zh: '高浓度水杨酸护肤品', en: 'High-strength salicylic acid' },
    reason: { zh: '低浓度局部点涂一般影响不大，大面积高频刷酸建议暂停。', en: 'Avoid frequent full-face peels or high-concentration acid treatments.' },
    keywords: ['刷酸', '祛痘', 'salicylic'],
  },
  {
    id: 'c6',
    category: 'care',
    level: 'avoid',
    name: { zh: '维 A 酸 / 视黄醇（A 醇）', en: 'Retinoids / Retinol' },
    reason: { zh: '口服维 A 酸有明确致畸风险，外用 A 醇/维 A 酸也建议整个孕期停用。', en: 'Oral retinoids cause birth defects; avoid topical retinol as well.' },
    keywords: ['抗老', 'a醇', 'retinol', 'retinoid'],
  },
  {
    id: 'c7',
    category: 'care',
    level: 'avoid',
    name: { zh: '美甲（劣质甲油胶）/ 强力除味剂', en: 'Harsh nail solvents / strong fumes' },
    reason: { zh: '可能含有甲苯、邻苯二甲酸酯等挥发性刺激成分，通风不良时更易不适。', en: 'Avoid strong volatile solvents and poorly ventilated salons.' },
    keywords: ['美甲', '指甲油', 'nail'],
  },

  // 生活出行
  {
    id: 'a1',
    category: 'activity',
    level: 'safe',
    name: { zh: '散步 / 孕妇瑜伽', en: 'Walking / prenatal yoga' },
    reason: { zh: '无运动禁忌时坚持轻中度运动有助于控糖、缓解腰酸和助产。', en: 'Gentle exercise helps blood sugar, mood, and back comfort.' },
    keywords: ['运动', '瑜伽', '散步', 'exercise', 'yoga'],
  },
  {
    id: 'a2',
    category: 'activity',
    level: 'safe',
    name: { zh: '淋浴洗澡', en: 'Warm showers' },
    reason: { zh: '水温控制在 38–40℃ 以内，铺好防滑垫避免摔倒。', en: 'Keep water lukewarm and use a non-slip mat.' },
    keywords: ['洗澡', 'shower'],
  },
  {
    id: 'a3',
    category: 'activity',
    level: 'moderate',
    name: { zh: '乘坐飞机 / 高铁', en: 'Flying / train travel' },
    reason: { zh: '孕中期相对稳妥；32–36 周后多数航司需医生证明，途中记得多活动双腿。', en: 'Generally fine in the 2nd trimester; check airline rules late in pregnancy.' },
    keywords: ['飞机', '出行', '旅游', 'flight', 'travel'],
  },
  {
    id: 'a4',
    category: 'activity',
    level: 'moderate',
    name: { zh: '养猫 / 养狗', en: 'Keeping cats or dogs' },
    reason: { zh: '做好定期驱虫与疫苗，尽量避免孕妇直接清理猫砂，接触后勤洗手。', en: 'Keep pets dewormed, avoid cleaning litter boxes, and wash hands.' },
    keywords: ['猫', '狗', '宠物', 'cat', 'dog', 'pet'],
  },
  {
    id: 'a5',
    category: 'activity',
    level: 'caution',
    name: { zh: '提重物 / 剧烈跑跳', en: 'Heavy lifting / high-impact sports' },
    reason: { zh: '腹部受力过大或易摔倒，容易诱发腰背拉伤或宫缩。', en: 'Increases strain, fall risk, and possible contractions.' },
    keywords: ['搬重物', '跑步', 'lifting'],
  },
  {
    id: 'a6',
    category: 'activity',
    level: 'avoid',
    name: { zh: '泡温泉 / 蒸桑拿', en: 'Hot tubs / saunas' },
    reason: { zh: '持续高温可能升高核心体温，孕早期尤其需要避免。', en: 'High heat raises core temperature and is risky, especially early on.' },
    keywords: ['温泉', '桑拿', '汗蒸', 'sauna'],
  },
  {
    id: 'a7',
    category: 'activity',
    level: 'avoid',
    name: { zh: '吸烟与二手烟', en: 'Smoking & secondhand smoke' },
    reason: { zh: '会显著增加流产、早产和胎儿低体重风险，家人也应配合戒烟。', en: 'Raises risk of preterm birth, low birth weight, and complications.' },
    keywords: ['烟', '抽烟', 'smoke'],
  },

  // 用药检查
  {
    id: 'm1',
    category: 'medicine',
    level: 'safe',
    name: { zh: '叶酸 / 常规孕期维生素', en: 'Folic acid / prenatal vitamins' },
    reason: { zh: '预防神经管缺陷和补充日常营养，按医嘱剂量服用即可。', en: 'Supports neural tube health; follow prescribed dosages.' },
    keywords: ['叶酸', '维生素', 'folic'],
  },
  {
    id: 'm2',
    category: 'medicine',
    level: 'safe',
    name: { zh: 'B 超 / 胎心监护', en: 'Ultrasound / fetal monitoring' },
    reason: { zh: '属于无辐射安全检查，常规产检次数对胎儿无伤害。', en: 'Non-radiation exams that are safe throughout pregnancy.' },
    keywords: ['b超', '超声', 'ultrasound'],
  },
  {
    id: 'm3',
    category: 'medicine',
    level: 'moderate',
    name: { zh: '口腔基础检查 / 洗牙', en: 'Dental checkup / cleaning' },
    reason: { zh: '孕中期相对适合处理牙龈问题，就诊前务必告知医生已怀孕。', en: 'Second trimester is ideal; always tell your dentist you are pregnant.' },
    keywords: ['看牙', '洗牙', '牙医', 'dental'],
  },
  {
    id: 'm4',
    category: 'medicine',
    level: 'caution',
    name: { zh: '感冒药 / 退烧药 / 止痛药', en: 'Cold / fever / pain medicines' },
    reason: { zh: '切勿自行买药服用，不同成分安全等级差异大，请先咨询医生或药师。', en: 'Do not self-medicate; ask a doctor or pharmacist before taking any drug.' },
    keywords: ['感冒', '发烧', '头痛', 'medicine', 'fever'],
  },
  {
    id: 'm5',
    category: 'medicine',
    level: 'caution',
    name: { zh: 'X 光 / CT 辐射检查', en: 'X-ray / CT scans' },
    reason: { zh: '非紧急情况一般推迟；若因急症必须检查，医生会评估剂量并做好腹部防护。', en: 'Defer non-urgent scans; consult your doctor if medically necessary.' },
    keywords: ['ct', 'x光', '辐射', '拍片', 'xray'],
  },
  {
    id: 'm6',
    category: 'medicine',
    level: 'avoid',
    name: { zh: '自行服用中成药 / 偏方', en: 'Unprescribed herbal remedies' },
    reason: { zh: '部分中药与偏方成分复杂且缺乏孕期安全性数据，切勿盲目服用。', en: 'Many herbal mixes lack pregnancy safety data; avoid without medical advice.' },
    keywords: ['中药', '偏方', '保胎', 'herbal'],
  },
]

export function filterSafetyItems(
  items: SafetyItem[],
  options: {
    query?: string
    category?: 'all' | SafetyCategory
    level?: 'all' | SafetyLevel
    locale?: string
  },
): LocalizedSafetyItem[] {
  const key = options.locale === 'en-US' ? 'en' : 'zh'
  const q = (options.query || '').trim().toLowerCase()
  return items
    .filter((item) => {
      if (options.category && options.category !== 'all' && item.category !== options.category)
        return false
      if (options.level && options.level !== 'all' && item.level !== options.level)
        return false
      if (!q)
        return true
      const haystack = [
        item.name.zh,
        item.name.en,
        item.reason.zh,
        item.reason.en,
        ...(item.keywords || []),
      ].join(' ').toLowerCase()
      return haystack.includes(q)
    })
    .map(item => ({
      id: item.id,
      category: item.category,
      level: item.level,
      name: item.name[key],
      reason: item.reason[key],
    }))
}
