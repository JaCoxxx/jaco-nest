import type { DivinationRecord, Hexagram, InterpretationSnapshot, QuestionCategory } from './divination'
import type { ElementDynamics, PrimaryRuleResolution, VerdictTone } from './yijing-mechanics'
import { zhouyiByNumber } from '../data/zhouyi'
import { getScenarioActions } from './guided-question'
import { getHexagramProfile } from './hexagram-profiles'
import { analyzeYijingMechanics } from './yijing-mechanics'
import { getMovingLineTexts } from './zhouyi-lines'

export interface DivinationInterpretation {
  questionSummary: string
  verdict: {
    tone: VerdictTone
    toneLabel: string
    score: number
    archetype: string
    headline: string
  }
  conclusion: {
    stance: string
    answer: string
    detail: string
    basis: string
  }
  blindSpot: string
  plainExplanation: string
  actions: Array<{ title: string, detail: string }>
  watchFor: string[]
  yijing: {
    mutualHexagram: Hexagram
    mutualArchetype: string
    mutualInsight: string
    elementDynamics: ElementDynamics
    primaryRule: PrimaryRuleResolution
  }
  evidence: {
    judgment: string
    image: string
    primaryMeaning: string
    movingLines: Array<{ line: number, text: string, image: string, plain: string }>
    changedName: string
    changedMeaning: string
    transitionFocus: string
  }
}

export function createInterpretationSnapshot(interpretation: DivinationInterpretation): InterpretationSnapshot {
  return {
    version: 3,
    verdict: interpretation.verdict,
    conclusion: interpretation.conclusion,
    blindSpot: interpretation.blindSpot,
    plainExplanation: interpretation.plainExplanation,
    actions: interpretation.actions,
    watchFor: interpretation.watchFor,
  }
}

// 兼容图鉴等模块按卦名取白话要义
const hexagramNameToNumber: Record<string, number> = {
  乾为天: 1,
  坤为地: 2,
  水雷屯: 3,
  山水蒙: 4,
  水天需: 5,
  天水讼: 6,
  地水师: 7,
  水地比: 8,
  风天小畜: 9,
  天泽履: 10,
  地天泰: 11,
  天地否: 12,
  天火同人: 13,
  火天大有: 14,
  地山谦: 15,
  雷地豫: 16,
  泽雷随: 17,
  山风蛊: 18,
  地泽临: 19,
  风地观: 20,
  火雷噬嗑: 21,
  山火贲: 22,
  山地剥: 23,
  地雷复: 24,
  天雷无妄: 25,
  山天大畜: 26,
  山雷颐: 27,
  泽风大过: 28,
  坎为水: 29,
  离为火: 30,
  泽山咸: 31,
  雷风恒: 32,
  天山遁: 33,
  雷天大壮: 34,
  火地晋: 35,
  地火明夷: 36,
  风火家人: 37,
  火泽睽: 38,
  水山蹇: 39,
  雷水解: 40,
  山泽损: 41,
  风雷益: 42,
  泽天夬: 43,
  天风姤: 44,
  泽地萃: 45,
  地风升: 46,
  泽水困: 47,
  水风井: 48,
  泽火革: 49,
  火风鼎: 50,
  震为雷: 51,
  艮为山: 52,
  风山渐: 53,
  雷泽归妹: 54,
  雷火丰: 55,
  火山旅: 56,
  巽为风: 57,
  兑为泽: 58,
  风水涣: 59,
  水泽节: 60,
  风泽中孚: 61,
  雷山小过: 62,
  水火既济: 63,
  火水未济: 64,
}

export function getHexagramPlainMeaning(name: string) {
  const num = hexagramNameToNumber[name]
  return num ? getHexagramProfile(num).diagnosis : ''
}

const linePositionStage: Record<number, string> = {
  1: '初爻（潜伏起步位）：筹码未齐、影响面尚小，重点在试探和打底，切忌提前梭哈。',
  2: '二爻（中正得助位）：局内已有回应和支撑，按稳妥节奏落地最容易拿分。',
  3: '三爻（进退多凶位）：正处在压力最大、最容易做错决定的关口，宁慢勿躁。',
  4: '四爻（近君多惧位）：局面面临变轨或敏感博弈，需要灵活调整策略与站位。',
  5: '五爻（尊位主事位）：核心主导权和成败窗口都在你手里，适合果断拍板。',
  6: '上爻（物极必反位）：阶段已到尽头，见好要收、该退就退，硬撑必遭反噬。',
}

