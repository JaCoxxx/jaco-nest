import type { StageTodoOverrides } from './storage'
import { getStageTodoOverrides } from './storage'

export type Locale = 'zh-CN' | 'en-US'

interface Bilingual {
  zh: string
  en: string
}

export interface StageTodo {
  id: string
  text: Bilingual
}

export interface PregnancyStage {
  id: string
  /** 起止孕周（含），最后一阶段 endWeek 为 42 */
  startWeek: number
  endWeek: number
  title: Bilingual
  baby: Bilingual
  mom: Bilingual
  todos: StageTodo[]
  /** 就医预警信号 */
  warnings: Bilingual[]
}

export interface LocalizedStage {
  id: string
  startWeek: number
  endWeek: number
  title: string
  baby: string
  mom: string
  todos: { id: string, text: string }[]
  warnings: string[]
}

const COMMON_WARNING: Bilingual = {
  zh: '出现阴道出血、剧烈或持续腹痛、持续高热、严重头痛或视物模糊等情况，请立即就医。',
  en: 'Seek care immediately for vaginal bleeding, severe or persistent abdominal pain, persistent high fever, severe headache or blurred vision.',
}

export const PREGNANCY_STAGES: PregnancyStage[] = [
  {
    id: 's01',
    startWeek: 0,
    endWeek: 5,
    title: { zh: '孕早期 · 确认怀孕', en: 'Early · Confirming pregnancy' },
    baby: { zh: '受精卵着床并开始分化，神经管逐步形成。', en: 'The embryo implants and begins to differentiate; the neural tube starts forming.' },
    mom: { zh: '可能出现停经、乏力、乳房胀痛，部分人尚无明显感觉。', en: 'You may notice a missed period, fatigue and breast tenderness, or nothing at all.' },
    todos: [
      { id: 's01-1', text: { zh: '用早孕试纸验孕，必要时到医院查血 HCG、孕酮', en: 'Take a home test; confirm with blood HCG/progesterone if needed' } },
      { id: 's01-2', text: { zh: '每日补充叶酸（0.4–0.8mg），遵医嘱调整', en: 'Take daily folic acid (0.4–0.8 mg), adjusted by your doctor' } },
      { id: 's01-3', text: { zh: '戒烟戒酒，避免接触有害物质，与医生核对正在服用的药物', en: 'Stop smoking and alcohol; review all medications with your doctor' } },
      { id: 's01-4', text: { zh: '记录末次月经日期，确定预产期', en: 'Note your last period date to confirm the due date' } },
    ],
    warnings: [COMMON_WARNING],
  },
  {
    id: 's02',
    startWeek: 6,
    endWeek: 9,
    title: { zh: '孕早期 · 建立档案', en: 'Early · Getting started' },
    baby: { zh: '心脏开始跳动，四肢雏形出现，B 超可见胎心。', en: 'The heart begins beating and limb buds appear; a heartbeat is visible on ultrasound.' },
    mom: { zh: '早孕反应明显，恶心、嗜睡、尿频较常见。', en: 'Morning sickness, drowsiness and frequent urination are common.' },
    todos: [
      { id: 's02-1', text: { zh: 'B 超确认宫内妊娠与胎心，排除宫外孕', en: 'Ultrasound to confirm an intrauterine pregnancy and heartbeat' } },
      { id: 's02-2', text: { zh: '少量多餐缓解孕吐，保证水分摄入', en: 'Eat small frequent meals and stay hydrated to ease nausea' } },
      { id: 's02-3', text: { zh: '了解就诊医院的建档要求与时间', en: 'Learn your hospital’s registration requirements and timing' } },
      { id: 's02-4', text: { zh: '避免剧烈运动与重体力劳动', en: 'Avoid strenuous exercise and heavy lifting' } },
    ],
    warnings: [COMMON_WARNING, { zh: '呕吐剧烈、无法进食饮水或体重明显下降，请及时就医。', en: 'See a doctor if vomiting is severe, you cannot keep food/fluids down, or lose notable weight.' }],
  },
  {
    id: 's03',
    startWeek: 10,
    endWeek: 13,
    title: { zh: '孕早期 · 首次产检与 NT', en: 'Early · First checkup & NT scan' },
    baby: { zh: '主要器官基本形成，开始进入快速生长期。', en: 'Major organs are formed and rapid growth begins.' },
    mom: { zh: '早孕反应逐渐减轻，流产风险明显下降。', en: 'Nausea often eases and miscarriage risk drops noticeably.' },
    todos: [
      { id: 's03-1', text: { zh: '建档并做首次系统产检（血常规、尿常规、肝肾功能、传染病筛查等）', en: 'Register and complete the first full checkup (blood, urine, liver/kidney, infection screening)' } },
      { id: 's03-2', text: { zh: '11–13⁺⁶ 周完成 NT（颈项透明层）超声检查', en: 'Complete the NT ultrasound at 11–13+6 weeks' } },
      { id: 's03-3', text: { zh: '记录血压、体重作为孕期基线', en: 'Record blood pressure and weight as a baseline' } },
      { id: 's03-4', text: { zh: '了解孕期营养，适度补充钙、铁与维生素 D（遵医嘱）', en: 'Review prenatal nutrition; supplement calcium, iron, vitamin D as advised' } },
    ],
    warnings: [COMMON_WARNING],
  },
  {
    id: 's04',
    startWeek: 14,
    endWeek: 17,
    title: { zh: '孕中期 · 安稳期开始', en: 'Mid · The comfortable stage' },
    baby: { zh: '性别特征逐渐可辨，开始出现吞咽、吸吮等动作。', en: 'Sex features become distinguishable; swallowing and sucking begin.' },
    mom: { zh: '精力回升、食欲改善，腹部开始隆起。', en: 'Energy and appetite return and your bump starts to show.' },
    todos: [
      { id: 's04-1', text: { zh: '15–20 周择期做唐氏筛查，或 12 周后做无创 DNA（遵医嘱）', en: 'Down syndrome screening at 15–20 weeks, or NIPT after 12 weeks (as advised)' } },
      { id: 's04-2', text: { zh: '开始规律产检，约每 4 周一次', en: 'Begin regular checkups roughly every 4 weeks' } },
      { id: 's04-3', text: { zh: '适度运动：散步、孕妇瑜伽、游泳', en: 'Gentle exercise such as walking, prenatal yoga or swimming' } },
      { id: 's04-4', text: { zh: '准备孕妇装与舒适的内衣', en: 'Get maternity clothes and supportive underwear' } },
    ],
    warnings: [COMMON_WARNING],
  },
  {
    id: 's05',
    startWeek: 18,
    endWeek: 22,
    title: { zh: '孕中期 · 胎动与大排畸', en: 'Mid · Quickening & anatomy scan' },
    baby: { zh: '听力发育，能感受到声音；多数孕妈开始感到胎动。', en: 'Hearing develops; most mothers start to feel movements.' },
    mom: { zh: '可能出现腰酸、下肢水肿、皮肤色素沉着。', en: 'Back ache, mild leg swelling and skin pigmentation may appear.' },
    todos: [
      { id: 's05-1', text: { zh: '20–24 周完成系统超声（大排畸）', en: 'Complete the detailed anatomy ultrasound at 20–24 weeks' } },
      { id: 's05-2', text: { zh: '开始留意并记录首次胎动时间', en: 'Note when you first feel the baby move' } },
      { id: 's05-3', text: { zh: '补铁与均衡饮食，预防贫血', en: 'Eat iron-rich, balanced meals to prevent anemia' } },
      { id: 's05-4', text: { zh: '开始与宝宝说话、听音乐（胎教）', en: 'Start talking or playing music to your baby' } },
    ],
    warnings: [COMMON_WARNING],
  },
  {
    id: 's06',
    startWeek: 23,
    endWeek: 27,
    title: { zh: '孕中期 · 糖耐量筛查', en: 'Mid · Glucose screening' },
    baby: { zh: '肺部与大脑持续发育，胎动更加规律有力。', en: 'Lungs and brain keep developing; movements become stronger and more regular.' },
    mom: { zh: '体重增长加快，可能出现假性宫缩（偶发、不规律）。', en: 'Weight gain speeds up; occasional irregular Braxton Hicks contractions may occur.' },
    todos: [
      { id: 's06-1', text: { zh: '24–28 周做 75g OGTT 糖耐量试验，筛查妊娠期糖尿病', en: 'Take the 75 g OGTT at 24–28 weeks to screen for gestational diabetes' } },
      { id: 's06-2', text: { zh: '控制精制糖与主食总量，保持适度运动', en: 'Limit refined sugar, watch portions and keep active' } },
      { id: 's06-3', text: { zh: '复查血常规，关注血红蛋白', en: 'Recheck blood count, especially hemoglobin' } },
      { id: 's06-4', text: { zh: '了解孕期课程 / 分娩课程报名信息', en: 'Look into prenatal and childbirth classes' } },
    ],
    warnings: [COMMON_WARNING, { zh: '胎动明显减少或消失，请尽快就医。', en: 'Seek care promptly if movements clearly decrease or stop.' }],
  },
  {
    id: 's07',
    startWeek: 28,
    endWeek: 31,
    title: { zh: '孕晚期 · 数胎动', en: 'Late · Kick counting' },
    baby: { zh: '眼睛可睁合，体重快速增加，建立睡眠-清醒周期。', en: 'Eyes open and close, weight climbs, and sleep–wake cycles form.' },
    mom: { zh: '易感气短、烧心、睡眠不佳，下肢水肿或加重。', en: 'Breathlessness, heartburn, poor sleep and leg swelling may increase.' },
    todos: [
      { id: 's07-1', text: { zh: '产检改为每 2 周一次', en: 'Switch to checkups every 2 weeks' } },
      { id: 's07-2', text: { zh: '学习并每天数胎动（建议每天固定时段计数）', en: 'Learn and practice daily kick counting at a fixed time' } },
      { id: 's07-3', text: { zh: '左侧卧位睡眠，必要时使用孕妇枕', en: 'Sleep on your left side; use a pregnancy pillow if helpful' } },
      { id: 's07-4', text: { zh: '开始规划分娩医院、交通与陪产人员', en: 'Plan your birth hospital, transport and support person' } },
    ],
    warnings: [COMMON_WARNING, { zh: '规律腹痛、见红或破水，需立即就医。', en: 'Regular contractions, bloody show or fluid leaking require immediate care.' }],
  },
  {
    id: 's08',
    startWeek: 32,
    endWeek: 36,
    title: { zh: '孕晚期 · 待产准备', en: 'Late · Getting ready' },
    baby: { zh: '多数宝宝头位下降入盆，皮下脂肪增加。', en: 'Most babies settle head-down into the pelvis and gain fat.' },
    mom: { zh: '尿频、耻骨与腰背不适加重，行动变得吃力。', en: 'Frequent urination and pelvic or back pain increase; movement gets harder.' },
    todos: [
      { id: 's08-1', text: { zh: '32–34 周复查超声，评估胎位与羊水', en: 'Follow-up ultrasound at 32–34 weeks for position and fluid' } },
      { id: 's08-2', text: { zh: '35–37 周做 GBS（B 族链球菌）筛查', en: 'GBS screening at 35–37 weeks' } },
      { id: 's08-3', text: { zh: '产检改为每周一次（36 周起），可做胎心监护', en: 'Weekly checkups from 36 weeks, with fetal monitoring if advised' } },
      { id: 's08-4', text: { zh: '准备待产包：证件、产妇与宝宝用品', en: 'Pack your hospital bag: documents, mother and baby items' } },
      { id: 's08-5', text: { zh: '了解分娩方式、无痛分娩与产兆识别', en: 'Learn about delivery options, epidurals and signs of labor' } },
    ],
    warnings: [COMMON_WARNING, { zh: '血压升高、突发水肿或头痛，警惕子痫前期。', en: 'Rising blood pressure, sudden swelling or headache may signal preeclampsia.' }],
  },
  {
    id: 's09',
    startWeek: 37,
    endWeek: 42,
    title: { zh: '足月 · 等待宝宝', en: 'Full term · Waiting for baby' },
    baby: { zh: '37 周起为足月，各器官发育成熟，随时可能出生。', en: 'From 37 weeks the baby is full term and may arrive any time.' },
    mom: { zh: '宫缩渐频，可能见红；情绪紧张属常见现象。', en: 'Contractions become more frequent, bloody show may occur and nerves are normal.' },
    todos: [
      { id: 's09-1', text: { zh: '待产包与证件放在门口，确认出行路线', en: 'Keep your bag and documents ready and confirm the route' } },
      { id: 's09-2', text: { zh: '每周产检与胎心监护，继续数胎动', en: 'Weekly checkups, fetal monitoring, keep counting movements' } },
      { id: 's09-3', text: { zh: '熟记就医指征：规律宫缩（间隔 5–6 分钟）、破水、见红、胎动异常', en: 'Know when to go: regular contractions (5–6 min apart), waters breaking, bleeding, reduced movement' } },
      { id: 's09-4', text: { zh: '超过 41 周与医生讨论引产方案', en: 'Discuss induction with your doctor beyond 41 weeks' } },
    ],
    warnings: [COMMON_WARNING],
  },
]

