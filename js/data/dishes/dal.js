// Red lentil dal with a cumin tarka.
import { C } from '../colors.js';

const dalYellow = '#E3A63A';

export default {
  id: 'dal',
  title: 'Red lentil dal',
  short: 'Red lentil dal',
  blurb: 'A warming, spiced lentil stew that costs very little, keeps well and freezes brilliantly. It teaches you how to cook with spices, and the magic of a tarka: spices sizzled in hot oil and poured over at the end.',
  card: 'Cheap, filling, freezes well. Teaches cooking with spices.',
  serves: { base: 4, label: '4' },
  times: { prep: '10 min', cook: '40 min', total: '50 min' },
  level: 'Easy',
  swatch: ['#E3A63A', '#E58B3A', '#C9822F', '#3F7A35'],
  teaches: ['tarka', 'simmering', 'seasoning'],

  ingredients: [
    { qty: 250, unit: 'g', name: 'Red lentils', note: 'split red lentils' },
    { qty: 1, name: 'Onion' },
    { qty: 3, unit: 'cloves', unit1: 'clove', name: 'Garlic' },
    { qty: 3, unit: 'cm', name: 'Fresh ginger', note: 'or 1 tsp ground ginger' },
    { qty: 1, unit: '× 400 g tin', unit1: '× 400 g tin', name: 'Chopped tomatoes' },
    { qty: 900, unit: 'ml', name: 'Water' },
    { qty: 1, unit: 'tsp', name: 'Ground turmeric' },
    { qty: 1, unit: 'tsp', name: 'Ground cumin' },
    { qty: 1, unit: 'tsp', name: 'Garam masala' },
    { qty: 2, unit: 'tbsp', name: 'Vegetable oil', note: 'for the onion' },
    { qty: 1, unit: 'tsp', name: 'Salt', note: 'then to taste' },
    { qty: 0.5, name: 'Lemon' },
    { text: 'For the tarka', name: '2 tbsp oil or butter, 1 tsp cumin seeds, pinch of chilli flakes' },
    { text: 'To serve', name: 'Rice or flatbreads, and fresh coriander' },
  ],

  steps: [
    {
      title: 'Prepare and rinse',
      text: 'Finely chop the onion and garlic, and grate or finely chop the ginger. Put the lentils in a sieve and rinse under the cold tap, swishing them around, until the water runs mostly clear. Measure out the spices.',
      why: 'Rinsing washes off dust and some of the starch that makes lentils foam up as they boil. Measuring the spices into one little pile now means you can add them all at once in step 3, before anything burns.',
      tips: [
        'Peel ginger by scraping the skin off with the edge of a teaspoon. It gets round the knobbly bits.',
        'Freeze leftover ginger. It grates beautifully straight from frozen.',
        'Red lentils don’t need soaking. They cook in about 20 minutes.',
      ],
      techniques: ['mise-en-place', 'dicing'],
      scene: [
        { a: 'dice', item: 'onion' },
        { a: 'dice', item: 'garlic', fine: true },
        { a: 'dice', item: 'ginger', fine: true },
        { a: 'mise', items: ['onion', ['garlic', 'ginger'], 'lentil', 'tomato', 'spices', 'lentil'] },
      ],
    },
    {
      title: 'Soften the onion',
      heat: 'medium',
      text: 'Heat the oil in a large saucepan over a medium heat. Add the onion with a pinch of salt and cook for 8–10 minutes, stirring now and then, until soft and just starting to turn golden.',
      why: 'Slowly softened onion becomes sweet and mellow, and it’s the base the whole dish is built on, just like a [[soffritto]]. The pinch of salt draws water out of the onion so it softens faster.',
      tips: [
        'If it starts catching, turn the heat down and add a splash of water.',
        'Golden at the edges is good. Dark brown is too far for this dish.',
      ],
      timers: [{ label: 'Soften the onion', min: 8, max: 10 }],
      techniques: ['heat', 'soffritto'],
      scene: [
        { a: 'heat', v: 'pan', type: 'casserole', spot: 'BL', level: 0.6, text: 'Medium' },
        { a: 'oil', v: 'pan', spot: 'BL' },
        { a: 'add', v: 'pan', spot: 'BL', items: [{ item: 'onion', n: 70 }] },
        { a: 'cook', v: 'pan', spot: 'BL', heat: 0.6, tints: { onion: ['#E3C27E', 0, 1] }, text: 'Soft and just turning golden' },
      ],
    },
    {
      title: 'Add the garlic, ginger and spices',
      heat: 'medium',
      text: 'Add the garlic and ginger and cook for 1 minute. Stir in the turmeric, cumin and garam masala and cook for 30 seconds more, stirring all the time, until it smells wonderful.',
      why: 'Many of the flavours in ground spices dissolve in oil, not water. A short fry in the oil “blooms” them, releasing far more flavour than stirring them into the liquid later. See [[tarka]].',
      tips: [
        'Keep stirring: spices burn quickly, and burnt spices taste bitter.',
        'Have the tomatoes open and ready to go in, to stop the cooking if anything starts to catch.',
        'Turmeric stains. Wipe spills off the worktop quickly.',
      ],
      timers: [{ label: 'Garlic, ginger and spices', min: 1.5 }],
      techniques: ['tarka'],
      scene: [
        { a: 'has', v: 'pan', type: 'casserole', spot: 'BL', heat: 0.6, items: [{ item: 'onion', n: 70 }], tint: { onion: '#E3C27E' } },
        { a: 'add', v: 'pan', spot: 'BL', items: [{ item: 'garlic', n: 18 }, { item: 'ginger', n: 18 }], text: 'Garlic and ginger' },
        { a: 'sprinkle', v: 'pan', spot: 'BL', what: 'turmeric', n: 70, text: 'Turmeric, cumin and garam masala' },
        { a: 'stir', v: 'pan', spot: 'BL', tints: { onion: ['#D9A441', 0, 1] }, text: 'Stir for 30 seconds until fragrant' },
      ],
    },
    {
      title: 'Simmer the lentils',
      heat: 'medium, then low',
      text: 'Add the lentils, the tomatoes and the water. Bring to the boil, then turn down to a gentle simmer. Cook for 20–25 minutes, uncovered, stirring often (especially towards the end), until the lentils have collapsed into a thick, soft stew.',
      why: 'As red lentils cook they break down completely, thickening the liquid. That’s why dal needs stirring more as it goes: once it’s thick, it can stick and catch on the bottom of the pan.',
      tips: [
        'Skim off any grey foam that rises in the first few minutes with a spoon. It’s harmless, just looks untidy.',
        'Too thick before the lentils are soft? Add a splash of boiling water from the kettle.',
        'It should be about the thickness of porridge. It thickens more as it cools.',
      ],
      timers: [{ label: 'Simmer the lentils', min: 20, max: 25 }],
      techniques: ['simmering', 'reducing'],
      scene: [
        { a: 'has', v: 'pan', type: 'casserole', spot: 'BL', heat: 0.6, items: [{ item: 'onion', n: 60 }, { item: 'garlic', n: 12 }], tint: { onion: '#D9A441' } },
        { a: 'add', v: 'pan', spot: 'BL', items: [{ item: 'lentil', n: 220 }], text: 'The lentils' },
        { a: 'pour', v: 'pan', spot: 'BL', what: 'tomatoes', level: 0.3, text: 'Tomatoes' },
        { a: 'pour', v: 'pan', spot: 'BL', what: 'water', level: 0.6, mix: '#D86F3A', text: 'And the water' },
        { a: 'simmer', v: 'pan', spot: 'BL', heat: 0.4, stirAt: [0.5, 0.85], liquidTo: dalYellow, reduce: [0.6, 0.5], tints: { lentil: ['#E8B24A', 0, 1], tomato: [dalYellow, 0, 0.8] }, dur: 7, text: 'Gentle simmer, stirring often' },
      ],
    },
    {
      title: 'Make the tarka',
      heat: 'medium-high',
      text: 'When the dal is almost ready, heat the oil or butter in a small frying pan over a medium-high heat. Add the cumin seeds. When they sizzle and darken slightly (about 30 seconds), add the chilli flakes, swirl for a few seconds, and immediately pour the whole lot over the dal. It will hiss.',
      why: 'A [[tarka]] is the finishing touch that makes dal taste special. The whole spices fry in hot fat, releasing their aroma into the oil, which you pour over the top, so the flavour is fresh and bright rather than cooked away.',
      tips: [
        'Be ready to pour as soon as the seeds darken. They go from perfect to burnt in seconds.',
        'Burnt the seeds (black and acrid smelling)? Wipe the pan out and start again. It’s worth it.',
        'Butter gives a richer tarka, oil keeps it vegan. Both are good.',
      ],
      timers: [{ label: 'Tarka', min: 1 }],
      techniques: ['tarka'],
      scene: [
        { a: 'has', v: 'pan', type: 'casserole', spot: 'BL', heat: 0.2, items: [{ item: 'lentil', n: 200 }, { item: 'onion', n: 30 }], liquid: { level: 0.5, color: dalYellow }, tint: { lentil: '#E8B24A', onion: '#D9A441' } },
        { a: 'has', v: 'small', type: 'saucepan', spot: 'FR', heat: 0.8, liquid: { level: 0.03, color: C.oil, opacity: 0.6 } },
        { a: 'sprinkle', v: 'small', spot: 'FR', what: 'cumin', n: 50, focus: 'hob', text: 'Cumin seeds into the hot oil' },
        { a: 'cook', v: 'small', spot: 'FR', stir: 'none', bubbles: 20, steam: 6, focus: 'hob', dur: 2.5, text: 'They sizzle and darken: about 30 seconds' },
        { a: 'tip', from: 'small', fromType: 'saucepan', fromSpot: 'FR', v: 'pan', spot: 'BL', adds: 'herbs', addColor: '#7A4A1E', n: 40, text: 'Pour over the dal. It hisses!' },
      ],
    },
    {
      title: 'Season and serve',
      text: 'Stir in the salt and the lemon juice. Taste, and add more salt or lemon until it tastes bright and full. Serve with rice or flatbreads, with chopped coriander on top if you have it.',
      why: 'Lentils need quite a lot of salt to taste of anything, and the lemon’s acidity lifts the whole dish. If it tastes flat, it’s almost always one of those two. This is [[seasoning]] in action.',
      tips: [
        'Add salt half a teaspoon at a time, stirring and tasting in between.',
        'A spoonful of plain yoghurt on top cools down a dal that’s too spicy.',
        'Keeps for 3 days in the fridge and freezes for 3 months. Add a splash of water when reheating, as it thickens a lot.',
      ],
      techniques: ['seasoning', 'rice'],
      scene: [
        { a: 'has', v: 'pan', type: 'casserole', spot: 'BL', heat: 0.1, items: [{ item: 'lentil', n: 200 }, { item: 'onion', n: 30 }, { item: 'herbs', n: 40, color: '#7A4A1E' }], liquid: { level: 0.5, color: dalYellow }, tint: { lentil: '#E8B24A', onion: '#D9A441' } },
        { a: 'sprinkle', v: 'pan', spot: 'BL', what: 'salt', focus: 'BL' },
        { a: 'squeeze', v: 'pan', spot: 'BL', focus: 'BL' },
        { a: 'stir', v: 'pan', spot: 'BL', focus: 'BL' },
        { a: 'taste', v: 'pan', spot: 'BL', focus: 'BL', color: dalYellow },
      ],
    },
  ],

  fix: {
    intro: 'Taste at the end and ask what’s missing.',
    rows: [
      ['Flat or bland', 'Salt first, then a squeeze of lemon'],
      ['Too thick', 'Stir in a splash of boiling water'],
      ['Too thin', 'Simmer uncovered for a few more minutes, stirring'],
      ['Lentils still gritty', 'Keep simmering, adding water if it gets too thick'],
      ['Bitter or acrid', 'The spices or tarka burned. Make a fresh tarka and pour it over; a pinch of sugar can help'],
      ['Too spicy', 'Serve with plain yoghurt, or stir in a little more lentil and water'],
      ['Missing warmth', 'Another pinch of garam masala, stirred in at the end'],
    ],
    outro: 'Lentils can take more salt than you might expect. Add a little at a time and keep tasting.',
  },

  notes: [
    { title: 'Serving with rice', text: 'Start the rice when the lentils go in to simmer, and they’ll be ready together. See [[rice|cooking rice]] for an easy, reliable method.' },
  ],
};