type QuestionIntent = 'binary' | 'compare' | 'outcome' | 'timing' | 'attitude' | 'howto' | 'risk' | 'general'

const intentMeta: Record<QuestionIntent, { label: string, verdictByTone: Record<VerdictTone, string> }> = {
  binary: {
    label: '拍板取舍',
    verdictByTone: {
      strong_positive: '可以干，别犹豫',
      positive: '偏宜推进，抓紧落地',
      mixed: '别一刀切，拆条件再定',
      cautious: '现在不宜硬做，先缓一手',
      warning: '明确不建议，优先止损避坑',
    },
  },
  compare: {
    label: '路线比较',
    verdictByTone: {
      strong_positive: '选更主动、能放大势能的一边',
      positive: '选条件更扎实、可落地的一边',
      mixed: '两边各有代价，先排雷再选',
      cautious: '都不够成熟，先保退路不急着二选一',
      warning: '先排除消耗最大的一项，别被表面诱惑带偏',
    },
  },
  outcome: {
    label: '成败趋势',
    verdictByTone: {
      strong_positive: '成算很高，顺势可拿结果',
      positive: '整体偏顺，补齐细节就能过关',
      mixed: '五五开，成败全看中间那道卡点',
      cautious: '阻力不小，按原样推进大概率卡壳',
      warning: '短期难成，强求反而徒增消耗',
    },
  },
  timing: {
    label: '时机窗口',
    verdictByTone: {
      strong_positive: '当下就是窗口期，宜快不宜拖',
      positive: '窗口正在打开，做好准备即可切入',
      mixed: '火候差一口气，等一个明确信号再动',
      cautious: '时机偏早，现在出手容易撞墙',
      warning: '窗口未开甚至逆风，此刻宜潜伏蓄力',
    },
  },
  attitude: {
    label: '人心互动',
    verdictByTone: {
      strong_positive: '对方有诚意，双向奔赴空间大',
      positive: '态度偏正向，给一个清晰台阶就有回应',
      mixed: '对方也在观望算账，没到彻底交底的时候',
      cautious: '对方偏保守或有顾虑，追问只会适得其反',
      warning: '互动明显不对等，别再靠单方面付出换答案',
    },
  },
  howto: {
    label: '破局打法',
    verdictByTone: {
      strong_positive: '趁势直推，放大核心优势',
      positive: '抓准杠杆点，小步快跑就能打开局面',
      mixed: '换个切入点，老办法已经打不动了',
      cautious: '先减负排障，把堵点清掉再谈推进',
      warning: '先止血收缩，保住底牌比盲目折腾重要',
    },
  },
  risk: {
    label: '排雷风控',
    verdictByTone: {
      strong_positive: '大盘稳健，防的是顺境松懈',
      positive: '风险可控，盯紧细节和兑现条件即可',
      mixed: '暗礁藏在中间环节，别只看表面顺不顺',
      cautious: '外部阻力真实存在，必须提前留好退路',
      warning: '高危预警，先划定止损线再决定去留',
    },
  },
  general: {
    label: '大势观局',
    verdictByTone: {
      strong_positive: '大势顺风，宜借势拿结果',
      positive: '走势偏吉，稳住抓手可成',
      mixed: '局中有变，看清暗线再落子',
      cautious: '阻力尚在，宜守不宜攻',
      warning: '逆风偏重，先避锋芒保根基',
    },
  },
}

interface TopicSpec {
  id: string
  label: string
  keywords: string[]
  lens: Record<VerdictTone, string>
  actionTitle: string
  actionDetail: Record<VerdictTone, string>
}

