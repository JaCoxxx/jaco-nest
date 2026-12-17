import type { RecipeTranslationOverride, TipTranslationOverride } from '../types'

// 精选高频菜谱的英文对照；未收录的菜谱在英文模式下会平滑回退为中文原文，
// 同时界面、分类、难度、操作按钮仍保持全英文显示。
export const RECIPE_EN_OVERRIDES: Record<string, RecipeTranslationOverride> = {
  西红柿炒鸡蛋: {
    name: 'Scrambled Eggs with Tomatoes',
    summary: 'Classic Chinese home-style dish. Beginner-friendly, sweet and savory, ready in 10 minutes.',
    ingredients: [
      '2 medium tomatoes (approx. 300g)',
      '3 fresh eggs',
      '15ml cooking oil',
      '3g salt',
      '5g sugar (optional, balances acidity)',
      '10g chopped scallions',
    ],
    calculations: [
      'Egg-to-tomato ratio: roughly 1.5 eggs per tomato.',
      'Salt: about 1g per egg, plus a pinch for tomatoes.',
    ],
    steps: [
      'Wash tomatoes and cut into bite-sized wedges. Beat eggs in a bowl with 1g salt until evenly mixed.',
      'Heat 10ml oil over medium-high heat until warm. Pour in eggs, let set for 5 seconds, gently scramble into soft curds, then transfer out.',
      'Add remaining 5ml oil, stir-fry tomatoes over medium heat for 2 minutes until softened and juicy.',
      'Return the scrambled eggs to the wok, add remaining salt and optional sugar, and toss evenly for 30 seconds.',
      'Sprinkle chopped scallions, turn off the heat, and serve hot over steamed rice.',
    ],
    tips: [
      'Blanching tomatoes in boiling water for 30 seconds makes peeling effortless.',
      'Do not overcook the eggs in step 2; keep them slightly tender so they stay fluffy after combining.',
    ],
  },
  酸辣土豆丝: {
    name: 'Hot and Sour Shredded Potatoes',
    summary: 'Crisp, tangy, and mildly spicy stir-fried potato shreds—a staple Chinese side dish.',
    ingredients: [
      '2 medium potatoes (approx. 400g)',
      '3 dried red chilies, cut into sections',
      '3 cloves garlic, minced',
      '15ml white vinegar or rice vinegar',
      '4g salt',
      '20ml cooking oil',
    ],
    steps: [
      'Peel potatoes and julienne into thin, even strips. Rinse twice in cold water and soak for 5 minutes to remove excess starch, then drain thoroughly.',
      'Heat oil over high heat, add garlic and dried chilies, and stir-fry for 10 seconds until fragrant.',
      'Add drained potato shreds and stir-fry briskly over high heat for 1.5 to 2 minutes.',
      'Pour vinegar along the hot wok edge, add salt, and toss quickly for 30 seconds until crisp-tender.',
      'Plate immediately to keep the shreds crunchy.',
    ],
    tips: [
      'Thoroughly rinsing off surface starch is the key to crunchy, non-sticky potato shreds.',
      'Drizzling vinegar around the edge of the wok enhances aroma.',
    ],
  },
  可乐鸡翅: {
    name: 'Cola Chicken Wings',
    summary: 'Sweet, glossy braised chicken wings with caramelized cola glaze—loved by beginners and kids alike.',
    ingredients: [
      '10 chicken mid-wings (approx. 450g)',
      '330ml regular cola (1 can)',
      '3 slices ginger',
      '2 stalks scallion',
      '15ml light soy sauce',
      '5ml dark soy sauce (for color)',
      '15ml cooking wine',
    ],
    steps: [
      'Score two shallow slits on each side of the chicken wings for better flavor absorption.',
      'Place wings in cold water with ginger, scallion, and cooking wine. Bring to a boil for 2 minutes to blanch, skim foam, then rinse and pat dry.',
      'Heat a little oil in a pan over medium heat and pan-sear wings until both sides turn light golden.',
      'Pour in light soy sauce, dark soy sauce, and the can of cola. Bring to a boil, then cover and simmer on medium-low heat for 15 minutes.',
      'Uncover and turn up to high heat, stirring frequently until the sauce thickens into a glossy glaze.',
    ],
    tips: [
      'Use regular sugar cola rather than zero-sugar cola for proper caramelization.',
      'Watch closely during the final sauce reduction to prevent scorching.',
    ],
  },
  麻婆豆腐: {
    name: 'Mapo Tofu',
    summary: 'Iconic Sichuan dish combining silky tofu with numbing, spicy, savory minced-meat sauce.',
    ingredients: [
      '1 block soft or medium tofu (400g)',
      '100g minced pork or beef',
      '20g Pixian doubanjiang (fermented chili bean paste)',
      '5g Sichuan peppercorn powder',
      '15g minced garlic and ginger',
      '15ml light soy sauce',
      '10g cornstarch mixed with 30ml water',
      'Chopped scallions for garnish',
    ],
    steps: [
      'Cut tofu into 2cm cubes and gently simmer in lightly salted boiling water for 2 minutes to firm up and remove beany taste, then drain.',
      'Heat oil over medium heat, stir-fry minced meat until browned and crispy.',
      'Lower heat, add doubanjiang, garlic, and ginger, and fry until red oil separates.',
      'Add 200ml water and light soy sauce, bring to a simmer, then gently slide in the tofu and simmer for 4 minutes.',
      'Add cornstarch slurry in two batches, gently pushing with the back of a ladle so tofu stays intact.',
      'Sprinkle Sichuan peppercorn powder and scallions before serving.',
    ],
    tips: [
      'Simmering tofu in salted water beforehand keeps cubes from breaking apart during cooking.',
    ],
  },
  红烧肉: {
    name: 'Braised Pork Belly (Hong Shao Rou)',
    summary: 'Rich, melt-in-your-mouth caramelized pork belly slow-braised with aromatic spices.',
    ingredients: [
      '500g pork belly, cut into 3cm cubes',
      '25g rock sugar',
      '3 slices ginger & 2 scallions',
      '2 star anise & 1 cinnamon stick',
      '20ml light soy sauce',
      '10ml dark soy sauce',
      '30ml Shaoxing cooking wine',
    ],
    steps: [
      'Blanch pork belly cubes starting from cold water with ginger and cooking wine for 3 minutes, rinse in warm water and drain.',
      'Sear pork belly in a dry pan over medium-low heat until lightly golden and excess fat renders out; remove excess oil.',
      'Melt rock sugar in 10ml oil over low heat until amber caramel forms, then quickly toss in pork belly to coat evenly.',
      'Add aromatics, soy sauces, and enough hot water to cover the meat. Simmer covered on low heat for 45–55 minutes.',
      'Turn to high heat and reduce the sauce until glossy and clinging to the pork.',
    ],
    tips: [
      'Always add hot water rather than cold water when braising pork so the meat stays tender.',
    ],
  },
  蛋炒饭: {
    name: 'Golden Egg Fried Rice',
    summary: 'Fragrant, fluffy fried rice with every grain coated in golden egg and crisp scallion aroma.',
    ingredients: [
      '1 bowl overnight cooked rice (approx. 250g)',
      '2 eggs',
      '20g chopped scallions',
      '20ml cooking oil',
      '3g salt',
      '5ml light soy sauce (optional)',
    ],
    steps: [
      'Fluff cold overnight rice gently with a spoon to break up any clumps. Beat the eggs thoroughly.',
      'Heat oil in a wok over high heat, pour in eggs and scramble quickly into small pieces.',
      'Add rice and stir-fry over medium-high heat for 2–3 minutes until grains separate and dance in the wok.',
      'Season with salt and optional soy sauce along the wok edge, add scallions, toss for 20 seconds, and serve.',
    ],
    tips: [
      'Overnight refrigerated rice has lower surface moisture and produces the best separated grains.',
    ],
  },
  宫保鸡丁: {
    name: 'Kung Pao Chicken',
    summary: 'Classic Sichuan stir-fry balancing tender chicken cubes, crunchy peanuts, and sweet-tangy-spicy glaze.',
    ingredients: [
      '300g chicken thigh meat, diced',
      '60g roasted peanuts',
      '2 stalks scallion (white part cut into 1.5cm segments)',
      '6 dried chilies & 1 tsp Sichuan peppercorns',
      'Sauce: 15ml soy sauce, 15ml vinegar, 12g sugar, 5g cornstarch, 20ml water',
    ],
    steps: [
      'Marinate diced chicken with 10ml cooking wine, 5ml soy sauce, and 5g cornstarch for 10 minutes.',
      'Mix the Kung Pao sauce ingredients in a small bowl beforehand.',
      'Stir-fry chicken over high heat until just cooked through, then set aside.',
      'Sauté peppercorns, dried chilies, ginger, and garlic over medium-low heat until aromatic.',
      'Return chicken and add scallion segments, pour in the sauce, toss until glossy, then fold in peanuts last.',
    ],
    tips: [
      'Add peanuts right before plating so they stay crunchy.',
    ],
  },
  青椒土豆丝: {
    name: 'Stir-Fried Shredded Potatoes with Green Pepper',
    summary: 'Light, refreshing, and crisp everyday vegetable stir-fry.',
    ingredients: [
      '2 potatoes (400g)',
      '1 green bell pepper, shredded',
      '3 cloves garlic, sliced',
      '4g salt',
      '15ml cooking oil',
    ],
    steps: [
      'Julienne potatoes and soak in cold water for 5 minutes to remove starch; drain well.',
      'Heat oil, sauté garlic slices until fragrant.',
      'Stir-fry potato shreds over high heat for 2 minutes, then add green pepper shreds and salt.',
      'Toss for 1 more minute until crisp-tender and serve.',
    ],
  },
  番茄鸡蛋汤: {
    name: 'Tomato and Egg Drop Soup',
    summary: 'Light, comforting 5-minute soup with silky egg ribbons and fresh tomato tang.',
    ingredients: [
      '2 tomatoes, diced',
      '2 eggs, beaten',
      '800ml water',
      '4g salt',
      '5ml sesame oil & chopped scallions',
    ],
    steps: [
      'Sauté diced tomatoes with a splash of oil for 1 minute until juicy.',
      'Add 800ml water and bring to a boil for 3 minutes.',
      'Turn to low heat, slowly drizzle beaten eggs in a circular motion while stirring gently.',
      'Season with salt, drizzle sesame oil, garnish with scallions, and serve.',
    ],
  },
  蒜蓉西兰花: {
    name: 'Garlic Stir-Fried Broccoli',
    summary: 'Vibrant green, crisp-tender broccoli infused with savory garlic.',
    ingredients: [
      '1 head broccoli (350g)',
      '5 cloves garlic, minced',
      '10ml oyster sauce or light soy sauce',
      '3g salt',
      '15ml cooking oil',
    ],
    steps: [
      'Cut broccoli into even florets and blanch in boiling water with a pinch of salt and a few drops of oil for 1 minute, then drain.',
      'Heat oil over medium heat and sauté minced garlic until fragrant.',
      'Toss in blanched broccoli, add oyster sauce and salt, stir-fry quickly for 45 seconds, and serve.',
    ],
  },
}

