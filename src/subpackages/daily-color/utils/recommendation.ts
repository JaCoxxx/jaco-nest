export type ColorId = 'mistBlue' | 'navy' | 'skyBlue' | 'sage' | 'forest' | 'turquoise' | 'ivory' | 'beige' | 'khaki' | 'camel' | 'brown' | 'charcoal' | 'gray' | 'black' | 'white' | 'burgundy' | 'rose' | 'lavender' | 'orange'
export type ColorTone = 'low' | 'soft' | 'bright' | 'contrast'
export type OutfitStyle = 'minimal' | 'commute' | 'casual' | 'retro' | 'neutral' | 'refined'
export type Occasion = 'work' | 'meeting' | 'date' | 'sport' | 'leisure'
export type WeatherFeel = 'cold' | 'cool' | 'mild' | 'warm' | 'hot'
export type WeatherState = 'sunny' | 'cloudy' | 'rainy'
export type TraditionalInfluence = 'none' | 'light' | 'visible'

export interface PreferenceProfile {
  likedColors: ColorId[]
  excludedColors: ColorId[]
  tone: ColorTone
  styles: OutfitStyle[]
  occasions: Occasion[]
  silhouette?: 'sharp' | 'soft' | 'neutral' | 'loose'
  itemPreferences: string[]
  zodiac?: string
  birthDate?: string
  birthTime?: string
  traditionalInfluence: TraditionalInfluence
  brightnessOffset: number
  colorLikes: Partial<Record<ColorId, number>>
  missingItems: string[]
  updatedAt: string
}

export interface RecommendationContext {
  occasion: Occasion
  weatherFeel: WeatherFeel
  weatherState: WeatherState
}

export interface OutfitRecommendation {
  id: string
  label: '稳妥' | '合拍' | '换一种'
  colors: Array<{ id: ColorId, name: string, hex: string, ratio: number }>
  top: string
  bottom: string
  accessories: string
  substitute: string
  basics: string
  reason: string
  traditional?: string
  score: number
}

interface PaletteTemplate {
  id: string
  colors: [ColorId, ColorId, ColorId]
  tones: ColorTone[]
  weather: WeatherFeel[]
  occasions: Occasion[]
  elements: string[]
}

export const profileKey = 'daily-color-profile'
const historyKey = 'daily-color-history'
const feedbackKey = 'daily-color-feedback'
export const lastContextKey = 'daily-color-last-context'
export const savedOutfitsKey = 'daily-color-saved-outfits'

export interface SavedOutfitItem {
  id: string
  colors: OutfitRecommendation['colors']
  top: string
  bottom: string
  accessories: string
  savedAt: string
}

export const colorOptions: Array<{ id: ColorId, name: string, hex: string, warmth: 'cool' | 'warm' | 'neutral', brightness: number }> = [
  { id: 'mistBlue', name: '雾蓝', hex: '#8EA6B4', warmth: 'cool', brightness: 3 },
  { id: 'navy', name: '藏蓝', hex: '#26384A', warmth: 'cool', brightness: 1 },
  { id: 'skyBlue', name: '天青', hex: '#9CBBC4', warmth: 'cool', brightness: 4 },
  { id: 'sage', name: '鼠尾草绿', hex: '#9BA58C', warmth: 'cool', brightness: 3 },
  { id: 'forest', name: '松石绿', hex: '#426B63', warmth: 'cool', brightness: 2 },
  { id: 'turquoise', name: '青绿', hex: '#4D8A87', warmth: 'cool', brightness: 3 },
  { id: 'ivory', name: '米白', hex: '#E8E0CF', warmth: 'warm', brightness: 5 },
  { id: 'beige', name: '浅米', hex: '#CCBFA8', warmth: 'warm', brightness: 4 },
  { id: 'khaki', name: '卡其', hex: '#A58F6F', warmth: 'warm', brightness: 3 },
  { id: 'camel', name: '驼色', hex: '#9A7353', warmth: 'warm', brightness: 2 },
  { id: 'brown', name: '深棕', hex: '#594438', warmth: 'warm', brightness: 1 },
  { id: 'charcoal', name: '深灰', hex: '#44484C', warmth: 'neutral', brightness: 1 },
  { id: 'gray', name: '浅灰', hex: '#B5B5B0', warmth: 'neutral', brightness: 4 },
  { id: 'black', name: '黑色', hex: '#202124', warmth: 'neutral', brightness: 0 },
  { id: 'white', name: '白色', hex: '#F3F0E8', warmth: 'neutral', brightness: 5 },
  { id: 'burgundy', name: '酒红', hex: '#743F49', warmth: 'warm', brightness: 2 },
  { id: 'rose', name: '灰粉', hex: '#B78F91', warmth: 'warm', brightness: 3 },
  { id: 'lavender', name: '灰紫', hex: '#958DA7', warmth: 'cool', brightness: 3 },
  { id: 'orange', name: '暖橙', hex: '#C77745', warmth: 'warm', brightness: 4 },
]