const topicSpecs: TopicSpec[] = [
  {
    id: 'salary_promotion',
    label: '涨薪/晋升',
    keywords: ['涨薪', '加薪', '晋升', '升职', '谈薪', '绩效'],
    lens: {
      strong_positive: '你在业务里的不可替代性和近期产出刚好到了被看见的节点，谈回报的筹码够硬。',
      positive: '有谈的空间，但老板/评委看的是可量化的业绩增量，而不是辛苦程度。',
      mixed: '预算或名额本身偏紧，直接硬要容易被拖延，需要把回报和下一步扛责绑定起来谈。',
      cautious: '眼下大环境或你的核心筹码还差一层背书，贸然摊牌容易被一句“以后再看”打发。',
      warning: '当前团队或周期处在收缩期，现在提条件不仅难成，还可能把你推到显眼靶位上。',
    },
    actionTitle: '准备硬筹码再开口',
    actionDetail: {
      strong_positive: '把近半年最硬的 3 个量化成果整理成一页备忘，约一次正式 1v1 直接提出预期区间。',
      positive: '先用成果清单对齐你的贡献，再顺势问清晋升/调薪的具体标准与时间表。',
      mixed: '别只提“我要涨多少”，改用“我接下来准备扛哪块结果，对应回报怎么定”来换空间。',
      cautious: '先把一个领导最头疼的核心项目拿下作为新筹码，顺便探清公司今年的调薪池水位。',
      warning: '暂时按兵不动，把精力用来打磨可带走的履历亮点并悄悄看外部市场行情。',
    },
  },
  {
    id: 'job_switch',
    label: '跳槽/离职',
    keywords: ['跳槽', '离职', '辞职', '换工作', '裸辞', '去留', 'offer', '录用', '面试', '求职'],
    lens: {
      strong_positive: '外部机会和你的能力匹配度高，适合果断推进面试、谈好条款后切换赛道。',
      positive: '动起来会有收获，但务必把岗位真实业务盘和汇报线摸清再签字。',
      mixed: '现在走未必比留下好太多，核心在区分“现岗位真没空间”还是“一时情绪上头”。',
      cautious: '裸辞或仓促切换的风险偏高，外部坑位成色良莠不齐，骑驴找马才稳妥。',
      warning: '当前换场容易从一个坑跳进另一个坑，先把现金流缓冲和底牌攒够再说离开。',
    },
    actionTitle: '用真实市场验证去留',
    actionDetail: {
      strong_positive: '立刻推进目标岗位的核心面试，同时把薪资结构、试用期考核和业务前景问实。',
      positive: '重点联系 2~3 个目标团队做深度了解，拿到书面 offer 再谈离开。',
      mixed: '先投 5 份精准简历测测自己在外部的真实身价，拿真实反馈替代内部焦虑。',
      cautious: '暂缓提离职，把现岗位当成发薪水的跳板，花 4 周补齐履历短板再启动求职。',
      warning: '先稳住现有现金流，核查目标公司/行业是否存在隐性裁员或画饼风险。',
    },
  },
  {
    id: 'startup_project',
    label: '项目/合作/副业',
    keywords: ['项目', '创业', '副业', '合作', '合伙', '客户', '中标', '签单', '生意'],
    lens: {
      strong_positive: '需求与资源正在对齐，适合快速把核心交付跑通、抢占先发位置。',
      positive: '项目有戏，但别停留在口头共识，把验收标准、回款节奏和分工落成文字才算数。',
      mixed: '想法不错但关键卡点在资源匹配或责权不清，先做最小付费验证别重资产投入。',
      cautious: '前置阻力明显（需求未验证或伙伴预期不一致），现在直接砸钱砸人很容易打水漂。',
      warning: '投入产出比失衡或合作隐患已现，宁可早点叫停也别硬撑沉没成本。',
    },
    actionTitle: '最小闭环验证与权责落地',
    actionDetail: {
      strong_positive: '趁势敲定核心合作条款和首笔款/里程碑，用最快速度交付第一版成果。',
      positive: '把目标、分工、退出机制写成一页协议，双方签字确认后再扩大投入。',
      mixed: '先花不超过 10% 的预算做一次 2 周小试点，跑出真实转化再决定加不加码。',
      cautious: '先访谈 5 个真实付费方或关键干系人，没看到明确买单意愿前绝不重投入。',
      warning: '立刻停止追加沉没成本，盘点可回收资源并明确退出底线。',
    },
  },
  {
    id: 'love_reconcile',
    label: '复合/挽回',
    keywords: ['复合', '挽回', '前任', '回头', '和好'],
    lens: {
      strong_positive: '彼此心结正在松动，如果之前导致分开的硬伤已有改变，这次有机会重新走近。',
      positive: '仍有余温，但复合不是回到过去，而是建立一套不再重复旧伤的新相处方式。',
      mixed: '对方心里还有惯性或纠结，但并未真正想好承担责任，一味卑微示好只会掉价。',
      cautious: '当初分开的根本矛盾还没解开，现在强行拉回大概率重演同一套争吵。',
      warning: '这段关系的消耗已经大于滋养，继续回头拉扯只会拖住你走出低谷的时间。',
    },
    actionTitle: '看清旧伤是否真能改',
    actionDetail: {
      strong_positive: '用一次不翻旧账、不施压的轻松邀约试探水温，重点观察对方是否愿意主动奔赴。',
      positive: '先各自把当初分手的核心雷点摊开说清，确认双方都愿意改再谈重新开始。',
      mixed: '只做一次清晰表达，把球抛给对方；若对方继续暧昧拖延，就别再反复试探。',
      cautious: '暂停主动联系两周，把注意力拉回自己的生活节奏，别用思念美化过去的痛苦。',
      warning: '果断停止内耗和反复窥屏，把时间和情绪留给真正愿意对等回应你的人。',
    },
  },
  {
    id: 'love_relation',
    label: '感情/关系',
    keywords: ['感情', '恋爱', '喜欢', '表白', '相亲', '结婚', '领证', '分手', '联系', '他', '她', '对象', '暧昧'],
    lens: {
      strong_positive: '双方磁场合拍、互动有来有往，适合把关系往前推一个明确台阶。',
      positive: '有发展基础，但别光靠猜——看对方愿不愿意为你花时间、做具体安排。',
      mixed: '目前处于温差或试探期，你越用力抓、对方越容易往后退，保持松弛感反而占优。',
      cautious: '关系里存在明显的不对等或未说破的顾虑，别在没看清对方底牌前过早交心。',
      warning: '这段互动正在单方面消耗你的情绪能量，先收住投入、守住底线比委曲求全重要。',
    },
    actionTitle: '用具体行动检验诚意',
    actionDetail: {
      strong_positive: '给一个明确、真诚且具体的推进信号（约见/表态），别让好窗口在猜测里冷掉。',
      positive: '把你的期待说成具体的小事，观察对方接下来一周的实际行动，而非口头甜言。',
      mixed: '减少高频追问和情绪试探，只发一次清晰、无压迫感的信息，看对方是否接招。',
      cautious: '放慢推进速度，先通过日常小事核实对方的人品、边界感与情绪稳定性。',
      warning: '立刻停止单方面讨好或过度解读，给自己定一个明确的观察截止日。',
    },
  },
  {
    id: 'finance_invest',
    label: '投资/理财',
    keywords: ['投资', '理财', '股票', '基金', '币', '炒股', '收益', '回报', '行情', '买涨', '加仓'],
    lens: {
      strong_positive: '趋势站在有利一侧，但越是顺风越要守住仓位纪律和止盈线。',
      positive: '可以小仓位分批参与，前提是亏得起、拿得住，绝不上杠杆。',
      mixed: '市场噪音和变数偏大，现在重仓押方向无异于赌博，轻仓试探或观望更划算。',
      cautious: '当前波动风险大于潜在收益，容易买在情绪高点，守住本金现金比硬赚辛苦钱重要。',
      warning: '明显逆风或暗藏流动性陷阱，严禁补仓摊平或轻信他人内幕消息。',
    },
    actionTitle: '先锁死最大回撤线',
    actionDetail: {
      strong_positive: '按计划分批执行，同时提前写好止盈点与最大亏损上限，不被盘中波动带偏。',
      positive: '只动用不影响正常生活的闲钱，拆成 2~3 笔建仓，留足机动现金。',
      mixed: '先列清最坏情况会亏多少、多久回本，算不清账前绝不下重手。',
      cautious: '把资金留在低风险活期/稳健池里，等趋势走明朗再出手，错过不亏钱。',
      warning: '立刻停止加码并检查现有高风险敞口，优先保住本金安全垫。',
    },
  },
  {
    id: 'finance_spend',
    label: '大额消费/财务',
    keywords: ['买房', '买车', '买', '花钱', '支出', '消费', '借钱', '贷款', '预算', '财务', '钱'],
    lens: {
      strong_positive: '这笔安排契合实际需求且承受力足够，比价核清条款后可以果断拿下。',
      positive: '可行，但务必把隐性维护费、月供压力和后续成本一起算进总账。',
      mixed: '现在更像“想要”大于“刚需”，放一放说不定能拿到更好的价格或替代方案。',
      cautious: '这笔支出会明显挤压你的现金流安全垫，眼下不是加杠杆消费的好时机。',
      warning: '财务风险偏高（条款有坑或现金流吃紧），强烈建议暂缓或直接放弃。',
    },
    actionTitle: '算清全周期总账',
    actionDetail: {
      strong_positive: '核对最终合同/售后条款，确认不触碰 6 个月应急储备金后直接落定。',
      positive: '横向对比至少 2 个替代方案，把一次性价格和三年使用成本合并核算。',
      mixed: '强制设置 72 小时冷静期，三天后如果依然觉得非买不可再决定。',
      cautious: '先削减非必要开支、把应急现金垫补厚，等收入更确定再重启这项计划。',
      warning: '拒绝冲动签单或面子借贷，先守住自己的现金流底线。',
    },
  },
  {
    id: 'study_exam',
    label: '考试/学业',
    keywords: ['考试', '考研', '考公', '考证', '答辩', '上岸', '录取', '成绩', '学习', '专业', '论文'],
    lens: {
      strong_positive: '备考势头和基本盘在线，稳住作息与高频输出，过关概率非常乐观。',
      positive: '有戏，但决定最终分数的不是感动自己的时长，而是薄弱板块的精准提分。',
      mixed: '目前卡在“看起来很努力但提分慢”的瓶颈期，必须立刻换复习方法。',
      cautious: '战线拉得太散或基础漏洞还在，继续盲目刷题收效甚微，必须战略收缩抓核心。',
      warning: '心态焦躁或方法严重跑偏，先停下来做一次全真摸底看清真实差距。',
    },
    actionTitle: '用真题输出替代假性努力',
    actionDetail: {
      strong_positive: '保持当前节奏，最后阶段重点做限时全真模拟与错题二刷，绝不临时乱换资料。',
      positive: '盘出分值最高且最容易提分的 2 个薄弱模块，未来 7 天集中火力攻克。',
      mixed: '砍掉低效抄笔记和盲目听课，每天固定做一套限时输出并复盘失分原因。',
      cautious: '立刻收缩战线：保住必拿的基础分，果断放弃性价比极低的偏题难题。',
      warning: '先睡个好觉把崩掉的节奏拉回来，找高分过来人诊断一下你的复习盲区。',
    },
  },
  {
    id: 'health_body',
    label: '健康/调养',
    keywords: ['健康', '身体', '生病', '医院', '体检', '手术', '失眠', '治疗', '怀孕', '备孕', '生育', '宝宝'],
    lens: {
      strong_positive: '整体恢复与调养走势向好，按科学节奏坚持养护、遵医嘱即可稳步改善。',
      positive: '趋势偏稳，关键在于把熬夜、焦虑等消耗源减下来，别一边调理一边透支。',
      mixed: '身体或心态正在发出“负荷过重”的信号，别靠硬扛，用专业检查替代自我猜测。',
      cautious: '近期消耗偏大、恢复偏慢，必须立刻降低生活/工作强度并重视专业医疗评估。',
      warning: '不要拖延或迷信偏方，尽快去正规医院做针对性检查，以客观指标为准。',
    },
    actionTitle: '以专业评估与减耗为先',
    actionDetail: {
      strong_positive: '保持规律作息与轻松心态，按周期做好常规随访或科学监测。',
      positive: '从今晚开始把入睡时间提前 30 分钟，减少反复上网查症状带来的心理内耗。',
      mixed: '预约一次针对性的专业检查/医生咨询，拿到明确指标比自己胡思乱想强十倍。',
      cautious: '把未来一周的非紧急事务全部砍半，优先保证睡眠、营养与专业诊疗。',
      warning: '立刻安排正规就医评估，身体问题永远以专业医生意见为最高准绳。',
    },
  },
  {
    id: 'travel_move',
    label: '出行/搬迁',
    keywords: ['出行', '旅行', '旅游', '出差', '搬家', '换城市', '行程', '机票', '航班'],
    lens: {
      strong_positive: '行程气场顺畅，按计划出发、从容享受过程即可。',
      positive: '整体顺利，出发前把交通衔接、天气与预约细节核对一遍就能避开小插曲。',
      mixed: '途中容易遇到临时微调（延误、改期或人流拥挤），行程别排太满。',
      cautious: '变数偏多，建议精简跨城/高强度环节，并提前准备 B 方案。',
      warning: '存在明显的行程冲突或外部阻滞，如非刚需建议考虑改期或调整路线。',
    },
    actionTitle: '核清衔接并留出弹性',
    actionDetail: {
      strong_positive: '确认好证件与关键预约，保持轻松节奏按计划出发。',
      positive: '提前 24 小时复核天气、交通班次与住宿信息，把必带物品清单打勾。',
      mixed: '在两次换乘或重要日程之间多留 1 小时缓冲，别把行程卡得死紧。',
      cautious: '砍掉最折腾的一段非必要行程，提前查好备用交通或退改政策。',
      warning: '重新评估这次出行/搬迁的必要性与时机，确认安全与成本后再拍板。',
    },
  },
]

