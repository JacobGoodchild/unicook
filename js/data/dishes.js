// The list of dishes on the site, in the order they appear.
//
// To add a dish:
//   1. Copy one of the files in js/data/dishes/ (omelette.js is a short, simple example)
//      and give it a new id, e.g. js/data/dishes/chilli.js with id: 'chilli'.
//   2. Import it below and add it to the DISHES list.
//   That's it: it gets its own page at dish.html?d=<id>, and a card on the home page.
//   Preview any animation sequence in lab.html.
import bolognese from './dishes/bolognese.js';
import omelette from './dishes/omelette.js';
import friedRice from './dishes/fried-rice.js';
import traybake from './dishes/traybake.js';
import dal from './dishes/dal.js';

export const DISHES = [bolognese, omelette, friedRice, traybake, dal];

export const dishById = Object.fromEntries(DISHES.map((d) => [d.id, d]));
