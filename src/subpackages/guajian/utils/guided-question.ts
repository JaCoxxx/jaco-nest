import type { QuestionCategory } from './divination'

export interface ConditionOption {
  value: string
  label: string
}

export interface ConditionGroup {
  id: string
  title: string
  prefix: string
  options: ConditionOption[]
}

export interface GuidedScenario {
  id: string
  category: QuestionCategory
  title: string
  intro: string
  conditions: ConditionGroup[]
  baseActions: string[]
  riskActions: Record<string, string[]>
}

export interface GuidedQuestion {
  category: QuestionCategory
  scenarioId: string
  scenarioTitle: string
  conditionValues: Record<string, string>
  conditionLabels: Record<string, string>
  text: string
}

export interface QuickQuestion {
  id: string
  category: QuestionCategory
  scenarioId: string
  title: string
}

function situation(id: string, title: string, intro: string, category: QuestionCategory, conditions: ConditionGroup[], baseActions: string[], riskActions: Record<string, string[]> = {}): GuidedScenario {
  return {
    id,
    title,
    intro,
    category,
    conditions,
    baseActions,
    riskActions,
  }
}

const workStage: ConditionGroup = {
  id: 'stage',
  title: '当前阶段',
  prefix: '目前',
  options: [
    { value: 'exploring', label: '还在了解和比较' },
    { value: 'negotiating', label: '已经进入沟通或谈判' },
    { value: 'deadline', label: '需要尽快做出决定' },
  ],
}

const relationshipStage: ConditionGroup = {
  id: 'stage',
  title: '当前状态',
  prefix: '目前',
  options: [
    { value: 'unclear', label: '彼此想法还不明确' },
    { value: 'distant', label: '关系处在疏远或僵持中' },
    { value: 'turning', label: '正处在需要表态的节点' },
  ],
}