const categoryFallbackLens: Record<QuestionCategory, Record<VerdictTone, string>> = {
  工作: {
    strong_positive: '职场上势头站在你这边，拿硬成果主动推进就能争取到更好的位置。',
    positive: '方向可行，把目标、权责和交付节点谈实就能稳步拿分。',
    mixed: '表面平静但暗藏资源或立场博弈，先摸清关键拍板人的真实诉求。',
    cautious: '阻力不在你不够努力，而在外部条件或协同还没到位，硬推容易背锅。',
    warning: '当前局面对你不利，优先守住核心产出与退路，别当无谓的出头鸟。',
  },
  感情: {
    strong_positive: '彼此心意容易接通，真诚往前走一步往往能收获正向回应。',
    positive: '有推进空间，重点看持续行动是否对等，而不是只听一时表态。',
    mixed: '双方节奏存在温差，越急着要答案越容易拉扯，先给彼此呼吸感。',
    cautious: '对方顾虑未消或边界未明，现在继续加码投入容易失衡。',
    warning: '情绪内耗已经超过正向滋养，先收住单方面付出，守住自己的底线。',
  },
  财务: {
    strong_positive: '财务判断有据可依，在守住安全垫的前提下可以果断落子。',
    positive: '可行，但务必把总成本、回本周期和最坏亏损先算在前面。',
    mixed: '收益和风险各占一半，别被短期诱惑带偏，先做小额验证。',
    cautious: '现金流缓冲比追逐新机会更重要，眼下宜守不宜攻。',
    warning: '潜在亏损或隐性成本偏高，立刻暂停加码，守住本金为第一原则。',
  },
  学业: {
    strong_positive: '积累正在兑现，稳住当前节奏并保持高质量输出即可过关。',
    positive: '路径正确，把精力集中在提分最快的薄弱环上会见效很快。',
    mixed: '瓶颈在方法不在时长，换一种输出和复盘方式就能打破停滞。',
    cautious: '战线过散导致精力被稀释，先砍掉次要任务，保住核心主线。',
    warning: '焦虑已经干扰判断，先停下来用一次真实摸底校准方向。',
  },
  人际: {
    strong_positive: '沟通窗口敞开，坦诚对齐共同利益能把关系处成助力。',
    positive: '可以破冰，但先讲清边界与底线，关系才能走得长久。',
    mixed: '双方各有立场，别强求彻底说服对方，先在一件具体小事上求同。',
    cautious: '情绪或信任尚未修复，现在硬谈容易把话说到死胡同里。',
    warning: '这段人际互动正在单向消耗你，及时划清边界、减少卷入最明智。',
  },
  家庭: {
    strong_positive: '家内步调趋于一致，适合把重要约定温和落地。',
    positive: '整体平稳，把各自的责任和真实需求说具体就能避免误解。',
    mixed: '分歧往往源于习惯和期待不同，换种不带指责的沟通方式立刻松动。',
    cautious: '眼下大家压力都不小，别在疲惫时硬定死时间表或强行翻篇。',
    warning: '情绪对抗正在升温，先各自降温止损，保住关系比争赢一句理重要。',
  },
  健康: {
    strong_positive: '调养势头向好，守住规律作息与专业指导就能稳步恢复。',
    positive: '状态可控，优先改掉最消耗精力的那个日常习惯。',
    mixed: '身体在提醒你减速，别靠感觉硬撑，用客观检查替代猜测。',
    cautious: '负荷已经接近临界，必须立刻减负休整并重视专业评估。',
    warning: '不要拖延，尽快寻求正规医疗意见，身体永远排在第一位。',
  },
  出行: {
    strong_positive: '行程顺遂，按计划从容出发即可。',
    positive: '大方向稳妥，提前核清天气、交通与衔接细节就能省去麻烦。',
    mixed: '途中存在临时变数，别把日程排满，留足换乘与休息余量。',
    cautious: '外部阻滞偏多，建议精简行程并准备好备选方案。',
    warning: '行程风险或变数偏高，非刚需建议改期或调整路线。',
  },
  其他: {
    strong_positive: '局面顺风且抓手清晰，适合果断推进把结果落袋。',
    positive: '整体偏吉，盯紧最核心的一个条件落实就能成事。',
    mixed: '机会与暗礁并存，先用低成本方式验证最不确定的那一环。',
    cautious: '外部阻力真实存在，现在硬推代价太大，先蓄力清障。',
    warning: '逆风信号明显，先止损收缩、保住主动权再谋下一局。',
  },
}

