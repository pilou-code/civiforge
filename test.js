// Test headless de la logique de CiviForge v2 : simule le DOM et le canvas.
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

// Carte maîtrisée — ville en (5,5), rayon 2
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) setT(x, y, "grass");
setT(5, 3, "forest");
setT(3, 4, "iron");
setT(7, 3, "coal");
setT(7, 5, "stone");

foundCity(5, 5);
assert(cities.length === 1 && cities[0].level === 1, "ville niveau 1 fondée");

res.wood = 500; res.stone = 500; res.iron = 50; res.coal = 50;
placeBuilding(5, 4, "road");
placeBuilding(5, 3, "sawmill");
assert(isConnected(5, 3), "scierie connectée");

placeBuilding(4, 4, "road");
placeBuilding(3, 4, "mine");
assert(B(3, 4) === "mine", "mine de fer posée et connectée");

tick();
deliver();
assert(res.wood > 500 - 4 - 30 - 30 - 10 - 1, "bois produit et livré");

/* --- Chaîne briques : verrouillée sans Maçonnerie --- */
placeBuilding(6, 5, "road");
placeBuilding(6, 4, "road");
placeBuilding(7, 5, "quarry");
placeBuilding(6, 3, "brickyard");
assert(B(6, 3) === null, "briqueterie refusée sans tech Maçonnerie");

res.science = 100;
buyTech("masonry");
assert(hasTech("masonry") && res.science === 60, "Maçonnerie recherchée (40 science)");

placeBuilding(6, 3, "brickyard");
assert(B(6, 3) === "brickyard", "briqueterie posée après débloquage");
const bricksBefore = res.bricks;
tick();
deliver();
assert(res.bricks === bricksBefore + 1, "briques produites (2 pierre + 1 bois → 1 brique)");

/* --- Métallurgie → acier --- */
res.science = 200;
buyTech("metallurgy");
assert(hasTech("metallurgy"), "Métallurgie recherchée");
placeBuilding(7, 4, "road");
placeBuilding(8, 4, "road");
placeBuilding(9, 4, "road");
placeBuilding(7, 3, "coalmine");
res.bricks = 100;
placeBuilding(4, 3, "furnace");
assert(B(7, 3) === "coalmine" && isConnected(7, 3), "mine de charbon posée et connectée");
assert(B(4, 3) === "furnace", "haut fourneau posé");
const steelBefore = res.steel;
tick();
deliver();
assert(res.steel === steelBefore + 1, "acier produit (2 fer + 2 charbon → 1 acier)");

/* --- Niveaux de ville --- */
res.bricks = 100;
upgradeCity(5, 5);
assert(cities[0].level === 2, "ville améliorée au niveau 2");
assert(cityRadius(cities[0]) === 3, "rayon de territoire élargi à 3");
setT(9, 9, "iron");
placeBuilding(8, 8, "road");
assert(B(8, 8) === "road", "route posée dans le territoire étendu");
res.bricks = 100; res.tools = 100;
upgradeCity(5, 5);
assert(cities[0].level === 3, "ville niveau 3 (briques + outils)");

/* --- Plusieurs villes : première gratuite, suivantes payantes --- */
foundCity(14, 10);
assert(cities.length === 2 && cities[1].level === 1, "seconde ville fondée (payante)");

/* --- Industrie → machines → victoire --- */
res.science = 300;
buyTech("industry");
assert(hasTech("industry"), "Industrie recherchée");
res.steel = 100; res.bricks = 100; res.tools = 100;
placeBuilding(9, 3, "factory");
assert(B(9, 3) === "factory" && isConnected(9, 3), "usine posée et connectée");
tick();
deliver();
assert(res.machines >= 1, "machines produites (2 acier + 2 briques → 1 machine)");
res.machines = 10;
tick();
assert(won === true, "victoire à 10 machines");

/* --- Effets des technologies --- */
techs = new Set(["agronomy"]);
tick();
assert(carts.every(c => c.key !== "food" || c.amount === 3), "Agronomie : ferme produit 3 au lieu de 2");
techs = new Set();
assert(cartSpeed() === 8, "vitesse convoi normale sans Logistique");
techs = new Set(["logistics"]);
assert(cartSpeed() === 16, "Logistique : convois 2x plus rapides");
techs = new Set();

/* --- Expansion : ville moins chère --- */
techs = new Set(["expansion"]);
assert(cityCost().wood === 30 && cityCost().stone === 20, "Expansion : ville 50% moins chère");
techs = new Set();

/* --- Laboratoire produit de la science --- */
res.science = 0;
placeBuilding(4, 5, "lab");
tick();
deliver();
assert(res.science >= 1, "laboratoire produit de la science");

console.log("\\nTOUS LES TESTS V2 PASSENT ✔");
`;

try {
  eval(src + tests);
} catch (err) {
  console.error("ERREUR:", err);
  process.exit(1);
}