const basePalettes: Array<Omit<PaletteTemplate, 'id'>> = [
  { colors: ['mistBlue', 'charcoal', 'ivory'], tones: ['low', 'soft'], weather: ['cool', 'mild'], occasions: ['work', 'meeting', 'leisure'], elements: ['水', '金'] },
  { colors: ['navy', 'gray', 'white'], tones: ['low', 'contrast'], weather: ['cold', 'cool', 'mild'], occasions: ['work', 'meeting'], elements: ['水', '金'] },
  { colors: ['sage', 'beige', 'brown'], tones: ['soft', 'low'], weather: ['cool', 'mild', 'warm'], occasions: ['work', 'leisure', 'date'], elements: ['木', '土'] },
  { colors: ['forest', 'khaki', 'ivory'], tones: ['low', 'contrast'], weather: ['cold', 'cool', 'mild'], occasions: ['leisure', 'work'], elements: ['木', '土'] },
  { colors: ['skyBlue', 'white', 'gray'], tones: ['soft', 'bright'], weather: ['mild', 'warm', 'hot'], occasions: ['work', 'leisure', 'date'], elements: ['水', '金'] },
  { colors: ['camel', 'ivory', 'brown'], tones: ['soft', 'low'], weather: ['cold', 'cool'], occasions: ['work', 'date', 'leisure'], elements: ['土'] },
  { colors: ['burgundy', 'charcoal', 'beige'], tones: ['low', 'contrast'], weather: ['cold', 'cool'], occasions: ['meeting', 'date'], elements: ['火', '金'] },
  { colors: ['lavender', 'gray', 'ivory'], tones: ['soft'], weather: ['cool', 'mild'], occasions: ['work', 'date', 'leisure'], elements: ['火', '金'] },
  { colors: ['turquoise', 'navy', 'white'], tones: ['bright', 'contrast'], weather: ['mild', 'warm', 'hot'], occasions: ['leisure', 'sport', 'date'], elements: ['木', '水'] },
  { colors: ['rose', 'charcoal', 'ivory'], tones: ['soft', 'contrast'], weather: ['cool', 'mild'], occasions: ['work', 'date'], elements: ['火', '金'] },
  { colors: ['orange', 'khaki', 'white'], tones: ['bright', 'contrast'], weather: ['mild', 'warm'], occasions: ['leisure', 'sport'], elements: ['火', '土'] },
  { colors: ['black', 'white', 'gray'], tones: ['low', 'contrast'], weather: ['cold', 'cool', 'mild', 'warm'], occasions: ['meeting', 'work', 'leisure'], elements: ['水', '金'] },
]

// 12 组配色 × 3 套单品表达，共 36 个本地模板。
const paletteTemplates: PaletteTemplate[] = basePalettes.flatMap((palette, index) => ['sharp', 'relaxed', 'layered'].map(variant => ({ ...palette, id: `${index + 1}-${variant}` })))
const colorById = Object.fromEntries(colorOptions.map(color => [color.id, color])) as Record<ColorId, typeof colorOptions[number]>
const zodiacElements: Record<string, string> = { 鼠: '水', 牛: '土', 虎: '木', 兔: '木', 龙: '土', 蛇: '火', 马: '火', 羊: '土', 猴: '金', 鸡: '金', 狗: '土', 猪: '水' }
const elementColors: Record<string, ColorId[]> = { 木: ['sage', 'forest', 'turquoise'], 火: ['burgundy', 'rose', 'lavender', 'orange'], 土: ['beige', 'khaki', 'camel', 'brown'], 金: ['white', 'gray', 'charcoal'], 水: ['black', 'navy', 'mistBlue'] }