export function findStageByWeek(week: number): PregnancyStage {
  const w = Math.max(0, week)
  return PREGNANCY_STAGES.find(s => w >= s.startWeek && w <= s.endWeek) ?? PREGNANCY_STAGES[PREGNANCY_STAGES.length - 1]
}

export function getStageById(id: string): PregnancyStage | undefined {
  return PREGNANCY_STAGES.find(s => s.id === id)
}

export function localizeStage(stage: PregnancyStage, locale: string): LocalizedStage {
  const key = locale === 'en-US' ? 'en' : 'zh'
  return {
    id: stage.id,
    startWeek: stage.startWeek,
    endWeek: stage.endWeek,
    title: stage.title[key],
    baby: stage.baby[key],
    mom: stage.mom[key],
    todos: stage.todos.map(t => ({ id: t.id, text: t.text[key] })),
    warnings: stage.warnings.map(w => w[key]),
  }
}

export function getAllTodoIds(): string[] {
  return PREGNANCY_STAGES.flatMap(s => s.todos.map(t => t.id))
}

export interface EffectiveStageTodo {
  id: string
  text: string
  custom: boolean
}

export function getEffectiveStageTodos(
  stage: LocalizedStage,
  overrides: StageTodoOverrides = getStageTodoOverrides(),
): EffectiveStageTodo[] {
  const preset = stage.todos
    .filter(item => !overrides.hiddenTodoIds.includes(item.id))
    .map(item => ({ id: item.id, text: item.text, custom: false }))
  const custom = overrides.customTodos
    .filter(item => item.stageId === stage.id)
    .map(item => ({ id: item.id, text: item.text, custom: true }))
  return [...preset, ...custom]
}

export function getEffectiveAllTodoIds(overrides: StageTodoOverrides = getStageTodoOverrides()): string[] {
  const presetIds = PREGNANCY_STAGES
    .flatMap(stage => stage.todos.map(todo => todo.id))
    .filter(id => !overrides.hiddenTodoIds.includes(id))
  const customIds = overrides.customTodos.map(todo => todo.id)
  return [...presetIds, ...customIds]
}
