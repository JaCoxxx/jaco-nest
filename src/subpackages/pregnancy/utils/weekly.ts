interface Bilingual {
  zh: string
  en: string
}

export interface WeeklyGuide {
  week: number
  milestone: Bilingual
  fruit: Bilingual
  tips: Bilingual[]
}

export interface LocalizedWeeklyGuide {
  week: number
  milestone: string
  fruit: string
  tips: string[]
}

/**
 * 孕 1–40 周逐周指南（参考孕期科普清单并做温和科学润色，中英文双语）
 */
export const WEEKLY_GUIDES: WeeklyGuide[] = [
  {
    week: 1,
    milestone: { zh: '从末次月经首日算起，身体正在为受孕做准备', en: 'Counted from the first day of your last period; your body is preparing for conception' },
    fruit: { zh: '备孕准备期', en: 'Preparing' },
    tips: [
      { zh: '保持每天至少 1–1.5L 饮水，规律作息', en: 'Stay hydrated (1–1.5 L/day) and keep a regular sleep schedule' },
      { zh: '提前每日补充叶酸 0.4–0.8mg，戒烟戒酒', en: 'Start daily folic acid (0.4–0.8 mg); avoid smoking and alcohol' },
      { zh: '经期结束后保持适度运动，放松心情', en: 'Do gentle exercise after your period and stay relaxed' },
    ],
  },
  {
    week: 2,
    milestone: { zh: '卵泡发育并迎来排卵期，受孕窗口打开', en: 'Ovulation occurs and the fertile window opens' },
    fruit: { zh: '卵泡成熟中', en: 'Ovulation' },
    tips: [
      { zh: '留意排卵期信号，合理安排备孕节奏', en: 'Watch for ovulation signs and plan timing calmly' },
      { zh: '均衡摄入优质蛋白、豆制品与新鲜蔬果', en: 'Eat balanced meals with protein, legumes, and fresh produce' },
      { zh: '避免接触放射线、有害化学品及擅自用药', en: 'Avoid radiation, harsh chemicals, and unprescribed medications' },
    ],
  },
  {
    week: 3,
    milestone: { zh: '精卵结合形成受精卵，开始细胞分裂', en: 'Fertilization happens and rapid cell division begins' },
    fruit: { zh: '针尖大小', en: 'Pinhead' },
    tips: [
      { zh: '远离烟酒，不吃生食与生鱼片', en: 'Avoid smoking, alcohol, and raw foods such as sashimi' },
      { zh: '不泡高温温泉或蒸桑拿，避免剧烈运动', en: 'Skip hot tubs, saunas, and high-intensity workouts' },
      { zh: '继续补充叶酸；家里有宠物注意做好驱虫与卫生', en: 'Keep taking folic acid; maintain pet hygiene and deworming' },
    ],
  },
  {
    week: 4,
    milestone: { zh: '受精卵开始着床，部分人可测出早孕阳性', en: 'The blastocyst implants; home tests may start turning positive' },
    fruit: { zh: '罂粟籽', en: 'Poppy seed' },
    tips: [
      { zh: '用早孕试纸验孕，必要时到医院抽血确认怀孕', en: 'Take a home test and confirm with a blood test if needed' },
      { zh: '不擅自吃药、不做 CT/X 光、不烫发染发', en: 'Avoid unprescribed drugs, CT/X-rays, perms, and hair dye' },
      { zh: '规律作息不熬夜，尽量避开人群密集场所', en: 'Keep regular hours and avoid crowded places when possible' },
    ],
  },
  {
    week: 5,
    milestone: { zh: '胚胎与胎盘雏形开始发育，神经管形成中', en: 'The embryo and early placenta form; the neural tube develops' },
    fruit: { zh: '芝麻粒', en: 'Sesame seed' },
    tips: [
      { zh: '按需抽血查 HCG 与孕酮变化情况', en: 'Check blood HCG and progesterone trends if advised' },
      { zh: '避免大幅度弯腰、搬重物及重体力劳动', en: 'Avoid heavy lifting and strenuous bending' },
      { zh: '可能出现嗜睡和轻度恶心，饮食清淡、多休息', en: 'Drowsiness and mild nausea may start; rest and eat lightly' },
    ],
  },
  {
    week: 6,
    milestone: { zh: '原始心管开始搏动，心脏与大脑加速发育', en: 'The primitive heart tube begins beating; heart and brain grow quickly' },
    fruit: { zh: '扁豆粒', en: 'Lentil' },
    tips: [
      { zh: '预约 B 超确认宫内妊娠及胎心胎芽', en: 'Schedule an ultrasound to confirm intrauterine pregnancy and heartbeat' },
      { zh: '孕吐明显可少量多餐，备苏打饼干或柠檬水缓解', en: 'Ease nausea with small frequent meals, crackers, or lemon water' },
      { zh: '更换软毛牙刷与防滑拖鞋，预防牙龈出血与滑倒', en: 'Switch to a soft toothbrush and non-slip slippers' },
    ],
  },
  {
    week: 7,
    milestone: { zh: '心脏结构继续完善，四肢芽基出现', en: 'Heart chambers keep developing and limb buds appear' },
    fruit: { zh: '蓝莓', en: 'Blueberry' },
    tips: [
      { zh: '孕早期注意休息，必要时遵医嘱避免同房', en: 'Prioritize rest and follow your doctor’s advice on intimacy' },
      { zh: '尿频属于正常现象，不要憋尿以防感染', en: 'Frequent urination is normal; avoid holding it in' },
      { zh: '选择宽松舒适的衣物，洗澡水温不宜过高', en: 'Wear loose clothing and keep bath water lukewarm' },
    ],
  },
  {
    week: 8,
    milestone: { zh: '大脑迅速发育，B 超通常可见明显胎心搏动', en: 'The brain grows rapidly; a steady heartbeat is visible on ultrasound' },
    fruit: { zh: '树莓', en: 'Raspberry' },
    tips: [
      { zh: '若尚未做 B 超，本周可确认胎心搏动', en: 'Confirm the heartbeat via ultrasound if not done yet' },
      { zh: '孕反严重不强迫进食，能吃什么就先少量吃', en: 'Don’t force food during heavy nausea; eat what stays down' },
      { zh: '了解医院建档流程，多数医院建议 12 周前建档', en: 'Check hospital registration rules—usually before week 12' },
    ],
  },
  {
    week: 9,
    milestone: { zh: '从胚胎期进入胎儿期，身体比例逐步清晰', en: 'Transitions from embryo to fetus with clearer proportions' },
    fruit: { zh: '葡萄', en: 'Grape' },
    tips: [
      { zh: '注意乳房清洁与舒适承托，分泌物增多勤换内裤', en: 'Wear supportive bras and change underwear frequently' },
      { zh: '保证充足睡眠，午间可小憩 30–60 分钟', en: 'Get enough sleep; a short midday nap helps' },
      { zh: '适量补水，日常可配合牛奶与瘦红肉补钙补铁', en: 'Stay hydrated and include calcium- and iron-rich foods' },
    ],
  },
  {
    week: 10,
    milestone: { zh: '胃部等消化器官开始发育，主要器官基本成形', en: 'Digestive organs begin developing; major organs are formed' },
    fruit: { zh: '金橘', en: 'Kumquat' },
    tips: [
      { zh: '每天可适量吃 2–3 个核桃等坚果，每周 1–2 次低汞鱼类', en: 'Enjoy a handful of nuts daily and low-mercury fish 1–2 times a week' },
      { zh: '护肤品注意避开维 A 酸、视黄醇、高浓度水杨酸等成分', en: 'Avoid retinoids and high-strength salicylic acid in skincare' },
      { zh: '卧室可备一盏柔和的小夜灯，方便起夜防摔', en: 'Keep a soft nightlight in the bedroom for safe bathroom trips' },
    ],
  },
  {
    week: 11,
    milestone: { zh: '初具人形，手指脚趾逐步分离', en: 'Looks distinctly human; fingers and toes separate' },
    fruit: { zh: '无花果', en: 'Fig' },
    tips: [
      { zh: '孕吐开始逐步减轻，注意均衡饮食补充优质蛋白', en: 'Nausea often eases; focus on balanced protein-rich meals' },
      { zh: '若出现腿抽筋，可咨询医生适当补钙', en: 'Ask your doctor about calcium if leg cramps appear' },
      { zh: '避免突然起身更换体位，预防体位性头晕', en: 'Stand up slowly to prevent sudden dizziness' },
    ],
  },
  {
    week: 12,
    milestone: { zh: '面部轮廓更清晰，进入 NT 检查关键期', en: 'Facial features sharpen; key window for the NT ultrasound' },
    fruit: { zh: '青柠', en: 'Lime' },
    tips: [
      { zh: '在 11–13⁺⁶ 周完成 NT 超声与建档建册检查', en: 'Complete the NT scan and hospital registration (11–13+6 weeks)' },
      { zh: '提前了解四维大排畸的医院预约时间', en: 'Check booking lead times for the mid-pregnancy anatomy scan' },
      { zh: '保持轻柔有氧运动，可开始涂抹温和润肤油保湿', en: 'Stay gently active and keep skin moisturized' },
    ],
  },
  {
    week: 13,
    milestone: { zh: '开始长出细小绒毛与头发，孕早期接近尾声', en: 'Fine hair begins growing as the first trimester wraps up' },
    fruit: { zh: '桃子', en: 'Peach' },
    tips: [
      { zh: '开始准备宽松舒适的孕妇装与平底鞋', en: 'Start wearing comfortable maternity clothes and flat shoes' },
      { zh: '遵医嘱适度关注铁剂+维生素 C、钙+维生素 D 补充', en: 'Review iron/vitamin C and calcium/vitamin D intake with your doctor' },
      { zh: '皮肤偏干时注意保湿，少量多次饮水', en: 'Moisturize dry skin and sip water throughout the day' },
    ],
  },
  {
    week: 14,
    milestone: { zh: '正式步入孕中期，宝宝开始练习吞咽与排泄', en: 'Second trimester begins; baby practices swallowing and urinating' },
    fruit: { zh: '柠檬', en: 'Lemon' },
    tips: [
      { zh: '腹部逐渐隆起，留意个人卫生、勤换透气内裤', en: 'Your bump starts to show; wear breathable cotton underwear' },
      { zh: '日常烹饪选用加碘盐（特殊甲状腺疾病遵医嘱）', en: 'Use iodized salt unless your doctor advises otherwise' },
      { zh: '避免含酒精的甜品与饮品', en: 'Avoid desserts or drinks containing alcohol' },
    ],
  },
  {
    week: 15,
    milestone: { zh: '会吸吮手指，骨骼正在逐步钙化', en: 'Sucks its thumb while bones continue hardening' },
    fruit: { zh: '苹果', en: 'Apple' },
    tips: [
      { zh: '牙龈容易出血，多吃富含维 C 的蔬果并轻柔刷牙', en: 'Gums may bleed easily; eat vitamin C-rich foods and brush gently' },
      { zh: '饮食粗细搭配、荤素均衡，所有肉蛋奶一定充分煮熟', en: 'Eat balanced whole foods and ensure meat/eggs are thoroughly cooked' },
      { zh: '避免久坐久站，间隔起身活动一下下肢', en: 'Avoid sitting or standing too long; stretch your legs periodically' },
    ],
  },
  {
    week: 16,
    milestone: { zh: '指甲长出，部分敏感的准妈妈开始感到轻微胎动', en: 'Fingernails appear; some mothers begin feeling faint flutters' },
    fruit: { zh: '牛油果', en: 'Avocado' },
    tips: [
      { zh: '按预约完成唐氏筛查或无创 DNA（遵医嘱）', en: 'Complete Down syndrome screening or NIPT as advised' },
      { zh: '钙与 DHA 需求增加，可适当多吃深海低汞鱼和奶制品', en: 'Boost calcium and DHA via dairy and low-mercury fish' },
      { zh: '可以开始和宝宝轻声说话、听舒缓音乐', en: 'Start talking softly or playing calm music to your baby' },
    ],
  },
  {
    week: 17,
    milestone: { zh: '骨骼进一步变硬，皮下脂肪开始积累', en: 'Skeleton keeps hardening and baby fat begins forming' },
    fruit: { zh: '雪梨', en: 'Pear' },
    tips: [
      { zh: '食欲与精力明显恢复，注意少量多餐控制体重增速', en: 'Energy returns; eat moderate meals to keep weight gain steady' },
      { zh: '可安排轻松适度的散步或短途出行', en: 'Light walking or a relaxed short trip is usually comfortable now' },
      { zh: '睡眠怎么舒服怎么来，逐渐养成侧卧习惯', en: 'Sleep comfortably and begin getting used to side sleeping' },
    ],
  },
  {
    week: 18,
    milestone: { zh: '宝宝开始打嗝，听觉系统逐步发育', en: 'Baby may hiccup as the hearing system keeps developing' },
    fruit: { zh: '彩椒', en: 'Bell pepper' },
    tips: [
      { zh: '外出注意物理防晒，减少孕期色斑加重', en: 'Use sun protection outdoors to minimize pigmentation' },
      { zh: '白天多喝水，临睡前适度减少饮水以减轻起夜', en: 'Hydrate during the day and taper off right before bed' },
      { zh: '腹部进一步凸出，坚持保湿护理预防干燥瘙痒', en: 'Keep your growing belly moisturized to soothe dryness' },
    ],
  },
  {
    week: 19,
    milestone: { zh: '会在宫内翻转，很多准妈妈能清晰感到胎动', en: 'Tumbles actively; movements feel clearer to most mothers' },
    fruit: { zh: '番茄', en: 'Tomato' },
    tips: [
      { zh: '胎动像吐泡泡或小鱼游动，可以记下首次胎动日期', en: 'Flutters feel like bubbles; jot down the first day you feel them' },
      { zh: '增加新鲜蔬果与优质蛋白摄入，满足胎儿发育需求', en: 'Include plenty of vegetables, fruit, and quality protein' },
      { zh: '无特殊禁忌且感觉舒适时可正常安排孕中期生活', en: 'Without medical restrictions, daily activities remain flexible' },
    ],
  },
  {
    week: 20,
    milestone: { zh: '孕期过半！器官结构基本完成发育', en: 'Halfway there! Major organ structures are well developed' },
    fruit: { zh: '香蕉', en: 'Banana' },
    tips: [
      { zh: '饮食少盐防肿，睡前可抬高双腿放松下肢', en: 'Keep salt moderate and elevate your legs before sleep' },
      { zh: '预防便秘可多吃高纤维蔬果与全谷物', en: 'Eat high-fiber foods to help prevent constipation' },
      { zh: '如有计划，可开始了解月嫂或月子中心档期', en: 'Start researching postpartum support options if planned' },
    ],
  },
  {
    week: 21,
    milestone: { zh: '长出更多碎发，眉毛和眼睑逐渐清晰', en: 'More fine hair grows; eyebrows and eyelids become defined' },
    fruit: { zh: '胡萝卜', en: 'Carrot' },
    tips: [
      { zh: '肚皮发痒尽量涂保湿霜缓解，不要抓挠以免损伤皮肤', en: 'Moisturize an itchy belly instead of scratching' },
      { zh: '留意铁含量，多吃瘦红肉、深绿叶菜预防缺铁性贫血', en: 'Eat lean red meat and leafy greens to help prevent anemia' },
      { zh: '偶发腹部发紧发硬多为假性宫缩，休息后会缓解', en: 'Occasional painless tightening is likely Braxton Hicks; rest helps' },
    ],
  },
  {
    week: 22,
    milestone: { zh: '进入四维大排畸黄金窗口，五官更立体', en: 'Ideal window for the detailed anatomy scan; features sharpen' },
    fruit: { zh: '木瓜', en: 'Papaya' },
    tips: [
      { zh: '20–24 周完成系统超声（大排畸），耗时较长可带小零食', en: 'Complete the anatomy scan (20–24 w); bring a light snack' },
      { zh: '适度晒太阳促进维生素 D 合成与钙吸收', en: 'Get gentle sunlight to support vitamin D and calcium absorption' },
      { zh: '可以开始浏览分娩准备与新生儿护理基础科普', en: 'Start reading up on labor preparation and newborn care' },
    ],
  },
  {
    week: 23,
    milestone: { zh: '对光线变化越来越敏感，胎动更加有力', en: 'More sensitive to light; kicks grow noticeably stronger' },
    fruit: { zh: '西柚', en: 'Grapefruit' },
    tips: [
      { zh: '注意控制精制糖摄入，提前为糖耐量筛查做准备', en: 'Watch refined sugars ahead of glucose screening' },
      { zh: '睡前温水泡脚缓解下肢疲劳（水温不宜过烫）', en: 'A warm (not hot) foot soak can ease tired legs' },
      { zh: '可以开始规划待产包与婴儿用品，提前清洗晾晒散味', en: 'Begin planning your hospital bag and airing out baby gear' },
    ],
  },
  {
    week: 24,
    milestone: { zh: '能清晰听到妈妈的心跳与说话声', en: 'Clearly hears your heartbeat and voice' },
    fruit: { zh: '玉米', en: 'Corn' },
    tips: [
      { zh: '24–28 周做 75g OGTT 糖耐试验，前一晚通常需禁食 8–12 小时', en: '75 g OGTT at 24–28 w; follow fasting instructions from the clinic' },
      { zh: '子宫上移顶到胃部可能引发轻微烧心，少食多餐缓解', en: 'Heartburn may start; smaller meals can ease discomfort' },
      { zh: '乳晕颜色加深属正常变化，穿着柔软透气的内衣', en: 'Darkening areolas are normal; wear soft breathable bras' },
    ],
  },
  {
    week: 25,
    milestone: { zh: '皮下脂肪继续增厚，皮肤逐渐变得饱满', en: 'More fat develops under the skin, filling out baby’s frame' },
    fruit: { zh: '萝卜', en: 'Rutabaga' },
    tips: [
      { zh: '留意产检血压变化，少吃易胀气和过于油腻的食物', en: 'Monitor blood pressure and avoid greasy or gas-inducing meals' },
      { zh: '两餐之间可适量加一份低糖水果或无糖酸奶', en: 'Add a light snack like low-sugar fruit or plain yogurt between meals' },
      { zh: '白天避免久站久坐，睡前轻柔按摩小腿', en: 'Avoid long periods sitting/standing; gently massage calves at night' },
    ],
  },
  {
    week: 26,
    milestone: { zh: '宝宝开始尝试睁开眼睛，肺部气囊逐步发育', en: 'Eyes begin opening; tiny air sacs in the lungs develop' },
    fruit: { zh: '紫甘蓝', en: 'Scallion' },
    tips: [
      { zh: '可能分泌少量初乳，温水清洁即可，不要用力挤压', en: 'A little colostrum is normal; rinse gently and do not squeeze' },
      { zh: '偶尔下腹短暂刺痛多为韧带牵拉，休息后缓解无需焦虑', en: 'Brief twinges are often round ligament pain; rest if uncomfortable' },
      { zh: '可以和家人一起开始构思宝宝的小名与大名', en: 'Start brainstorming baby names with your family' },
    ],
  },
  {
    week: 27,
    milestone: { zh: '听觉系统发育更完善，孕中期即将圆满收官', en: 'Hearing matures further as the second trimester nears its end' },
    fruit: { zh: '花菜', en: 'Cauliflower' },
    tips: [
      { zh: '体重增长加快，注意膳食纤维、蔬果与主食比例均衡', en: 'Weight climbs faster; balance fiber, produce, and carbs' },
      { zh: '腹部、大腿与胸部坚持涂抹保湿护理产品', en: 'Keep belly, thighs, and chest moisturized regularly' },
      { zh: '提前确认孕晚期每 2 周一次的产检预约', en: 'Prepare to switch to biweekly checkups next week' },
    ],
  },
  {
    week: 28,
    milestone: { zh: '正式进入孕晚期，宝宝开始建立睡眠-清醒周期', en: 'Third trimester starts; baby forms sleep–wake cycles' },
    fruit: { zh: '茄子', en: 'Eggplant' },
    tips: [
      { zh: '从本周起养成每天固定时段数胎动的习惯', en: 'Start daily kick counting at a consistent time' },
      { zh: '按医嘱预约小排畸 B 超及乙肝抗原等相关复查', en: 'Schedule follow-up ultrasound and routine third-trimester labs' },
      { zh: '洗澡以淋浴为主注意防滑，腹部较重可考虑托腹带', en: 'Take non-slip showers; a belly support belt may ease strain' },
    ],
  },
  {
    week: 29,
    milestone: { zh: '骨骼发育更趋成熟，宝宝在宫内更加强壮', en: 'Bones keep hardening and baby grows stronger' },
    fruit: { zh: '西葫芦', en: 'Butternut squash' },
    tips: [
      { zh: '少食多餐控制体重，避免一次吃得太饱顶住胃部', en: 'Eat smaller meals to avoid feeling overly full' },
      { zh: '避免提拉重物或过度伸展腰腹，以防诱发宫缩', en: 'Avoid heavy lifting or overstretching to prevent contractions' },
      { zh: '若下腹频繁发硬或规律疼痛，警惕早产并及时就医', en: 'Seek care promptly for frequent tightening or regular pain' },
    ],
  },
  {
    week: 30,
    milestone: { zh: '脑部褶皱加深，体重持续稳步增长', en: 'Brain folds deepen and weight increases steadily' },
    fruit: { zh: '卷心菜', en: 'Cabbage' },
    tips: [
      { zh: '每天和宝宝讲故事、听音乐，保持愉悦互动', en: 'Read, sing, or play music for calm bonding time' },
      { zh: '平躺易感气短，睡觉时可垫高枕头并优先侧卧', en: 'Shortness of breath is common; prop up pillows and sleep on your side' },
      { zh: '如计划拍摄孕照，30–32 周通常精力与腹型最合适', en: 'Weeks 30–32 are often the most comfortable for maternity photos' },
    ],
  },
  {
    week: 31,
    milestone: { zh: '消化系统进一步成熟，宝宝活动空间逐渐变小', en: 'Digestive system matures; baby has less room to move' },
    fruit: { zh: '椰子', en: 'Coconut' },
    tips: [
      { zh: '开始了解并练习拉玛泽呼吸法，帮助分娩放松', en: 'Practice breathing techniques to stay calm during labor' },
      { zh: '胎动幅度可能变小但规律仍在，继续每日数胎动', en: 'Kicks may feel smaller but should stay regular—keep counting' },
      { zh: '饭后轻轻散步 15–20 分钟，不要立刻平躺', en: 'Take a gentle walk after meals instead of lying flat immediately' },
    ],
  },
  {
    week: 32,
    milestone: { zh: '皮肤不再透明、逐渐变得粉嫩饱满', en: 'Skin becomes less translucent and smoother' },
    fruit: { zh: '哈密瓜', en: 'Cantaloupe' },
    tips: [
      { zh: '完成 B 超评估胎儿大小、胎位与羊水情况', en: 'Ultrasound to check baby’s size, position, and amniotic fluid' },
      { zh: '按医嘱开始胎心监护，保持每 2 周一次产检', en: 'Begin fetal heart monitoring as advised; checkups stay biweekly' },
      { zh: '留意是否出现突发水肿或血压升高，警惕子痫前期', en: 'Watch for sudden swelling or rising blood pressure' },
    ],
  },
  {
    week: 33,
    milestone: { zh: '宝宝开始向骨盆方向移动，做好入盆准备', en: 'Baby starts shifting lower to prepare for engagement' },
    fruit: { zh: '菠萝', en: 'Pineapple' },
    tips: [
      { zh: '继续每天数胎动；明显增多或减少都需及时就医', en: 'Keep counting kicks; report sudden increases or decreases' },
      { zh: '睡觉优先采用左侧卧位，配合孕妇枕减轻腰背压力', en: 'Sleep on your left side using pillows for back support' },
      { zh: '减少高盐饮食，适当活动脚踝帮助消肿', en: 'Limit salt and flex ankles periodically to ease swelling' },
    ],
  },
  {
    week: 34,
    milestone: { zh: '中枢神经系统与肺部继续成熟', en: 'Central nervous system and lungs continue maturing' },
    fruit: { zh: '哈密瓜（大）', en: 'Honeydew' },
    tips: [
      { zh: '避免长时间行走，每半小时左右坐下休息一次', en: 'Avoid long walks; sit and rest every 30 minutes' },
      { zh: '若出现手脚心明显瘙痒伴黄疸，及时排查肝内胆汁淤积', en: 'Seek care for persistent itching, especially palms or soles' },
      { zh: '乳房更加饱满，日常清洁即可，避免挤压诱发宫缩', en: 'Avoid squeezing breasts as stimulation may trigger contractions' },
    ],
  },
  {
    week: 35,
    milestone: { zh: '多数宝宝胎位基本固定，做好分娩冲刺', en: 'Most babies settle into their birth position' },
    fruit: { zh: '南瓜', en: 'Winter squash' },
    tips: [
      { zh: '尽量不再出远门，避免劳累', en: 'Avoid long-distance travel from this point on' },
      { zh: '按“证件包 / 产房包 / 住院包”分类清点好待产包', en: 'Organize your hospital bag into documents, labor, and recovery kits' },
      { zh: '下腹坠胀感属常见现象，多休息、遵医嘱减少同房', en: 'Pelvic heaviness is common; rest and follow medical guidance' },
    ],
  },
  {
    week: 36,
    milestone: { zh: '各主要器官已基本发育完善，可能逐步入盆', en: 'Major systems are ready; baby may drop into the pelvis' },
    fruit: { zh: '长生菜', en: 'Romaine lettuce' },
    tips: [
      { zh: '完成 B 族链球菌（GBS）筛查与每周一次胎心监护', en: 'Complete GBS screening and begin weekly fetal monitoring' },
      { zh: '熟悉真假宫缩区别及见红、破水等临产征兆', en: 'Learn true vs. false contractions and key signs of labor' },
      { zh: '宝宝入盆后胃部闷胀感可能减轻，但尿频会更明显', en: 'Breathing feels easier after dropping, though urination increases' },
    ],
  },
  {
    week: 37,
    milestone: { zh: '正式足月啦！宝宝随时准备与你见面', en: 'Full term! Baby is ready to arrive any time' },
    fruit: { zh: '冬瓜', en: 'Winter melon' },
    tips: [
      { zh: '每周产检一次，通过 B 超确认胎位与分娩方式评估', en: 'Weekly checkups to confirm baby’s position and birth plan' },
      { zh: '确认去医院的路线、车辆与陪产人员联系方式', en: 'Confirm your hospital route, transport, and support contacts' },
      { zh: '保持充足睡眠，心态放松静候自然发动', en: 'Rest well and stay calm while waiting for labor' },
    ],
  },
  {
    week: 38,
    milestone: { zh: '胎儿继续下降入盆，随时可能发动', en: 'Baby settles deeper into the pelvis; labor could begin soon' },
    fruit: { zh: '大葱束', en: 'Leek' },
    tips: [
      { zh: '提前了解分娩医院的急诊入院与待产流程', en: 'Review your hospital’s labor admission steps' },
      { zh: '不做剧烈运动，保持正常清淡饮食与充足水分', en: 'Skip vigorous workouts; eat lightly and stay hydrated' },
      { zh: '若少量见红但无规律宫缩可密切观察；破水或出血多立即就医', en: 'Watch light bloody show closely; go in immediately if water breaks' },
    ],
  },
  {
    week: 39,
    milestone: { zh: '身体已进入待产状态，宝宝发育成熟饱满', en: 'Baby is fully mature and your body is ready for labor' },
    fruit: { zh: '小西瓜', en: 'Mini watermelon' },
    tips: [
      { zh: '按时复查 B 超与胎心监护，确认胎儿状况', en: 'Attend your final ultrasound and fetal heart checks' },
      { zh: '待产包放在门口顺手处，规律宫缩时立即前往医院', en: 'Keep bags by the door; head in when contractions turn regular' },
      { zh: '提前与家人沟通好产后月子期间的照护分工', en: 'Align with family on postpartum help and rest plans' },
    ],
  },
  {
    week: 40,
    milestone: { zh: '迎来预产期！静心等待宝宝报到', en: 'Due date week! Stay calm and wait for your baby' },
    fruit: { zh: '大西瓜', en: 'Watermelon' },
    tips: [
      { zh: '坚持每天数胎动，如有异常立即前往医院', en: 'Keep counting movements daily; report changes right away' },
      { zh: '保证充足睡眠与放松心情，继续练习呼吸法', en: 'Sleep well, stay relaxed, and practice breathing exercises' },
      { zh: '超过 40⁺⁵–41 周仍未发动，及时与医生讨论催产方案', en: 'If past 40+5 to 41 weeks, discuss induction with your doctor' },
    ],
  },
]

export function getWeeklyGuide(week: number): WeeklyGuide {
  const clamped = Math.max(1, Math.min(40, Math.floor(week) || 1))
  return WEEKLY_GUIDES.find(item => item.week === clamped) ?? WEEKLY_GUIDES[0]
}

export function localizeWeeklyGuide(guide: WeeklyGuide, locale: string): LocalizedWeeklyGuide {
  const key = locale === 'en-US' ? 'en' : 'zh'
  return {
    week: guide.week,
    milestone: guide.milestone[key],
    fruit: guide.fruit[key],
    tips: guide.tips.map(tip => tip[key]),
  }
}