export function getProfile(): PreferenceProfile | null {
  try {
    return uni.getStorageSync(profileKey) || null
  }
  catch {
    return null
  }
}

export function saveProfile(profile: PreferenceProfile) {
  uni.setStorageSync(profileKey, { ...profile, updatedAt: new Date().toISOString() })
}

export function removeBirthData() {
  const profile = getProfile()
  if (!profile)
    return
  delete profile.birthDate
  delete profile.birthTime
  delete profile.zodiac
  saveProfile(profile)
}

function recentMainColors(): ColorId[] {
  try {
    const history = uni.getStorageSync(historyKey)
    return Array.isArray(history) ? history.slice(0, 5).map(item => item.mainColor).filter(Boolean) : []
  }
  catch {
    return []
  }
}

function traditionalElement(profile: PreferenceProfile) {
  if (profile.zodiac)
    return zodiacElements[profile.zodiac]
  if (profile.birthDate) {
    const month = Number(profile.birthDate.slice(5, 7))
    if ([2, 3, 4].includes(month))
      return '木'
    if ([5, 6, 7].includes(month))
      return '火'
    if ([8, 9, 10].includes(month))
      return '金'
    return '水'
  }
  return ''
}

function scoreTemplate(template: PaletteTemplate, profile: PreferenceProfile, context: RecommendationContext) {
  if (template.colors.some(color => profile.excludedColors.includes(color)))
    return -Infinity
  let score = 0
  // 天气与场合 40%。
  score += template.weather.includes(context.weatherFeel) ? 20 : 4
  score += template.occasions.includes(context.occasion) ? 20 : 3
  // 明确喜好与历史反馈 40%。
  const averageBrightness = template.colors.reduce((total, color) => total + colorById[color].brightness, 0) / 3
  const toneTarget = ({ low: 2, soft: 3, bright: 4, contrast: 3 } as Record<ColorTone, number>)[profile.tone] + profile.brightnessOffset * 0.5
  let preferenceScore = template.colors.reduce((total, color) => total + (profile.likedColors.includes(color) ? 7 : 0) + Math.min(profile.colorLikes[color] || 0, 3), 0)
  preferenceScore += template.tones.includes(profile.tone) ? 11 : 2
  preferenceScore += Math.max(0, 8 - Math.abs(averageBrightness - toneTarget) * 4)
  score += Math.min(40, preferenceScore)
  // 近期轮换 15%。
  score += recentMainColors().includes(template.colors[0]) ? 0 : 15
  // 传统色最多 5%，且永远晚于硬排除。
  const element = traditionalElement(profile)
  if (profile.traditionalInfluence !== 'none' && element && template.colors.some(color => elementColors[element].includes(color)))
    score += profile.traditionalInfluence === 'visible' ? 5 : 2
  return score
}

function outfitText(template: PaletteTemplate, profile: PreferenceProfile, context: RecommendationContext, label: OutfitRecommendation['label'], score: number): OutfitRecommendation {
  const [main, support, accent] = template.colors.map(color => colorById[color])
  const prefersSkirt = profile.itemPreferences.includes('skirt')
  const prefersSport = context.occasion === 'sport' || profile.itemPreferences.includes('sport')
  const top = prefersSport ? `${main.name}运动上衣或卫衣` : `${main.name}衬衫、针织衫或简洁上衣`
  const bottom = prefersSkirt ? `${support.name}半裙，也可以换成长裤` : `${support.name}长裤或直筒下装`
  const element = traditionalElement(profile)
  return {
    id: template.id,
    label,
    colors: [
      { id: main.id, name: main.name, hex: main.hex, ratio: 60 },
      { id: support.id, name: support.name, hex: support.hex, ratio: 30 },
      { id: accent.id, name: accent.name, hex: accent.hex, ratio: 10 },
    ],
    top,
    bottom,
    accessories: `${accent.name}或相近浅色用于鞋包、围巾或小面积饰品`,
    substitute: `没有${main.name}时，可以换成同明度的${main.warmth === 'cool' ? '蓝灰、灰绿' : '米棕、暖灰'}色。`,
    basics: `只有黑白基础款时，让${main.name}出现在外套、包或围巾上，面积控制在 10%～30%。`,
    reason: `${context.weatherState === 'cloudy' ? '阴天适合控制明度层次；' : context.weatherState === 'rainy' ? '雨天优先耐脏、清晰的层次；' : '晴天可以保留适度轻盈感；'}这套配色兼顾${context.occasion === 'meeting' ? '会议' : context.occasion === 'work' ? '通勤' : '今日场合'}和你偏好的${profile.tone === 'bright' ? '明亮' : profile.tone === 'contrast' ? '高对比' : profile.tone === 'soft' ? '柔和' : '低调'}表达。`,
    traditional: profile.traditionalInfluence !== 'none' && element ? `传统色灵感轻量参考“${element}”色系，不改变你的明确偏好与排除项。` : undefined,
    score,
  }
}

