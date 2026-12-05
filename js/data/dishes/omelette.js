// A folded cheese omelette. The simplest dish here: a good template to copy for a new dish.
//
// Dish file format (all text can use [[technique-id|link text]], **bold** and *italic*):
//   id, title, short, blurb            names and description
//   serves: { base, label }            ingredient amounts below are for `base` people
//   times: { prep, cook }              shown at the top
//   teaches: [technique ids]           chips at the top of the page
//   ingredients: [{ qty, unit, unit1, name, note } or { text: 'To taste', name }]
//                                      unit1 = singular form, e.g. 'clove' vs 'cloves'
//   steps: [{ title, text, why, tips: [], heat, timers: [{ label, min, max }], techniques: [], scene: [] }]
//     scene = the 3D animation: a list of pieces from js/scene/actions.js, played in order and looped.
//     { a: 'has', ... } sets up what's already in a pan at the start of the step (no animation).
//   fix: { intro, rows: [[problem, fix]], outro }
//   notes: [{ title, text }]
import { C } from '../colors.js';

export default {
  id: 'omelette',
  title: 'Folded cheese omelette',
  short: 'Omelette',
  blurb: 'Three eggs, a knob of butter and five minutes. An omelette teaches you the most important egg lesson of all: gentle heat, and taking it off before it looks finished.',
  card: 'Five minutes, three eggs. Teaches gentle heat and timing.',
  serves: { base: 1, label: '1' },
  times: { prep: '2 min', cook: '3 min', total: '5 min' },
  level: 'Easy, gets better with practice',
  swatch: ['#F6B42C', '#F7E39A', '#F3E2A9', '#6FA544'],
  teaches: ['eggs', 'heat', 'seasoning'],

  ingredients: [
    { qty: 3, name: 'Eggs', note: 'medium or large' },
    { qty: 15, unit: 'g', name: 'Butter', note: 'about a tablespoon' },
    { qty: 30, unit: 'g', name: 'Cheddar', note: 'grated, or any cheese you like' },
    { text: 'A pinch', name: 'Salt' },
    { text: 'To taste', name: 'Black pepper' },
    { text: 'Optional', name: 'Chives or spring onion', note: 'finely chopped' },
  ],

  steps: [
    {
      title: 'Beat the eggs',
      text: 'Crack the eggs into a bowl, add a pinch of salt and some pepper, and beat with a fork until the whites and yolks are completely mixed, with no streaks of clear white. Grate the cheese.',
      why: 'Evenly beaten eggs cook evenly. Streaks of white set faster than yolk, which gives you a patchy, rubbery omelette. Salting now (rather than at the end) seasons the egg all the way through.',
      tips: [
        'Crack eggs on the flat worktop rather than the bowl edge: fewer bits of shell.',
        'Got shell in the bowl? Scoop it out with a bigger piece of shell. It works better than a finger.',
        'Beat for about 30 seconds. Lift the fork: if the egg runs off in an even yellow stream, it’s ready.',
      ],
      techniques: ['eggs', 'mise-en-place'],
      scene: [
        { a: 'crack', v: 'bowl', text: 'Crack the eggs into a bowl' },
        { a: 'crack', v: 'bowl', text: 'Crack the eggs into a bowl' },
        { a: 'sprinkle', v: 'bowl', what: 'salt', focus: 'bowlsFront', n: 20, text: 'A pinch of salt' },
        { a: 'whisk', v: 'bowl' },
      ],
    },
    {
      title: 'Heat the pan and butter',
      heat: 'medium',
      text: 'Put a non-stick frying pan (about 20 cm) over a medium heat. Add the butter and swirl it around. When it has melted and the foaming starts to calm down, it’s time for the eggs.',
      why: 'Butter is a built-in thermometer. When it melts and foams, the pan is hot enough. When the foam dies down, the water in the butter has cooked off. If it goes brown and smells nutty, the pan is getting too hot for eggs.',
      tips: [
        'Medium heat, not high. Eggs cook at a much lower temperature than meat and go rubbery if blasted.',
        'Tilt the pan so the butter coats the sides a little too.',
        'If the butter browns, take the pan off the heat for 10 seconds before adding the eggs.',
      ],
      techniques: ['heat'],
      scene: [
        { a: 'heat', v: 'pan', type: 'frypan', spot: 'FL', level: 0.55, text: 'Medium' },
        { a: 'butter', v: 'pan', heat: 0.55 },
      ],
    },
    {
      title: 'Cook the eggs',
      heat: 'medium',
      text: 'Pour in the eggs. Leave them for about 20 seconds until the edges start to set. Then, with a spatula, push a set edge into the middle and tilt the pan so runny egg flows into the gap. Repeat all the way round, for about a minute, until there’s no more runny egg to flow but the top is still soft and a little wet.',
      why: 'Pushing set egg into the centre and letting raw egg run underneath cooks the omelette quickly and evenly, without leaving it in the pan long enough for the bottom to brown and toughen.',
      tips: [
        'Take your time over the push and tilt. There’s no rush at medium heat.',
        'The top should still look slightly glossy and wet when you stop. It keeps cooking from its own heat.',
        'The bottom should be pale yellow, not brown. Brown means the heat was too high (still tasty, just firmer).',
      ],
      timers: [{ label: 'Omelette', min: 1, max: 2 }],
      techniques: ['eggs'],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 0.55, liquid: { level: 0.02, color: '#F2D27A', opacity: 0.6 } },
        { a: 'eggs', v: 'pan' },
        { a: 'wait', v: 'pan', text: 'Leave it 20 seconds, until the edges set', dur: 2 },
        { a: 'swirl', v: 'pan' },
      ],
    },
    {
      title: 'Fill and fold',
      heat: 'off',
      text: 'Scatter the cheese (and chives, if using) over one half. Take the pan off the heat. Slide the spatula under the empty half and fold it over the cheese.',
      why: 'Filling only half makes folding easy and keeps the filling in. Taking the pan off the heat gives you time to fold calmly, and the trapped heat melts the cheese.',
      tips: [
        'Don’t overload it: a small handful of filling is plenty for three eggs.',
        'Other good fillings: sliced mushrooms (cook them first), ham, spinach, tomato, leftover roast veg.',
        'If it tears, don’t worry. It tastes exactly the same.',
      ],
      techniques: ['eggs'],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 0.3, liquid: { level: 0.1, color: '#F3D76E' } },
        { a: 'sprinkle', v: 'pan', what: 'cheese', n: 60, text: 'Cheese over one half' },
        { a: 'fold', v: 'pan' },
      ],
    },
    {
      title: 'Slide onto a plate',
      text: 'Tilt the pan over a plate and slide the omelette out. Eat straight away.',
      why: 'An omelette carries on cooking on a hot pan, so get it out as soon as it’s folded. It’s at its softest and best right away.',
      tips: [
        'Warm the plate first with hot water from the kettle if you want it to stay hot longer.',
        'Toast, a handful of salad leaves or a sliced tomato turn it into a proper meal.',
      ],
      techniques: [],
      scene: [
        { a: 'has', v: 'pan', type: 'frypan', heat: 0 },
        { a: 'fold', v: 'pan', dur: 1.2, text: 'Folded' },
        { a: 'slide', v: 'pan' },
      ],
    },
  ],

  fix: {
    intro: 'Most omelette problems come down to heat. Change one thing at a time.',
    rows: [
      ['Rubbery or brown on the bottom', 'Heat too high or cooked too long. Use medium heat and stop while the top is still a little wet'],
      ['Runny in the middle', 'Fold it and leave it in the pan, off the heat, for another 30 seconds'],
      ['Stuck to the pan', 'Use a non-stick pan, a little more butter, and wait for it to foam before adding the eggs'],
      ['Bland', 'Season the eggs before cooking. A pinch more salt makes a big difference'],
      ['Tore when folding', 'Fold a bit sooner, while the top is softer, and use a wide spatula'],
      ['Thin and dry', 'Your pan is too big for three eggs. Use a smaller pan, or add another egg'],
    ],
    outro: 'Your first few omelettes won’t look perfect. They will still taste good, and by the fifth one you’ll have the timing in your hands.',
  },

  notes: [
    { title: 'Make it a meal', text: 'Add buttered toast, or a simple salad of leaves and tomato with a little oil and salt. For a bigger appetite, use four eggs and a slightly bigger pan.' },
    { title: 'Eggs safety', text: 'In the UK, eggs with the British Lion stamp are fine to eat with soft, slightly runny centres. Keep eggs in the fridge and check the date.' },
  ],
};