const scenarios: GuidedScenario[] = [
  situation('accept_opportunity', '是否接受一个新机会', '适合 offer、合作邀约、岗位机会等需要取舍的情况。', '工作', [
    workStage,
    { id: 'priority', title: '你更看重什么', prefix: '更看重', options: [{ value: 'income', label: '收益与回报' }, { value: 'growth', label: '发展与空间' }, { value: 'stability', label: '稳定与确定性' }] },
    { id: 'risk', title: '你最担心什么', prefix: '最担心', options: [{ value: 'business', label: '业务是否稳定' }, { value: 'terms', label: '承诺能否落实' }, { value: 'fit', label: '团队是否合适' }] },
  ], ['把收益、风险和退出成本分开看，不只比较一个亮点。', '在最终答复前，把最关键的条件问清并留下记录。', '保留现有选择，直到新条件足以支撑不可逆决定。'], {
    business: ['确认团队预算和业务持续性。', '了解核心客户或核心项目是否过度集中。'],
    terms: ['确认岗位职责、试用标准和关键承诺是否能写入正式约定。', '区分口头预期与已确认条件。'],
    fit: ['了解直接协作方式与决策链路。', '确认最初三个月的目标是否现实。'],
  }),
  situation('career_change', '当前是否适合换工作', '适合考虑离开现岗位、寻找新方向或调整职业路径。', '工作', [
    workStage,
    { id: 'reason', title: '促使你改变的原因', prefix: '改变的主要原因是', options: [{ value: 'growth', label: '成长停滞' }, { value: 'income', label: '回报不匹配' }, { value: 'pressure', label: '压力或消耗过大' }] },
    { id: 'risk', title: '最需要防范什么', prefix: '最需要防范', options: [{ value: 'gap', label: '空窗与现金流压力' }, { value: 'blind', label: '只因情绪做决定' }, { value: 'direction', label: '新方向并不清楚' }] },
  ], ['先写清楚离开的原因，以及新岗位必须满足的条件。', '在行动前确认自己的时间和现金流缓冲。', '用实际投递、访谈或调研验证新方向，而非只靠想象。'], {
    gap: ['估算可承受的空窗期和每月固定支出。', '把“先拿到机会”与“立即离职”拆成两步。'],
    blind: ['把近期情绪和长期职业问题分开记录。', '至少比较两个现实选项后再作决定。'],
    direction: ['选择一个可验证的方向，先完成一次真实沟通或投递。', '列出新方向需要补的能力和证明材料。'],
  }),
  situation('project_progress', '这件工作该推进还是暂缓', '适合项目、提案、任务或重要工作安排的推进判断。', '工作', [
    workStage,
    { id: 'blocker', title: '当前最大阻力', prefix: '最大的阻力是', options: [{ value: 'resource', label: '资源不足' }, { value: 'alignment', label: '目标不一致' }, { value: 'timing', label: '时机还不成熟' }] },
    { id: 'risk', title: '你最担心的结果', prefix: '最担心', options: [{ value: 'waste', label: '投入后没有结果' }, { value: 'conflict', label: '协作关系受损' }, { value: 'delay', label: '错过窗口' }] },
  ], ['先把目标、负责人和验收标准写成一页共识。', '优先验证最影响成败的阻力，而不是平均用力。', '为推进设定一个小范围、可回退的试点。'], {
    resource: ['明确缺的是人、预算、时间还是决策权限。', '先争取最关键的一个资源。'],
    alignment: ['分别确认各方希望得到什么，以及不能接受什么。', '把分歧落到具体范围和优先级。'],
    timing: ['列出现在不推进的代价和推进的前置条件。', '设定重新评估的明确时间点。'],
  }),

  situation('relationship_continue', '这段关系是否值得继续', '适合亲密关系、重要关系或长期相处的去留判断。', '感情', [
    relationshipStage,
    { id: 'priority', title: '你最在意什么', prefix: '最在意', options: [{ value: 'response', label: '是否有稳定回应' }, { value: 'trust', label: '信任能否恢复' }, { value: 'future', label: '未来是否一致' }] },
    { id: 'risk', title: '你最担心什么', prefix: '最担心', options: [{ value: 'one_side', label: '只有一方在付出' }, { value: 'hurt', label: '再次受到伤害' }, { value: 'unclear', label: '关系长期不清不楚' }] },
  ], ['先看双方是否都愿意投入，而不是只看一时情绪。', '把希望对方改变的事说成可观察的具体行为。', '给关系一个可复盘的时间点，再决定是否继续投入。'], {
    one_side: ['确认对方是否愿意承担相应的行动，而非只给安慰。', '停止用单方面加码换取确定感。'],
    hurt: ['先明确哪些行为会再次伤害你，以及你的边界。', '不在情绪高点作出不可逆承诺。'],
    unclear: ['直接确认双方对关系的定义和下一步预期。', '为长期没有回应设定退出条件。'],
  }),
  situation('contact_or_wait', '现在该主动联系还是等待', '适合犹豫要不要发消息、约见或再次表达的情况。', '感情', [
    relationshipStage,
    { id: 'signal', title: '目前的互动信号', prefix: '互动上', options: [{ value: 'positive', label: '仍有正常回应' }, { value: 'mixed', label: '回应忽冷忽热' }, { value: 'silent', label: '已经长期沉默' }] },
    { id: 'risk', title: '你最担心什么', prefix: '最担心', options: [{ value: 'pressure', label: '给对方压力' }, { value: 'regret', label: '错过表达时机' }, { value: 'repeat', label: '重复过去的拉扯' }] },
  ], ['先明确这次联系的目的，只表达一件具体的事。', '发出一次清晰、尊重边界的信息后，给对方回应空间。', '不要通过频繁试探换取安全感。'], {
    pressure: ['把信息控制在一次、简短且可拒绝的邀请或说明。', '避免要求对方立刻表态。'],
    regret: ['把想表达的重点写下来，删除指责和猜测后再发送。', '选择一个不打扰对方的时间表达。'],
    repeat: ['先复盘过去失衡的触发点。', '本次联系只做一次明确尝试，不开启循环拉扯。'],
  }),
  situation('communication_or_wait', '这段关系更需要沟通还是等待', '适合矛盾、误会或情绪未平时的节奏判断。', '感情', [
    relationshipStage,
    { id: 'emotion', title: '双方情绪状态', prefix: '目前情绪', options: [{ value: 'calm', label: '已经相对平静' }, { value: 'heated', label: '仍然很激烈' }, { value: 'avoid', label: '在回避彼此' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'misunderstanding', label: '误会越来越深' }, { value: 'fight', label: '沟通变成争吵' }, { value: 'distance', label: '沉默拉开距离' }] },
  ], ['先确定沟通是为理解问题，不是为了立即分出对错。', '情绪仍高时先暂停，约定一个可以好好说话的时间。', '沟通时只讨论一个具体事件和一个可执行请求。'], {
    misunderstanding: ['先复述自己理解到的对方意思，确认后再表达立场。', '用事实替代猜测。'],
    fight: ['提前约定暂停信号，情绪过高就结束当次沟通。', '避免翻旧账和人格判断。'],
    distance: ['先发出低压力的连接信号。', '约定一次有边界的交流，而不是无限等待。'],
  }),

  situation('planned_expense', '这笔支出是否应该安排', '适合购买、投入、订阅或较大金额支出的取舍。', '财务', [
    { id: 'stage', title: '支出的紧迫程度', prefix: '这笔支出', options: [{ value: 'necessary', label: '是明确必要的' }, { value: 'optional', label: '可以延后' }, { value: 'urgent', label: '必须很快决定' }] },
    { id: 'priority', title: '支出带来的价值', prefix: '它主要带来', options: [{ value: 'need', label: '实际需要' }, { value: 'growth', label: '能力或效率提升' }, { value: 'pleasure', label: '体验与满足' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'cashflow', label: '影响现金流' }, { value: 'regret', label: '买后后悔' }, { value: 'hidden', label: '后续成本超预期' }] },
  ], ['把一次性价格、持续成本和替代方案放在一起比较。', '先确认这笔支出不会挤压必要储备。', '给可延后的消费设置一个冷静期。'], {
    cashflow: ['先核对本月固定支出和紧急储备。', '为这笔支出设上限，不用未来收入填补缺口。'],
    regret: ['等待一个冷静期后，再问自己是否仍愿意购买。', '先试用、租用或找低成本替代方案。'],
    hidden: ['列出维护、续费、配件和时间成本。', '确认总成本后再比较。'],
  }),
  situation('cashflow_or_opportunity', '先稳住现金流还是寻找新机会', '适合收入不稳、资源有限时的优先级判断。', '财务', [
    { id: 'stage', title: '当前资金状态', prefix: '目前', options: [{ value: 'tight', label: '现金流偏紧' }, { value: 'balanced', label: '基本稳定' }, { value: 'buffered', label: '有一定缓冲' }] },
    { id: 'priority', title: '新机会的性质', prefix: '新机会', options: [{ value: 'clear', label: '回报和成本较清晰' }, { value: 'unclear', label: '回报还不明确' }, { value: 'long', label: '需要长期投入' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'loss', label: '承担不了损失' }, { value: 'miss', label: '错过机会' }, { value: 'debt', label: '增加负债压力' }] },
  ], ['先把生存性现金流和增长性投入分成两个账户看。', '在缓冲不足时，优先控制不可承受的下行风险。', '机会可以先低成本验证，避免一次性压注。'], {
    loss: ['明确自己能承受的最大损失。', '先做最小投入验证。'],
    miss: ['把机会拆成可先占位、后投入的步骤。', '确认真正的截止时间，而非被制造的紧迫感。'],
    debt: ['不以高成本负债覆盖不确定投入。', '先制定还款与退出方案。'],
  }),
  situation('resource_adjustment', '当前更适合积累还是调整资源', '适合储蓄、投入、技能建设或资源配置判断。', '财务', [
    { id: 'stage', title: '当前资源状态', prefix: '目前资源', options: [{ value: 'scattered', label: '比较分散' }, { value: 'stable', label: '已经相对稳定' }, { value: 'limited', label: '仍然有限' }] },
    { id: 'priority', title: '你更想解决什么', prefix: '更想解决', options: [{ value: 'security', label: '安全感' }, { value: 'growth', label: '增长空间' }, { value: 'efficiency', label: '使用效率' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'overreach', label: '投入过度' }, { value: 'idle', label: '资源闲置' }, { value: 'complex', label: '选择太复杂' }] },
  ], ['先保留必要缓冲，再讨论优化配置。', '把资源集中到最能验证价值的一两件事上。', '设置复盘周期，避免频繁追逐短期变化。'], {
    overreach: ['设定投入比例上限。', '不要把短期收益预期当成确定收入。'],
    idle: ['列出长期没有发挥价值的资源。', '优先处理一项最容易盘活的资源。'],
    complex: ['先用简单、透明、可理解的方案。', '减少同时变化的变量。'],
  }),

  situation('study_direction', '学习方向是否需要调整', '适合课程、技能、专业或学习路径的取舍。', '学业', [
    { id: 'stage', title: '当前学习状态', prefix: '目前', options: [{ value: 'starting', label: '刚开始探索' }, { value: 'stuck', label: '投入后遇到瓶颈' }, { value: 'choosing', label: '正在多个方向间选择' }] },
    { id: 'priority', title: '你最看重什么', prefix: '最看重', options: [{ value: 'interest', label: '兴趣与长期投入' }, { value: 'goal', label: '明确结果与用途' }, { value: 'foundation', label: '基础是否扎实' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'waste', label: '投入没有回报' }, { value: 'difficulty', label: '难度跟不上' }, { value: 'drift', label: '方向越来越散' }] },
  ], ['用一个小作品或一次真实任务验证方向，而不是只靠想象。', '保留已积累的基础，避免每次焦虑就完全推倒重来。', '明确下一阶段只验证一个问题。'], {
    waste: ['为当前方向设一个最小成果目标。', '到复盘点后再决定加码或调整。'],
    difficulty: ['找出具体卡点是知识、方法还是练习量。', '先补最影响后续的一块基础。'],
    drift: ['停止同时开启过多新方向。', '写下当前方向的排除条件。'],
  }),
  situation('exam_preparation', '考试前应重点补哪一部分', '适合考试、面试、答辩等有明确期限的准备。', '学业', [
    { id: 'stage', title: '距离节点的时间', prefix: '目前', options: [{ value: 'short', label: '时间已经很紧' }, { value: 'medium', label: '还有一段准备期' }, { value: 'long', label: '可以长期规划' }] },
    { id: 'priority', title: '当前最薄弱的部分', prefix: '最薄弱的是', options: [{ value: 'foundation', label: '基础知识' }, { value: 'practice', label: '题型或实战' }, { value: 'rhythm', label: '复习节奏' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'panic', label: '临近节点慌乱' }, { value: 'coverage', label: '复习不全' }, { value: 'output', label: '会但发挥不出' }] },
  ], ['先按分值、薄弱程度和可提升速度排优先级。', '每天保留一次限时输出或模拟。', '复盘错题和表达问题，不只延长学习时间。'], {
    panic: ['把任务拆到每天可完成的份额。', '减少临时新增的资料和计划。'],
    coverage: ['先覆盖高频、基础和必考内容。', '用清单确认而不是凭感觉判断进度。'],
    output: ['增加限时练习和口头复述。', '提前模拟真实环境。'],
  }),
  situation('learning_routine', '如何恢复稳定学习节奏', '适合拖延、中断或长期难以持续的学习状态。', '学业', [
    { id: 'stage', title: '中断的主要原因', prefix: '中断主要因为', options: [{ value: 'energy', label: '精力不足' }, { value: 'method', label: '方法不清楚' }, { value: 'distraction', label: '容易分心' }] },
    { id: 'priority', title: '你希望先改善什么', prefix: '希望先改善', options: [{ value: 'start', label: '开始行动' }, { value: 'duration', label: '持续时间' }, { value: 'quality', label: '学习质量' }] },
    { id: 'risk', title: '最容易发生什么', prefix: '最容易', options: [{ value: 'overplan', label: '计划过满后放弃' }, { value: 'interrupt', label: '被临时事项打断' }, { value: 'alone', label: '缺少反馈' }] },
  ], ['先恢复一个固定、足够小的学习时段。', '把开始动作降到五分钟内可以完成。', '每周只调整一个变量，并记录实际完成情况。'], {
    overplan: ['把计划减半，只保留最重要的一项。', '连续完成比单日强度更重要。'],
    interrupt: ['预留缓冲时段，不把每天排满。', '提前定义被打断后的最小补救动作。'],
    alone: ['找一次公开反馈、同伴检查或作品输出。', '用可见成果替代只看学习时长。'],
  }),

  situation('repair_misunderstanding', '这次误会该由我先开口吗', '适合误会、冲突或关系冷却后的第一步判断。', '人际', [
    relationshipStage,
    { id: 'fact', title: '目前最缺少什么', prefix: '目前最缺少', options: [{ value: 'fact', label: '事实确认' }, { value: 'emotion', label: '情绪缓和' }, { value: 'intention', label: '彼此意图说明' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'blame', label: '被误解为认错' }, { value: 'worse', label: '越说越糟' }, { value: 'distance', label: '关系继续疏远' }] },
  ], ['如果要先开口，只表达澄清意愿，不急着判对错。', '先谈一个可核对的具体事件。', '给对方回应空间，避免追问和逼迫。'], {
    blame: ['把“澄清”与“承担全部责任”区分开。', '使用事实和感受表达，不替对方下结论。'],
    worse: ['提前写下想说的话，删除指责性表达。', '选择私密且时间充足的场景。'],
    distance: ['发出一次低压力的联系。', '若对方暂不回应，约定一个合理的等待边界。'],
  }),
  situation('collaboration', '应该如何处理这段合作关系', '适合合作分工、继续协作或是否退出的判断。', '人际', [
    { id: 'stage', title: '合作当前状态', prefix: '目前合作', options: [{ value: 'starting', label: '刚开始磨合' }, { value: 'stuck', label: '已经卡在分歧中' }, { value: 'ending', label: '接近继续或结束的节点' }] },
    { id: 'priority', title: '最核心的问题', prefix: '最核心的问题是', options: [{ value: 'goal', label: '目标不一致' }, { value: 'role', label: '分工不清' }, { value: 'trust', label: '信任不足' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'conflict', label: '关系彻底破裂' }, { value: 'delay', label: '事情持续拖延' }, { value: 'burden', label: '责任被单方承担' }] },
  ], ['先把共同目标、分工和决策方式写下来。', '把关系问题和任务问题分开处理。', '为继续协作设置一个短周期复盘点。'], {
    conflict: ['先从共同目标和可验证事实开始谈。', '避免在公开场合处理核心分歧。'],
    delay: ['明确每项任务的负责人和截止时间。', '先解决最阻塞的一件事。'],
    burden: ['列出已经承担和应当承担的责任。', '在继续投入前确认对等的承诺。'],
  }),
  situation('boundary', '该坚持边界还是主动让一步', '适合人际压力、请求、冲突中的边界取舍。', '人际', [
    relationshipStage,
    { id: 'priority', title: '你最想保护什么', prefix: '最想保护', options: [{ value: 'time', label: '时间和精力' }, { value: 'respect', label: '尊重和原则' }, { value: 'relationship', label: '关系的可持续性' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'hurt', label: '伤害关系' }, { value: 'lose', label: '失去自己的底线' }, { value: 'repeat', label: '对方反复越界' }] },
  ], ['先定义什么是可以协商的，什么是不能接受的。', '让步时给出明确范围和截止点。', '边界应通过可执行的行动表达，而不只靠情绪反应。'], {
    hurt: ['用“我能做到什么”代替指责对方。', '保留尊重，但不承诺超出承受范围的事。'],
    lose: ['写下这次让步会带来的长期代价。', '先守住最核心的一条底线。'],
    repeat: ['说明下一次发生时你会采取的具体行动。', '不要用反复解释替代边界执行。'],
  }),

  situation('family_plan', '这项家庭计划现在适合推进吗', '适合备孕、置业、装修、搬家或家庭大事的节奏判断。', '家庭', [
    { id: 'stage', title: '当前准备程度', prefix: '目前', options: [{ value: 'early', label: '刚有想法' }, { value: 'preparing', label: '正在准备条件' }, { value: 'ready', label: '基本准备就绪' }] },
    { id: 'priority', title: '最看重的条件', prefix: '最看重', options: [{ value: 'consensus', label: '家人意见一致' }, { value: 'resource', label: '精力与财务缓冲' }, { value: 'timing', label: '生活节奏稳定' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'pressure', label: '压力超出承受' }, { value: 'disagree', label: '家人步调不一' }, { value: 'unexpected', label: '临时变数太多' }] },
  ], ['先把身心状态、预算和时间精力这三项现实条件过一遍。', '把彼此的期待和分工提前说透，避免事后互相埋怨。', '顺其自然地推进，不把短期节点变成焦虑源。'], {
    pressure: ['先预留好精力与财务缓冲，不把弦绷得太紧。', '把大计划拆成可从容完成的小阶段。'],
    disagree: ['先听完家人的真实顾虑，再寻找共同能接受的节奏。', '重要决定尽量达成基本共识后再启动。'],
    unexpected: ['提前备好一两个应对方案，减少临时波动带来的慌乱。', '把可控的准备工作先做好，其余交给时间。'],
  }),
  situation('family_harmony', '如何缓和眼下的家庭分歧', '适合伴侣、父母或家人之间的相处与沟通判断。', '家庭', [
    relationshipStage,
    { id: 'priority', title: '最想解决什么', prefix: '最想解决', options: [{ value: 'communication', label: '沟通顺畅' }, { value: 'division', label: '分工公平' }, { value: 'boundary', label: '各自空间' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'cold', label: '冷战消耗' }, { value: 'escalate', label: '情绪升级' }, { value: 'repeat', label: '老问题反复' }] },
  ], ['先处理情绪再谈对错，不在疲惫或气头上做结论。', '把抽象的不满说成一件具体的日常安排。', '尊重彼此的不同习惯，在关键底线上达成一致即可。'], {
    cold: ['先用一个温和、不带指责的日常互动打破僵局。', '约定一个双方都放松的时间好好聊一次。'],
    escalate: ['感觉语气变冲时先暂停十分钟，避免说出伤人的话。', '只讨论眼前这一件事，不翻旧账。'],
    repeat: ['把容易起摩擦的家务或规则写成简单约定。', '每过几周轻松复盘一次，及时微调。'],
  }),

  situation('health_recovery', '近期身心状态该如何调理节奏', '适合疲惫、失眠、压力大或恢复期的生活节奏安排。', '健康', [
    { id: 'stage', title: '当前状态', prefix: '目前感觉', options: [{ value: 'tired', label: '长期疲惫消耗' }, { value: 'anxious', label: '睡眠或情绪不稳' }, { value: 'recovering', label: '正在恢复调养' }] },
    { id: 'priority', title: '最需要改善什么', prefix: '最需要', options: [{ value: 'sleep', label: '规律作息与睡眠' }, { value: 'exercise', label: '温和运动恢复' }, { value: 'check', label: '做一次专业检查' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'ignore', label: '拖着不处理变重' }, { value: 'overdo', label: '急于求成反消耗' }, { value: 'recurring', label: '好转后又反复' }] },
  ], ['先把作息、饮食和喝水这些基础节律稳住，不靠硬扛。', '身体已有明显不适信号时，优先咨询专业医生而非自行猜测。', '每天只坚持一件最小、最容易做到的恢复习惯。'], {
    ignore: ['把一直拖着的体检或复查先约上时间。', '用一周记录睡眠与体感变化，方便准确判断。'],
    overdo: ['给身体留出恢复期，避免突然高强度透支。', '把非紧急事项先往后放一放。'],
    recurring: ['找出最容易触发透支的场景（熬夜、情绪压力等）并设上限。', '状态好转后也保持两周以上的平稳巩固。'],
  }),

  situation('travel_plan', '这次出行或变动是否适合按计划走', '适合旅行、出差、返乡、搬家等行程安排判断。', '出行', [
    { id: 'stage', title: '行程准备状态', prefix: '目前行程', options: [{ value: 'planning', label: '还在规划阶段' }, { value: 'booked', label: '已基本定好' }, { value: 'urgent', label: '临近出发有变数' }] },
    { id: 'priority', title: '最看重什么', prefix: '最看重', options: [{ value: 'smooth', label: '顺利省心' }, { value: 'budget', label: '时间与成本可控' }, { value: 'flexible', label: '能随时调整' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'delay', label: '天气或交通延误' }, { value: 'exhausted', label: '行程太赶太累' }, { value: 'omission', label: '遗漏关键事项' }] },
  ], ['提前核对天气、交通衔接和关键证件/预约，减少临场变数。', '每天行程留出弹性缓冲，不要把时间表排得严丝合缝。', '为关键节点准备一个可随时切换的备选方案。'], {
    delay: ['关注出发前 24 小时的天气与班次动态，留足换乘余量。', '重要安排尽量避开极端时间衔接。'],
    exhausted: ['砍掉一两项非必要打卡点，把精力留给最想体验的部分。', '出发前一晚保证充足睡眠。'],
    omission: ['列一张简短的出行必带与待办清单，逐项打勾确认。', '提前把关键订单和联系方式存好离线备份。'],
  }),

  situation('act_or_wait', '现在该行动还是再观察', '适合尚未归类的推进、等待与节奏判断。', '其他', [
    { id: 'stage', title: '当前信息状态', prefix: '目前信息', options: [{ value: 'clear', label: '已经比较清楚' }, { value: 'partial', label: '还缺关键确认' }, { value: 'confused', label: '线索很多但很混乱' }] },
    { id: 'priority', title: '这一步的性质', prefix: '这一步', options: [{ value: 'reversible', label: '可以随时调整' }, { value: 'irreversible', label: '很难撤回' }, { value: 'small', label: '只是小范围尝试' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'mistake', label: '判断失误' }, { value: 'miss', label: '错过时机' }, { value: 'cost', label: '付出代价过大' }] },
  ], ['把“先试一步”和“最终承诺”拆开。', '优先补足最影响结果的一个关键信息。', '给等待或行动都设一个重新评估的节点。'], {
    mistake: ['先做低成本、可回退的验证。', '不要在信息最少时下注最大。'],
    miss: ['确认真实截止时间和错过成本。', '先采取能保留机会的小行动。'],
    cost: ['写下最坏结果和可承受边界。', '降低单次投入。'],
  }),
  situation('compare_options', '两个选择该如何取舍', '适合 A/B 选择、路径比较和优先级判断。', '其他', [
    { id: 'stage', title: '选择当前状态', prefix: '目前', options: [{ value: 'early', label: '刚开始比较' }, { value: 'stuck', label: '已经犹豫很久' }, { value: 'deadline', label: '很快必须决定' }] },
    { id: 'priority', title: '你最看重什么', prefix: '最看重', options: [{ value: 'return', label: '长期回报' }, { value: 'stability', label: '确定性' }, { value: 'freedom', label: '选择空间' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'regret', label: '选错后后悔' }, { value: 'pressure', label: '外界压力干扰' }, { value: 'unknown', label: '信息不对称' }] },
  ], ['把两个选择放在同一组标准下比较。', '区分自己真正重视的目标和外界期待。', '先验证差异最大的那一项，而不是反复想象。'], {
    regret: ['写下每个选择最坏的可接受结果。', '不要追求零后悔，追求可承担。'],
    pressure: ['暂时隔离最强的外部意见，再写下自己的排序。', '找可信的人讨论事实，不替你作决定。'],
    unknown: ['列出每个选项还缺的两项关键信息。', '在决定前完成一次真实验证。'],
  }),
  situation('information_gap', '这个决定还缺少什么关键信息', '适合不知道该从哪里开始梳理的情况。', '其他', [
    { id: 'stage', title: '当前判断感受', prefix: '目前觉得', options: [{ value: 'unclear', label: '看不清重点' }, { value: 'conflict', label: '信息互相矛盾' }, { value: 'pressure', label: '时间压力很大' }] },
    { id: 'priority', title: '决定的影响范围', prefix: '这个决定', options: [{ value: 'small', label: '影响有限' }, { value: 'medium', label: '会影响一段时间' }, { value: 'large', label: '很难撤回' }] },
    { id: 'risk', title: '最担心什么', prefix: '最担心', options: [{ value: 'blind', label: '遗漏核心风险' }, { value: 'bias', label: '被主观愿望带偏' }, { value: 'delay', label: '一直无法决定' }] },
  ], ['先写下已知事实、推测和完全未知的事。', '优先确认一旦判断错误代价最大的变量。', '信息足够后设定决定期限，避免无限搜集。'], {
    blind: ['请一个与结果没有直接利益关系的人检查清单。', '从最坏结果倒推需要确认什么。'],
    bias: ['把支持和反对自己的证据各列三条。', '区分愿望、担心与事实。'],
    delay: ['给信息收集设置上限和截止点。', '到期后基于已有证据做可回退的下一步。'],
  }),
]