function detectQuestionIntent(question: string, scenarioId?: string): QuestionIntent {
  const text = question.trim()
  if (scenarioId === 'compare_options' || /还是|二选一|哪一个|哪个更|怎么选|选哪/u.test(text))
    return 'compare'
  if (/什么时候|何时|几月|多久|时机|窗口|本月适合|今年适合|近期适合/u.test(text))
    return 'timing'
  if (/他怎么想|她怎么想|对方.*想|喜欢我|爱我|心里有|还会联系|靠谱吗|真诚吗|对我有|在意我/u.test(text))
    return 'attitude'
  if (/要注意什么|有什么坑|风险|隐患|防什么|需要注意/u.test(text))
    return 'risk'
  if (/怎么办|如何|怎样|怎么解决|怎么改善|怎么破|为什么总|卡住|破局/u.test(text))
    return 'howto'
  if (/要不要|该不该|值不值得|适合.*吗|能不能够|可以.*吗|应不应该|去不去/u.test(text))
    return 'binary'
  if (/会不会|能不能|能否|会.*吗|能.*吗|顺利吗|成功吗|通过吗|考上|录取|怀孕|中标|拿到|实现|成不成/u.test(text))
    return 'outcome'
  if (scenarioId)
    return 'binary'
  return 'general'
}