export const TIP_EN_OVERRIDES: Record<string, TipTranslationOverride> = {
  厨房准备: {
    title: 'Kitchen Setup & Essentials',
    summary: 'Minimum viable cookware, knives, and pantry seasonings to start cooking at home.',
  },
  如何选择现在吃什么: {
    title: 'How to Decide What to Eat',
    summary: 'A practical decision framework when you have no idea what to cook today.',
  },
  食材相克与禁忌: {
    title: 'Food Pairing Myths & Safety Notes',
    summary: 'Science-based guide separating real food safety risks from common pairing myths.',
  },
  食品安全: {
    title: 'Home Food Safety Guide',
    summary: 'Essential rules on storage temperatures, raw/cooked separation, and safe reheating.',
  },
  学习焯水: {
    title: 'How to Blanch (Chao Shui)',
    summary: 'When to start with cold water (meats) vs boiling water (vegetables) to remove impurities and lock in color.',
  },
  学习炒与煎: {
    title: 'Stir-Frying & Pan-Searing Basics',
    summary: 'Controlling wok temperature, oil sheen, and timing to avoid sticking or soggy dishes.',
  },
  学习蒸: {
    title: 'Steaming Fundamentals',
    summary: 'Water level, timing after boiling, and preventing condensation from diluting flavors.',
  },
  学习煮: {
    title: 'Boiling & Simmering Basics',
    summary: 'Mastering heat control for soups, noodles, and braised dishes.',
  },
  学习腌: {
    title: 'Marinating Techniques',
    summary: 'How salt, aromatics, and starch tenderize meat and remove gamey odors.',
  },
  去腥: {
    title: 'Removing Gamey Odors (Qu Xing)',
    summary: 'Practical combination of soaking, blanching, ginger, scallion, and cooking wine.',
  },
  微波炉: {
    title: 'Microwave Cooking & Reheating',
    summary: 'Safe containers, moisture retention, and quick microwave meal tips.',
  },
  空气炸锅: {
    title: 'Air Fryer Guide',
    summary: 'Preheating, oil spraying, flipping midway, and common time/temperature presets.',
  },
  高压锅: {
    title: 'Pressure Cooker Guide',
    summary: 'Safe venting, liquid ratios, and cutting stewing time in half.',
  },
}
