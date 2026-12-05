// Egg fried rice: the classic way to use up leftover rice.
import { C } from '../colors.js';

export default {
  id: 'fried-rice',
  title: 'Egg fried rice',
  short: 'Egg fried rice',
  blurb: 'Cold leftover rice, a couple of eggs and a bag of frozen peas become a proper dinner in ten minutes. It teaches stir-frying: a really hot pan, everything ready before you start, and keeping things moving.',
  card: 'Leftover rice into dinner in ten minutes. Teaches stir-frying.',
  serves: { base: 2, label: '2' },
  times: { prep: '5 min', cook: '8 min', total: '15 min' },
  level: 'Easy, quick',
  swatch: ['#FAF7EE', '#F6B42C', '#7DB04B', '#3B1F12'],
  teaches: ['rice', 'stir-frying', 'mise-en-place', 'eggs'],

  ingredients: [
    { qty: 450, unit: 'g', name: 'Cooked rice', note: 'cold from the fridge; about 150 g before cooking' },
    { qty: 2, name: 'Eggs' },
    { qty: 120, unit: 'g', name: 'Frozen peas', note: 'or frozen mixed veg' },
    { qty: 3, name: 'Spring onions' },
    { qty: 2, unit: 'cloves', unit1: 'clove', name: 'Garlic' },
    { qty: 2, unit: 'tbsp', name: 'Soy sauce', note: 'light soy if you have both' },
    { qty: 1, unit: 'tsp', name: 'Sesame oil', note: 'optional' },
    { qty: 2, unit: 'tbsp', name: 'Vegetable oil', note: 'or any neutral oil' },
    { text: 'Optional', name: 'Leftover chicken, ham or prawns' },
  ],

  steps: [
    {
      title: 'Get everything ready',
      text: 'Slice the spring onions, keeping the white and green parts separate. Finely chop the garlic. Beat the eggs in a bowl. Break up the cold rice with your fingers so there are no big clumps. Measure out the peas and soy sauce.',
      why: 'Stir-frying is fast: once the pan is hot, each stage takes a minute or two, so there’s no time to chop in between. This is [[mise-en-place]] at its most important. Breaking up the rice now means it fries in separate grains instead of steaming in lumps.',
      tips: [
        'Put the pan next to the hob and everything else in reach, in the order it goes in.',
        'Day-old rice is ideal. It’s drier, so it fries rather than going mushy.',
        'No leftover rice? Cook some, spread it on a plate to cool quickly, then chill for at least an hour.',
      ],
      techniques: ['mise-en-place', 'rice'],
      scene: [
        { a: 'dice', item: 'springonion', name: 'spring onions', text: 'Slice the spring onions' },
        { a: 'dice', item: 'garlic', fine: true },
        { a: 'crack', v: 'bowl' },
        { a: 'whisk', v: 'bowl', text: 'Beat the eggs' },
        { a: 'mise', items: ['rice', 'peas', ['springwhite', 'garlic'], 'springonion', 'egg', 'rice'] },
      ],
    },
    {
      title: 'Heat the pan, then garlic and spring onion',
      heat: 'high',
      text: 'Heat a large frying pan or wok over a high heat until it’s very hot, then add the oil and swirl. Add the garlic and the white parts of the spring onions and stir for about 30 seconds, until fragrant.',
      why: 'A very hot pan is what makes fried rice taste “fried”: the rice toasts slightly instead of stewing. Garlic only gets a few seconds before the rice goes in, so it flavours the oil without burning.',
      tips: [
        'The oil is hot enough when it shimmers and moves like water when you tilt the pan.',
        'Have the rice right next to you: garlic goes from golden to burnt in about a minute on high heat.',
        'Open a window or switch on the extractor. A hot pan can set off a smoke alarm.',
      ],
      techniques: ['stir-frying', 'heat'],
      scene: [
        { a: 'heat', v: 'pan', type: 'frypan', spot: 'FL', level: 1, text: 'High' },
        { a: 'oil', v: 'pan', heat: 1 },
        { a: 'add', v: 'pan', items: [{ item: 'garlic', n: 20 }, { item: 'springwhite', n: 24 }], text: 'Garlic and spring onion whites' },
        { a: 'stir', v: 'pan', dur: 2.5, text: '30 seconds, keep it moving' },
      ],
    },
    {
      title: 'Fry the rice',
      heat: 'high',
      text: 'Add the rice. Spread it out, leave it for 30 seconds, then stir and toss. Keep doing this for 3–4 minutes, pressing any lumps against the pan, until every grain is hot and some have started to toast.',
      why: 'Leaving the rice still for a few moments at a time lets it pick up a little colour and a slightly crisp edge, just like [[browning]] mince. Stirring constantly would only steam it.',
      tips: [
        'If the rice sticks, that’s fine: scrape it up, those toasted bits are tasty.',
        'Cooking for more than 2? Fry the rice in two batches, or the pan cools down and it goes soggy.',
        'The rice must be steaming hot all the way through before you finish.',
      ],
      timers: [{ label: 'Fry the rice', min: 3, max: 4 }],
      techniques: ['stir-frying', 'rice'],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 1, items: [{ item: 'garlic', n: 18 }, { item: 'springwhite', n: 20 }], liquid: { level: 0.015, color: C.oil, opacity: 0.3 } },
        { a: 'add', v: 'pan', items: [{ item: 'rice', n: 520 }], text: 'In goes the rice' },
        { a: 'cook', v: 'pan', heat: 1, stir: 'often', tool: 'spatula', steam: 6, tints: { rice: ['#F1E2BC', 0, 0.6] }, text: 'Leave it a moment, then toss. Repeat' },
      ],
    },
    {
      title: 'Add the peas, then the egg',
      heat: 'high',
      text: 'Stir in the frozen peas and cook for 2 minutes until hot. Push the rice to one side of the pan, pour the beaten egg into the empty space and let it set for a few seconds. Then scramble it with the spatula and mix it through the rice.',
      why: 'Cooking the egg in its own clear patch of hot pan gives you soft little pieces of scrambled egg. Pouring it straight over the rice coats every grain in raw egg, and it goes claggy.',
      tips: [
        'Frozen peas go straight in: no need to defrost.',
        'Stir the egg only once it’s about half set, so you get pieces rather than a coating.',
        'Adding leftover chicken, ham or prawns? Add them with the peas and make sure they’re steaming hot.',
      ],
      timers: [{ label: 'Peas', min: 2 }],
      techniques: ['eggs', 'stir-frying'],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 1, items: [{ item: 'rice', n: 480 }, { item: 'springwhite', n: 16 }], tint: { rice: '#F1E2BC' } },
        { a: 'add', v: 'pan', items: [{ item: 'peas', n: 60 }], text: 'Frozen peas' },
        { a: 'stir', v: 'pan', dur: 2.5, text: '2 minutes, until hot' },
        { a: 'scramble', v: 'pan' },
      ],
    },
    {
      title: 'Season and serve',
      heat: 'off',
      text: 'Add the soy sauce and sesame oil, and toss well so the rice is evenly coloured. Stir through most of the green spring onion. Taste, adding a little more soy if needed. Serve with the rest of the spring onion on top.',
      why: 'Soy sauce goes in at the end, so it seasons the rice without burning on the hot pan. Sesame oil has a delicate flavour that cooking destroys, which is why it’s a finishing oil, not a frying oil.',
      tips: [
        'Add soy a little at a time. It’s salty, so taste before adding more.',
        'A squeeze of lime, a splash of chilli sauce or a fried egg on top all work well.',
        'Leftovers: cool quickly, refrigerate, and eat within a day, reheated until steaming hot. Only reheat rice once.',
      ],
      techniques: ['seasoning', 'rice'],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 0.6, items: [{ item: 'rice', n: 480 }, { item: 'peas', n: 50 }, { item: 'egg', n: 30 }], tint: { rice: '#F1E2BC' } },
        { a: 'pour', v: 'pan', what: 'soy', level: 0.0, text: 'Soy sauce' },
        { a: 'stir', v: 'pan', tints: { rice: ['#C9A26B', 0, 1] }, text: 'Toss until evenly coloured' },
        { a: 'sprinkle', v: 'pan', what: 'herbs', color: '#6FA544', text: 'Spring onion greens' },
        { a: 'taste', v: 'pan', color: '#C9A26B' },
      ],
    },
  ],

  fix: {
    intro: 'Fried rice is forgiving. Most problems are about moisture and heat.',
    rows: [
      ['Soggy or mushy', 'The rice was warm or freshly cooked, or the pan was crowded. Use cold rice, a hotter pan, and fry in batches'],
      ['Bland', 'Add a little more soy sauce, or a pinch of salt'],
      ['Too salty', 'Stir in more rice or another scrambled egg, and add a squeeze of lime'],
      ['Dry', 'A splash of water or a drizzle more oil, tossed through'],
      ['Stuck to the pan', 'The pan wasn’t hot enough before the rice went in. Scrape the bits up and enjoy them'],
      ['Lacking something', 'A squeeze of lime, chilli sauce, or a few drops more sesame oil'],
    ],
    outro: 'Taste, adjust a little, taste again.',
  },

  notes: [
    { title: 'Rice safety', text: 'Cooked rice can carry spores of a bacterium that survive cooking. They’re harmless if the rice is cooled quickly and kept cold. Cool leftover rice within an hour, keep it in the fridge, use it within a day, and only reheat it once, until steaming hot. Never leave cooked rice sitting out overnight.' },
    { title: 'Make it your own', text: 'Fried rice is a great home for leftovers: roast chicken, ham, sweetcorn, peppers, chopped broccoli or mushrooms. Add raw veg early with the garlic, cooked things with the peas.' },
  ],
};