function detectTopic(question: string): TopicSpec | undefined {
  const text = question.trim().toLowerCase()
  return topicSpecs.find(spec => spec.keywords.some(keyword => text.includes(keyword.toLowerCase())))
}

function getQuestionExcerpt(record: DivinationRecord) {
  const text = (record.guidedQuestion?.scenarioTitle || record.question).trim().replace(/[。！？!?]+$/u, '')
  return text.length > 26 ? `${text.slice(0, 26)}…` : text || '这件事'
}

function asSentence(value: string) {
  return value.replace(/[。；;]+$/u, '')
}

function buildTransitionFocus(record: DivinationRecord, changedDiagnosis: string) {
  const count = record.movingLines.length
  if (!count)
    return '本次六爻安静无动爻，短期内局势按本卦惯性运行，重点是顺着本卦抓手执行。'

  const lines = record.movingLines.join('、')
  if (count === 1) {
    const line = record.movingLines[0]
    return `第${line}爻独动：${linePositionStage[line]} 事态正由「${record.hexagram.name}」向「${record.changedHexagram.name}」演变——${asSentence(changedDiagnosis)}。`
  }
  if (count <= 3)
    return `第${lines}爻同动，局面进入中度变化期：当下看「${record.hexagram.name}」，后续将滑向「${record.changedHexagram.name}」——${asSentence(changedDiagnosis)}。`
  if (count < 6)
    return `第${lines}爻大动，旧局已难维持，接下来直接以变卦「${record.changedHexagram.name}」定调：${asSentence(changedDiagnosis)}。`
  return `六爻全动，旧局彻底翻篇；放下原先的预设，按变卦「${record.changedHexagram.name}」的新格局重新落子：${asSentence(changedDiagnosis)}。`
}