export function generateRecommendations(profile: PreferenceProfile, context: RecommendationContext, rotationOffset = 0) {
  const ranked = paletteTemplates.map(template => ({ template, score: scoreTemplate(template, profile, context) })).filter(item => Number.isFinite(item.score)).sort((a, b) => b.score - a.score)
  const selected: typeof ranked = []
  const rotated = [...ranked.slice(rotationOffset), ...ranked.slice(0, rotationOffset)]
  for (const item of rotated) {
    if (!selected.some(current => current.template.colors[0] === item.template.colors[0]))
      selected.push(item)
    if (selected.length === 3)
      break
  }
  const labels: OutfitRecommendation['label'][] = ['稳妥', '合拍', '换一种']
  const results = selected.map((item, index) => outfitText(item.template, profile, context, labels[index], item.score))
  const today = new Date()
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const history = uni.getStorageSync(historyKey) || []
  uni.setStorageSync(historyKey, [{ date, mainColor: results[0]?.colors[0].id, context, results }, ...history.filter((item: any) => item.date !== date)].slice(0, 30))
  return results
}

export function applyFeedback(profile: PreferenceProfile, recommendation: OutfitRecommendation, feedback: 'like' | 'bright' | 'dark' | 'exclude' | 'missing') {
  const next = { ...profile, colorLikes: { ...profile.colorLikes }, excludedColors: [...profile.excludedColors], missingItems: [...profile.missingItems] }
  const mainColor = recommendation.colors[0].id
  if (feedback === 'like')
    next.colorLikes[mainColor] = (next.colorLikes[mainColor] || 0) + 1
  if (feedback === 'bright')
    next.brightnessOffset = Math.max(-2, next.brightnessOffset - 1)
  if (feedback === 'dark')
    next.brightnessOffset = Math.min(2, next.brightnessOffset + 1)
  if (feedback === 'exclude' && !next.excludedColors.includes(mainColor))
    next.excludedColors.push(mainColor)
  if (feedback === 'missing')
    next.missingItems.push(recommendation.top)
  saveProfile(next)
  const feedbackHistory = uni.getStorageSync(feedbackKey) || []
  uni.setStorageSync(feedbackKey, [{ feedback, mainColor, createdAt: new Date().toISOString() }, ...feedbackHistory].slice(0, 100))
  return next
}

export function getLastContext(): RecommendationContext | null {
  try {
    const saved = uni.getStorageSync(lastContextKey)
    if (saved && typeof saved === 'object' && saved.occasion && saved.weatherFeel && saved.weatherState)
      return saved as RecommendationContext
    return null
  }
  catch {
    return null
  }
}

export function saveLastContext(context: RecommendationContext) {
  try {
    uni.setStorageSync(lastContextKey, context)
  }
  catch {
    // 忽略存储异常
  }
}

export function getSavedOutfits(): SavedOutfitItem[] {
  try {
    const saved = uni.getStorageSync(savedOutfitsKey)
    return Array.isArray(saved) ? saved : []
  }
  catch {
    return []
  }
}

export function toggleSavedOutfit(rec: OutfitRecommendation): { saved: boolean, list: SavedOutfitItem[] } {
  const list = getSavedOutfits()
  const exists = list.some(item => item.id === rec.id)
  const next = exists
    ? list.filter(item => item.id !== rec.id)
    : [{ id: rec.id, colors: rec.colors, top: rec.top, bottom: rec.bottom, accessories: rec.accessories, savedAt: new Date().toISOString() }, ...list].slice(0, 20)
  try {
    uni.setStorageSync(savedOutfitsKey, next)
  }
  catch {
    // 忽略存储异常
  }
  return { saved: !exists, list: next }
}