export const guidedCategories: QuestionCategory[] = ['感情', '工作', '财务', '学业', '人际', '家庭', '健康', '出行', '其他']

// 快捷问题只负责让用户快速落到合适的场景；同一场景可有不同的自然问法，共用一套条件与行动规则。
const quickQuestions: QuickQuestion[] = [
  { id: 'work-offer', category: '工作', scenarioId: 'accept_opportunity', title: '接受这个新机会前，我最该考虑什么' },
  { id: 'work-offer-timing', category: '工作', scenarioId: 'accept_opportunity', title: '眼前的机会，需要先确认什么' },
  { id: 'work-change', category: '工作', scenarioId: 'career_change', title: '现在是否适合开始准备换工作' },
  { id: 'work-leave', category: '工作', scenarioId: 'career_change', title: '我该离开当前岗位吗' },
  { id: 'work-project', category: '工作', scenarioId: 'project_progress', title: '这件事该推进还是暂缓' },
  { id: 'work-new-project', category: '工作', scenarioId: 'project_progress', title: '现在是否适合开始新项目' },

  { id: 'love-continue', category: '感情', scenarioId: 'relationship_continue', title: '这段关系是否值得继续' },
  { id: 'love-future', category: '感情', scenarioId: 'relationship_continue', title: '我们是否还有继续投入的必要' },
  { id: 'love-contact', category: '感情', scenarioId: 'contact_or_wait', title: '我应该主动联系对方吗' },
  { id: 'love-message', category: '感情', scenarioId: 'contact_or_wait', title: '这次是否适合表达我的想法' },
  { id: 'love-talk', category: '感情', scenarioId: 'communication_or_wait', title: '现在更需要沟通还是等待' },
  { id: 'love-space', category: '感情', scenarioId: 'communication_or_wait', title: '我们是否应该先给彼此一点空间' },

  { id: 'money-expense', category: '财务', scenarioId: 'planned_expense', title: '近期这笔支出是否应该安排' },
  { id: 'money-buy', category: '财务', scenarioId: 'planned_expense', title: '这件东西现在值得买吗' },
  { id: 'money-cashflow', category: '财务', scenarioId: 'cashflow_or_opportunity', title: '先稳住现金流还是寻找新机会' },
  { id: 'money-invest', category: '财务', scenarioId: 'cashflow_or_opportunity', title: '现在是否适合为机会投入资源' },
  { id: 'money-accumulate', category: '财务', scenarioId: 'resource_adjustment', title: '当前更适合积累还是调整资源' },
  { id: 'money-plan', category: '财务', scenarioId: 'resource_adjustment', title: '我该如何重新安排手上的资源' },

  { id: 'study-direction', category: '学业', scenarioId: 'study_direction', title: '我现在的学习方向需要调整吗' },
  { id: 'study-choice', category: '学业', scenarioId: 'study_direction', title: '这个方向还值得继续投入吗' },
  { id: 'study-exam', category: '学业', scenarioId: 'exam_preparation', title: '考试前应重点补哪一部分' },
  { id: 'study-output', category: '学业', scenarioId: 'exam_preparation', title: '如何让准备真正转化为成绩' },
  { id: 'study-routine', category: '学业', scenarioId: 'learning_routine', title: '我该如何恢复稳定学习节奏' },
  { id: 'study-focus', category: '学业', scenarioId: 'learning_routine', title: '怎样才能不再总是拖延学习' },

  { id: 'social-misunderstanding', category: '人际', scenarioId: 'repair_misunderstanding', title: '这次误会该由我先开口吗' },
  { id: 'social-clarify', category: '人际', scenarioId: 'repair_misunderstanding', title: '我该怎样澄清这件事' },
  { id: 'social-collaboration', category: '人际', scenarioId: 'collaboration', title: '我应该如何处理这段合作关系' },
  { id: 'social-continue', category: '人际', scenarioId: 'collaboration', title: '这段合作还要不要继续' },
  { id: 'social-boundary', category: '人际', scenarioId: 'boundary', title: '该坚持边界还是主动让一步' },
  { id: 'social-say-no', category: '人际', scenarioId: 'boundary', title: '这次我应该拒绝对方吗' },

  { id: 'family-plan', category: '家庭', scenarioId: 'family_plan', title: '近期这项家庭计划适合推进吗' },
  { id: 'family-timing', category: '家庭', scenarioId: 'family_plan', title: '家庭方面现在更适合稳一稳还是往前走' },
  { id: 'family-harmony', category: '家庭', scenarioId: 'family_harmony', title: '眼下的家庭分歧该如何缓和' },
  { id: 'family-talk', category: '家庭', scenarioId: 'family_harmony', title: '这件事该怎么和家人沟通更合适' },

  { id: 'health-rhythm', category: '健康', scenarioId: 'health_recovery', title: '近期身心状态该如何调理恢复' },
  { id: 'health-check', category: '健康', scenarioId: 'health_recovery', title: '最近感觉消耗很大，最该先调整什么' },
  { id: 'health-habit', category: '健康', scenarioId: 'health_recovery', title: '如何把作息和精力慢慢拉回正轨' },

  { id: 'travel-go', category: '出行', scenarioId: 'travel_plan', title: '这次出行计划还有哪些细节与风险需要提前核对' },
  { id: 'travel-move', category: '出行', scenarioId: 'travel_plan', title: '这次行程或搬迁适合按原计划走吗' },
  { id: 'travel-backup', category: '出行', scenarioId: 'travel_plan', title: '出发前最需要提前确认哪件事' },

  { id: 'other-act', category: '其他', scenarioId: 'act_or_wait', title: '我现在该行动还是再观察一段时间' },
  { id: 'other-start', category: '其他', scenarioId: 'act_or_wait', title: '眼下是否适合先走出第一步' },
  { id: 'other-compare', category: '其他', scenarioId: 'compare_options', title: '两个选择该如何取舍' },
  { id: 'other-priority', category: '其他', scenarioId: 'compare_options', title: '目前最该优先处理哪一边' },
  { id: 'other-information', category: '其他', scenarioId: 'information_gap', title: '这个决定还缺少什么关键信息' },
  { id: 'other-risk', category: '其他', scenarioId: 'information_gap', title: '我现在最容易忽略什么风险' },
]

