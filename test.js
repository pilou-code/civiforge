// Test headless de la logique de CiviForge : simule le DOM et le canvas.
const fs = require("fs");
const path = require("path");

const ctx2d = new Proxy({}, {
  get: (t, prop) => {
    if (prop === "measureText") return () => ({ width: 0 });
    if (typeof prop === "string") return () => undefined;
    return undefined;
  },
  set: () => true,
});

function fakeEl(id) {
  return {
    id,
    textContent: "",
    innerHTML: "",
    disabled: false,
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {},
    appendChild() {},
    style: {},
    width: 960,
    height: 672,
    getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 672 }),
  };
}

const els = {};
global.document = {
  getElementById(id) { if (!els[id]) els[id] = fakeEl(id); return els[id]; },
  createElement() { return fakeEl("created"); },
  querySelectorAll() { return []; },
};
global.requestAnimationFrame = () => 0;
global.setInterval = () => 0;
global.confirm = () => true;
global.window = global;

const src = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");

const tests = `
const assert = (cond, msg) => { if (!cond) { console.error("ECHEC: " + msg); process.exit(1); } console.log("OK: " + msg); };
const setT = (x, y, t) => { map[y][x].t = t; map[y][x].b = null; };
const B = (x, y) => map[y][x].b;

// Carte maîtrisée : ville en (5,5), route au nord, scierie sur forêt, mine sur fer
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) setT(x, y, "grass");
setT(5, 3, "forest");
setT(3, 4, "iron");

foundCity(5, 5);
assert(cities.length === 1 && cities[0].pop === 3, "ville fondée avec 3 habitants");
assert(B(5, 5) === "city", "case ville posée");
assert(insideTerritory(4, 4) && !insideTerritory(0, 0), "territoire rayon 2");

res.wood = 100;
placeBuilding(5, 3, "sawmill");
assert(B(5, 3) === "sawmill", "scierie posée sur la forêt (même sans route)");
assert(!isConnected(5, 3), "scierie non connectée sans route");

tick();
for (let i = 0; i < 100; i++) drawCarts(0.2);
assert(carts.length === 0, "aucune production sans connexion");

placeBuilding(5, 4, "road");
assert(B(5, 4) === "road", "route posée");
assert(isConnected(5, 3), "scierie connectée via la route");

res.stone = 50;
placeBuilding(4, 4, "road");
placeBuilding(4, 5, "road");
placeBuilding(3, 4, "mine");
assert(B(3, 4) === "mine" && isConnected(3, 4), "mine posée (dans territoire) et connectée");

placeBuilding(3, 2, "mine");
assert(B(3, 2) === null, "mine refusée hors territoire");

const woodBefore = res.wood;
tick();
assert(carts.length >= 2, "convois générés au tick (" + carts.length + ")");

for (let i = 0; i < 100; i++) drawCarts(0.2);
assert(res.wood > woodBefore, "le bois livré augmente le stock");
assert(carts.length === 0, "convois livrés puis supprimés");

res.iron = 10; res.wood = 100; res.tools = 0;
placeBuilding(4, 3, "smelter");
assert(B(4, 3) === "smelter", "fonderie posée sur l'herbe");
tick();
assert(res.iron <= 8, "la fonderie consomme du fer");
for (let i = 0; i < 100; i++) drawCarts(0.2);
assert(res.tools >= 1, "outils produits et livrés");

res.food = 100;
const popBefore = cities[0].pop;
for (let i = 0; i < 40; i++) tick();
assert(cities[0].pop > popBefore, "population en croissance avec surplus de nourriture");

res.tools = 30;
tick();
assert(won === true, "victoire à 25 outils");

res.wood = 100;
placeBuilding(6, 5, "farm");
assert(B(6, 5) === "farm", "ferme posée");
const woodAfter = res.wood;
demolish(6, 5);
assert(B(6, 5) === null && res.wood === woodAfter + 5, "démolition rembourse 50%");

console.log("\\nTOUS LES TESTS PASSENT ✔");
`;

try {
  eval(src + tests);
} catch (err) {
  console.error("ERREUR:", err);
  process.exit(1);
}
