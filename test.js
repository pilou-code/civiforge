// Test headless de la logique de CiviForge v3 : simule le DOM et le canvas.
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
    title: "",
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {},
    appendChild() {},
    querySelectorAll() { return []; },
    querySelector() { return fakeEl(id + "-child"); },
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
const deliver = () => { for (let i = 0; i < 200; i++) drawCarts(0.2); };
const science = (n) => { res.science = n; };

// Carte maîtrisée — ville en (5,5)
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) setT(x, y, "grass");
setT(5, 3, "forest");
setT(3, 4, "iron");
setT(7, 3, "coal");
setT(7, 5, "stone");

foundCity(5, 5);
assert(cities.length === 1, "ville fondée");
assert(typeof won === "undefined", "aucune condition de victoire (jeu sans fin)");

res.wood = 500; res.stone = 500; res.iron = 50; res.coal = 50;
placeBuilding(5, 4, "road");
placeBuilding(4, 4, "road");
placeBuilding(6, 4, "road");
placeBuilding(7, 4, "road");
placeBuilding(8, 4, "road");
placeBuilding(9, 4, "road");
placeBuilding(6, 5, "road");
placeBuilding(6, 3, "road");
placeBuilding(5, 6, "road");
placeBuilding(5, 3, "sawmill");
placeBuilding(3, 4, "mine");
placeBuilding(7, 5, "quarry");
placeBuilding(7, 3, "coalmine");
placeBuilding(4, 5, "lab");
assert(isConnected(7, 3) && isConnected(4, 5), "réseau routier complet");

tick();
deliver();
assert(res.science >= 1, "laboratoire produit de la science");

/* --- Briques --- */
science(100);
buyTech("masonry");
placeBuilding(6, 6, "brickyard");
const bricks0 = res.bricks;
tick();
deliver();
assert(res.bricks === bricks0 + 1, "briqueterie : 2 pierre + 1 bois → 1 brique");

/* --- Acier --- */
science(200);
buyTech("metallurgy");
res.bricks = 100;
placeBuilding(4, 3, "furnace");
const steel0 = res.steel;
tick();
deliver();
assert(res.steel === steel0 + 1, "haut fourneau : 2 fer + 2 charbon → 1 acier");

/* --- Niveaux de ville --- */
res.bricks = 100;
upgradeCity(5, 5);
assert(cities[0].level === 2 && cityRadius(cities[0]) === 3, "ville niveau 2, rayon 3");
res.bricks = 200; res.tools = 100;
upgradeCity(5, 5);
assert(cities[0].level === 3, "ville niveau 3");

/* --- Plusieurs villes --- */
foundCity(14, 10);
assert(cities.length === 2, "seconde ville fondée (payante)");

/* --- Machines --- */
science(300);
buyTech("industry");
res.steel = 100; res.bricks = 100; res.tools = 100;
placeBuilding(9, 3, "factory");
const machines0 = res.machines;
tick();
deliver();
assert(res.machines === machines0 + 1, "usine : 2 acier + 2 briques → 1 machine");

/* --- Cimenterie (Béton) --- */
science(200);
buyTech("concrete");
demolish(6, 6);
demolish(9, 3);
demolish(4, 3);
placeBuilding(8, 3, "cement");
res.stone = 50; res.coal = 50;
const bricks1 = res.bricks;
tick();
deliver();
assert(res.bricks === bricks1 + 3, "cimenterie : 2 pierre + 1 charbon → 3 briques");

/* --- Atelier (Mécanique) --- */
science(200);
buyTech("mechanics");
demolish(8, 3);
placeBuilding(9, 5, "workshop");
res.tools = 50; res.steel = 50;
const machines1 = res.machines;
tick();
deliver();
assert(res.machines === machines1 + 2, "atelier : 2 outils + 2 acier → 2 machines");

/* --- Marché (Commerce) → or --- */
science(200);
buyTech("commerce");
placeBuilding(5, 7, "market");
res.food = 100;
const gold0 = res.gold;
tick();
deliver();
assert(res.gold === gold0 + 1, "marché : 2 nourriture → 1 or");

/* --- Université (Éducation) --- */
science(300);
buyTech("education");
placeBuilding(4, 6, "university");
res.science = 10;
tick();
deliver();
assert(res.science >= 13, "université : 3 science par cycle (+ labo)");

/* --- Monument (Architecture) → score --- */
science(400);
buyTech("architecture");
res.gold = 50; res.steel = 100; res.bricks = 100;
const scoreBefore = score();
placeBuilding(8, 6, "monument");
assert(B(8, 6) === "monument", "monument érigé");
assert(score() === scoreBefore + 105, "monument : +105 de score (100 monument + 5 bâtiment)");

/* --- Score général --- */
assert(score() > 100, "score global calculé (population, bâtiments, techs, niveaux)");

/* --- Niveau 5 : l'or entre en jeu --- */
res.steel = 200; res.bricks = 300; res.gold = 50; res.tools = 300;
upgradeCity(5, 5);
res.steel = 200; res.bricks = 300; res.gold = 50;
upgradeCity(5, 5);
assert(cities[0].level === 5 && cityRadius(cities[0]) === 6, "ville niveau 5, rayon 6");

/* --- Effets des technologies --- */
techs = new Set(["agronomy"]);
res.food = 0;
tick();
assert(carts.every(c => c.key !== "food" || c.amount === 3), "Agronomie : ferme produit 3");
techs = new Set(["logistics"]);
assert(cartSpeed() === 16, "Logistique : convois 2x plus rapides");
techs = new Set(["expansion"]);
assert(cityCost().wood === 30 && cityCost().stone === 20, "Expansion : ville 50% moins chère");
techs = new Set();

console.log("\\nTOUS LES TESTS V3 PASSENT ✔");
`;

try {
  eval(src + tests);
} catch (err) {
  console.error("ERREUR:", err);
  process.exit(1);
}