export function createInterpretation(record: DivinationRecord): DivinationInterpretation {
  const primaryProfile = getHexagramProfile(record.hexagram.number)
  const changedProfile = getHexagramProfile(record.changedHexagram.number)
  const mechanics = analyzeYijingMechanics(record, primaryProfile.bias)
  const mutualProfile = getHexagramProfile(mechanics.mutualHexagram.number)

  const source = zhouyiByNumber[record.hexagram.number]
  const intent = detectQuestionIntent(record.question, record.guidedQuestion?.scenarioId)
  const topic = detectTopic(record.question)
  const tone = mechanics.signal.tone

  // 若 4~6 爻大动，局势重心已移向变卦，主原型随之切换
  const activeProfile = mechanics.primaryRule.sourceHexagram === 'changed' ? changedProfile : primaryProfile
  const activeHexagramName = mechanics.primaryRule.sourceHexagram === 'changed'
    ? record.changedHexagram.name
    : record.hexagram.name

  const headline = intentMeta[intent].verdictByTone[tone]
  const domainLens = topic ? topic.lens[tone] : categoryFallbackLens[record.category][tone]
  const primaryFocus = mechanics.primaryRule.focusTexts[0]
  const excerpt = getQuestionExcerpt(record)

  // 一句话直答：具体问题 + 明确倾向 + 对应域犀利落点 + 主断依据
  const guided = record.guidedQuestion
  const guidedFirstAction = guided ? getScenarioActions(guided)[0] : ''
  const answer = guidedFirstAction
    ? `关于“${excerpt}”，当前思路偏向【${headline}】。${domainLens} 眼下最该先做：${asSentence(guidedFirstAction)}。`
    : `关于“${excerpt}”，当前思路偏向【${headline}】。${domainLens} 参考视角落在「${primaryFocus?.label || activeHexagramName}」，核心提示：${asSentence(activeProfile.diagnosis)}。`

  // 深度局势剖析：本卦原型 + 五行内外势差 + 互卦隐情
  const mutualInsight = `互卦为「${mechanics.mutualHexagram.name} · ${mutualProfile.archetype}」，暗线指向：${asSentence(mutualProfile.diagnosis)}。`
  const detail = `${activeProfile.diagnosis} 从内外卦象看，${mechanics.elementDynamics.summary} ${mutualInsight}`

  // 参考依据标签
  const basisParts = [
    `参考：${mechanics.primaryRule.ruleTitle}`,
    mechanics.elementDynamics.relationLabel,
    `互卦「${mechanics.mutualHexagram.name}」`,
  ]
  if (mechanics.signal.matchedMarkers.length)
    basisParts.push(`原文关键词：${mechanics.signal.matchedMarkers.slice(0, 2).join('/')}`)
  const basis = basisParts.join(' · ')

  // 3 条互不重复、结合具体问题与卦象的破局抓手
  const actions: Array<{ title: string, detail: string }> = []
  if (topic) {
    actions.push({ title: topic.actionTitle, detail: topic.actionDetail[tone] })
  }
  else if (guided) {
    const scenarioActions = getScenarioActions(guided)
    if (scenarioActions[0])
      actions.push({ title: '针对性第一步', detail: scenarioActions[0] })
  }

  actions.push({
    title: `${activeHexagramName} · 破局杠杆`,
    detail: activeProfile.leverage,
  })

  if (record.movingLines.length) {
    actions.push({
      title: `顺应变卦「${record.changedHexagram.name}」`,
      detail: changedProfile.leverage,
    })
  }
  else {
    actions.push({
      title: `处理暗线「${mechanics.mutualHexagram.name}」`,
      detail: mutualProfile.leverage,
    })
  }

  // 触发重新判断的观察信号（结合引导风险 + 动爻 + 暗坑）
  const watchFor: string[] = []
  const conditionLabels = guided?.conditionLabels
  if (conditionLabels?.risk)
    watchFor.push(`你最担心的「${conditionLabels.risk}」一旦出现苗头，立刻按止损线执行，别抱侥幸。`)
  if (mechanics.primaryRule.primaryLine) {
    const lineStageText = asSentence(linePositionStage[mechanics.primaryRule.primaryLine])
    watchFor.push(`盯紧第${mechanics.primaryRule.primaryLine}爻对应的现实节点（${lineStageText}），这里一动全局就会变向。`)
  }
  watchFor.push(`如果外部势头从「${mechanics.elementDynamics.upper.trait}」转向新局面，说明变卦「${record.changedHexagram.name}」已开始兑现。`)

  const movingLines = getMovingLineTexts(record.hexagram.number, record.movingLines).map(item => ({
    ...item,
    plain: linePositionStage[item.line],
  }))

  const questionSummary = guided?.text || record.question || '此刻所问'

  return {
    questionSummary,
    verdict: {
      tone,
      toneLabel: mechanics.signal.toneLabel,
      score: mechanics.signal.score,
      archetype: activeProfile.archetype,
      headline,
    },
    conclusion: {
      stance: `${record.hexagram.name} · ${activeProfile.archetype} · ${mechanics.signal.toneLabel}`,
      answer,
      detail,
      basis,
    },
    blindSpot: activeProfile.blindSpot,
    plainExplanation: detail,
    actions: actions.slice(0, 3),
    watchFor: watchFor.slice(0, 2),
    yijing: {
      mutualHexagram: mechanics.mutualHexagram,
      mutualArchetype: mutualProfile.archetype,
      mutualInsight,
      elementDynamics: mechanics.elementDynamics,
      primaryRule: mechanics.primaryRule,
    },
    evidence: {
      judgment: source?.gua_ci || '观其象，审其时。',
      image: source?.da_xiang || '',
      primaryMeaning: primaryProfile.diagnosis,
      movingLines,
      changedName: record.changedHexagram.name,
      changedMeaning: changedProfile.diagnosis,
      transitionFocus: buildTransitionFocus(record, changedProfile.diagnosis),
    },
  }
}