export function getScenarios(category: QuestionCategory) {
  return scenarios.filter(item => item.category === category)
}

export function getQuickQuestions(category: QuestionCategory) {
  return quickQuestions.filter(item => item.category === category)
}

export function getScenario(id: string) {
  return scenarios.find(item => item.id === id)
}

export function buildGuidedQuestion(scenario: GuidedScenario, values: Record<string, string>, questionTitle = scenario.title): GuidedQuestion {
  const conditionLabels: Record<string, string> = {}
  for (const condition of scenario.conditions) {
    const selected = condition.options.find(item => item.value === values[condition.id])
    if (selected)
      conditionLabels[condition.id] = selected.label
  }
  const clauses = scenario.conditions.filter(condition => conditionLabels[condition.id]).map(condition => `${condition.prefix}${conditionLabels[condition.id]}`)
  return {
    category: scenario.category,
    scenarioId: scenario.id,
    scenarioTitle: questionTitle,
    conditionValues: { ...values },
    conditionLabels,
    text: clauses.length ? `我想了解“${questionTitle}”。${clauses.join('，')}。` : `我想了解“${questionTitle}”。`,
  }
}

export function getScenarioActions(question: GuidedQuestion): string[] {
  const scenario = getScenario(question.scenarioId)
  if (!scenario)
    return []
  const risk = question.conditionValues.risk
  const riskActions = risk ? scenario.riskActions[risk] || [] : []
  // 风险相关建议优先进入首屏行动列表，避免被通用建议挤掉。
  return [...riskActions, ...scenario.baseActions].slice(0, 4)
}
