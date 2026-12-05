// One-tray roast chicken thighs with potatoes and veg.
import { C } from '../colors.js';

const raw = [
  { item: 'potato', n: 40 },
  { item: 'redonion', n: 14 },
  { item: 'pepper', n: 16, size: 0.3 },
  { item: 'chicken', n: 4 },
];

export default {
  id: 'traybake',
  title: 'Chicken thigh traybake',
  short: 'Chicken traybake',
  blurb: 'Chicken thighs, potatoes and veg roasted together on one tray. Barely any washing up, very hard to get wrong, and it teaches you how an oven turns everything golden.',
  card: 'One tray, crispy chicken, golden potatoes. Teaches roasting.',
  serves: { base: 2, label: '2 (or 1 with leftovers)' },
  times: { prep: '15 min', cook: '45 min', total: '1 hr' },
  level: 'Easy, the oven does the work',
  swatch: ['#C98A4B', '#D8B878', '#D7352A', '#7A2F4E'],
  teaches: ['roasting', 'food-safety', 'seasoning'],

  ingredients: [
    { qty: 4, name: 'Chicken thighs', note: 'bone in, skin on' },
    { qty: 500, unit: 'g', name: 'Potatoes', note: 'any kind, no need to peel' },
    { qty: 1, name: 'Red onion' },
    { qty: 1, name: 'Pepper', note: 'red, yellow or orange' },
    { qty: 4, unit: 'cloves', unit1: 'clove', name: 'Garlic', note: 'whole, skin on' },
    { qty: 2, unit: 'tbsp', name: 'Olive oil' },
    { qty: 1, unit: 'tsp', name: 'Smoked paprika', note: 'or normal paprika' },
    { qty: 1, unit: 'tsp', name: 'Dried oregano', note: 'or mixed herbs' },
    { qty: 0.5, name: 'Lemon' },
    { text: 'To taste', name: 'Salt and black pepper' },
  ],

  steps: [
    {
      title: 'Heat the oven and chop',
      text: 'Heat the oven to 200 °C fan (220 °C, gas 7). Cut the potatoes into roughly 3 cm chunks, the onion into wedges and the pepper into large pieces.',
      why: 'A properly hot oven is what gives you crisp skin and golden potatoes. Potatoes take the longest to cook, so cutting them smaller than everything else means it’s all ready at the same time.',
      tips: [
        'Turn the oven on first. It needs 10–15 minutes to heat up, which is how long the chopping takes.',
        'Leave the root end on the onion when cutting wedges, so they hold together.',
        'Similar-sized chunks cook evenly. About the size of a walnut is perfect for the potatoes.',
      ],
      techniques: ['dicing', 'roasting'],
      scene: [
        { a: 'dice', item: 'potato', chunky: true, text: 'Potatoes into chunks' },
        { a: 'dice', item: 'redonion', chunky: true, text: 'Onion into wedges' },
        { a: 'dice', item: 'pepper', chunky: true, text: 'Pepper into big pieces' },
      ],
    },
    {
      title: 'Season everything on the tray',
      text: 'Put the potatoes, onion, pepper and garlic on a large roasting tray. Add the oil, paprika, oregano, a good pinch of salt and some pepper, and toss with your hands until everything is coated. Push the veg aside, rub the chicken in the oil left on the tray, then sit the thighs on top, skin side up, and sprinkle the skin with a little more salt.',
      why: 'Oil helps heat move into the food and gives the crisp, golden outside, and the salt and spices need oil to stick to. Chicken skin facing up gets the full heat of the oven, so the fat melts and the skin goes crispy instead of soggy.',
      tips: [
        'Spread everything in a single layer with a bit of space. A crowded tray steams instead of roasting. Use two trays if needed.',
        'Pat the chicken skin dry with kitchen roll first for extra-crispy skin.',
        'Don’t wash raw chicken. It doesn’t clean it and just splashes germs around the sink.',
        'Wash your hands with soap after touching raw chicken, before you touch anything else.',
      ],
      techniques: ['food-safety', 'roasting', 'seasoning'],
      scene: [
        { a: 'has', v: 'tray', type: 'tray', spot: 'tray', items: raw.slice(0, 3) },
        { a: 'pour', v: 'tray', what: 'oil', focus: 'tray', level: 0, text: 'A drizzle of oil' },
        { a: 'sprinkle', v: 'tray', what: 'paprika', focus: 'tray', n: 60, text: 'Paprika, oregano, salt and pepper' },
        { a: 'mix', v: 'tray' },
        { a: 'add', v: 'tray', items: [{ item: 'chicken', n: 4 }], spread: 0.6, focus: 'tray', text: 'Chicken on top, skin side up' },
      ],
    },
    {
      title: 'Roast',
      heat: 'oven 200 °C fan',
      text: 'Roast for 40–45 minutes, until the chicken skin is deep golden and crisp and the potatoes are tender. About halfway through, take the tray out and turn the vegetables (but not the chicken) so they colour evenly.',
      why: 'In the dry heat of an oven, the outside of the food dries out and [[browning|browns]], which is where all the roasted flavour comes from. Turning the veg halfway lets the other sides touch the hot tray.',
      tips: [
        'Use oven gloves or a folded dry tea towel. A wet towel conducts heat and will burn you.',
        'Open the oven door, step back for a second to let the hot air out, then reach in.',
        'Ovens vary. If yours runs hot, check at 35 minutes.',
      ],
      timers: [{ label: 'Roast (turn veg halfway)', min: 40, max: 45 }],
      techniques: ['roasting'],
      scene: [
        { a: 'has', v: 'tray', type: 'tray', spot: 'tray', items: raw },
        { a: 'oven', v: 'tray' },
        { a: 'roast', v: 'tray', tints: { chicken: ['#C98A4B', 0, 1], potato: ['#D9A54E', 0, 0.8], pepper: ['#A82A20', 0, 0.6], redonion: ['#8A4A5E', 0, 0.7] }, text: '40–45 minutes: golden and crisp' },
      ],
    },
    {
      title: 'Check it’s cooked',
      text: 'Push a knife or thermometer into the thickest part of a thigh, near the bone. It’s done when it reads at least 75 °C, or when the juices run clear with no pink, and the meat is no longer pink near the bone. Potatoes should be easy to pierce with a knife.',
      why: 'Chicken must be cooked all the way through to kill harmful bacteria. Thighs are very forgiving: they stay juicy even if they go a few minutes over, so when in doubt, give them five more minutes.',
      tips: [
        'A cheap digital probe thermometer takes all the guessing out of cooking meat. It’s a good investment.',
        'Not done? Back in for 5–10 minutes and check again.',
        'Thighs can look a little pink right at the bone even when cooked. Check the temperature or the juices.',
      ],
      techniques: ['food-safety'],
      scene: [
        { a: 'has', v: 'tray', type: 'tray', spot: 'tray', items: raw, tint: { chicken: '#C98A4B', potato: '#D9A54E', pepper: '#A82A20', redonion: '#8A4A5E' } },
        { a: 'probe', v: 'tray', tag: 'chicken' },
      ],
    },
    {
      title: 'Rest and serve',
      text: 'Let it rest on the tray for 5 minutes. Squeeze the lemon over everything. Squeeze the soft garlic out of its skins and mix it through the veg. Serve straight from the tray.',
      why: 'Resting lets the juices settle back into the meat instead of running out when you cut it. The lemon’s acidity cuts through the richness of the chicken fat and brightens everything up (see [[seasoning]]).',
      tips: [
        'Spoon the juices from the bottom of the tray over everything. That’s the best bit.',
        'Leftovers: cool, refrigerate within two hours and eat within two days. Great cold, or reheated until steaming hot.',
        'Add a bag of salad or some greens for a fuller meal.',
      ],
      techniques: ['seasoning'],
      scene: [
        { a: 'has', v: 'tray', type: 'tray', spot: 'tray', items: raw, tint: { chicken: '#C98A4B', potato: '#D9A54E', pepper: '#A82A20', redonion: '#8A4A5E' } },
        { a: 'wait', v: 'tray', focus: 'tray', text: 'Rest for 5 minutes', dur: 2.5 },
        { a: 'squeeze', v: 'tray', focus: 'tray' },
      ],
    },
  ],

  fix: {
    intro: 'Roasting is mostly about heat and space.',
    rows: [
      ['Soggy, pale veg', 'The tray was too crowded or the oven not hot enough. Spread it over two trays next time; for now, roast another 10 minutes'],
      ['Flabby chicken skin', 'Skin side up, patted dry, and on the top shelf for the last 10 minutes'],
      ['Potatoes still hard', 'Cut them smaller next time. For now, take the chicken out to rest and give the potatoes another 10 minutes'],
      ['Burnt edges', 'Your oven runs hot. Turn it down 10–20 °C next time, or check earlier'],
      ['Bland', 'Season more boldly before roasting. A pinch of salt and a squeeze of lemon at the end helps now'],
      ['Dry chicken', 'Overcooked, or breast rather than thigh. Spoon over the tray juices and serve'],
    ],
    outro: 'Write down what your oven does. Every oven is different, and knowing yours is half of roasting.',
  },

  notes: [
    { title: 'Swap it around', text: 'Almost any sturdy veg can go on the tray: carrots, sweet potato, courgette, butternut squash, broccoli (add it for the last 15 minutes). Chicken drumsticks work too. Sausages take about 30 minutes.' },
  ],
};
