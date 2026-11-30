/* ============================================================
   CiviForge v3 — Civ (villes, territoire, niveaux) + Factorio
   (chaînes de production, logistique) + recherche + jeu sans fin
   ============================================================ */

"use strict";

/* ---------- Constantes ---------- */

const TILE = 48;
const COLS = 20;
const ROWS = 14;
const TICK_MS = 1000;
const MAX_CITY_LEVEL = 8;

const TERRAIN = {
  grass:  { color: "#79a852", name: "herbe" },
  forest: { color: "#5d8a44", name: "forêt" },
  stone:  { color: "#9aa0a6", name: "gisement de pierre" },
  iron:   { color: "#a0785a", name: "gisement de fer" },
  coal:   { color: "#6b7280", name: "gisement de charbon" },
  water:  { color: "#4a90d9", name: "eau" },
};

const BUILDINGS = {
  city: {
    name: "Ville", icon: "🏛️", cost: null,
    desc: "Cœur de l'empire, améliorable jusqu'au niveau 8",
  },
  road: {
    name: "Route", icon: "🛣️", cost: { wood: 1 },
    desc: "Relie les bâtiments à la ville",
  },
  farm: {
    name: "Ferme", icon: "🌾", cost: { wood: 10 },
    out: { food: 2 }, only: ["grass"],
    desc: "Produit de la nourriture",
  },
  sawmill: {
    name: "Scierie", icon: "🪓", cost: { wood: 15 },
    out: { wood: 2 }, only: ["forest"],
    desc: "Produit du bois (sur forêt)",
  },
  quarry: {
    name: "Carrière", icon: "⛏️", cost: { wood: 20 },
    out: { stone: 2 }, only: ["stone"],
    desc: "Produit de la pierre (sur gisement)",
  },
  mine: {
    name: "Mine de fer", icon: "⚒️", cost: { wood: 30, stone: 10 },
    out: { iron: 2 }, only: ["iron"],
    desc: "Produit du fer (sur gisement)",
  },
  coalmine: {
    name: "Mine de charbon", icon: "🕳️", cost: { wood: 30, stone: 10 },
    out: { coal: 2 }, only: ["coal"],
    desc: "Produit du charbon (sur gisement)",
  },
  lab: {
    name: "Laboratoire", icon: "🔬", cost: { wood: 30, stone: 20 },
    out: { science: 1 }, only: ["grass"],
    desc: "Produit 1 science",
  },
  university: {
    name: "Université", icon: "🎓", cost: { wood: 60, stone: 40, tools: 10 },
    tech: "education", out: { science: 3 }, only: ["grass"],
    desc: "Produit 3 science",
  },
  smelter: {
    name: "Fonderie", icon: "🔥", cost: { wood: 40, stone: 20 },
    out: { tools: 1 }, need: { iron: 2, wood: 2 }, only: ["grass"],
    desc: "2 fer + 2 bois → 1 outil",
  },
  brickyard: {
    name: "Briqueterie", icon: "🧱", cost: { wood: 30, stone: 20 },
    tech: "masonry", out: { bricks: 1 }, need: { stone: 2, wood: 1 }, only: ["grass"],
    desc: "2 pierre + 1 bois → 1 brique",
  },
  cement: {
    name: "Cimenterie", icon: "🏗️", cost: { wood: 40, stone: 30 },
    tech: "concrete", out: { bricks: 3 }, need: { stone: 2, coal: 1 }, only: ["grass"],
    desc: "2 pierre + 1 charbon → 3 briques (plus efficace)",
  },
  furnace: {
    name: "Haut fourneau", icon: "🏭", cost: { stone: 40, bricks: 20 },
    tech: "metallurgy", out: { steel: 1 }, need: { iron: 2, coal: 2 }, only: ["grass"],
    desc: "2 fer + 2 charbon → 1 acier",
  },
  workshop: {
    name: "Atelier", icon: "🛠️", cost: { bricks: 40, steel: 30 },
    tech: "mechanics", out: { machines: 2 }, need: { tools: 2, steel: 2 }, only: ["grass"],
    desc: "2 outils + 2 acier → 2 machines",
  },
  factory: {
    name: "Usine", icon: "🤖", cost: { bricks: 60, steel: 40, tools: 20 },
    tech: "industry", out: { machines: 1 }, need: { steel: 2, bricks: 2 }, only: ["grass"],
    desc: "2 acier + 2 briques → 1 machine",
  },
  market: {
    name: "Marché", icon: "🏪", cost: { wood: 40, bricks: 20 },
    tech: "commerce", out: { gold: 1 }, need: { food: 2 }, only: ["grass"],
    desc: "2 nourriture → 1 or",
  },
  monument: {
    name: "Monument", icon: "🗿", cost: { gold: 50, steel: 30, bricks: 60 },
    tech: "architecture", only: ["grass"],
    desc: "Grand projet : +100 de score. Bâtis-en autant que possible !",
  },
};

const TECHS = {
  masonry: {
    name: "Maçonnerie", icon: "🧱", cost: 40, req: null,
    desc: "Débloque la Briqueterie (2 pierre + 1 bois → 1 brique)",
  },
  metallurgy: {
    name: "Métallurgie", icon: "🏭", cost: 90, req: "masonry",
    desc: "Débloque le Haut fourneau (2 fer + 2 charbon → 1 acier)",
  },
  agronomy: {
    name: "Agronomie", icon: "🌾", cost: 60, req: null,
    desc: "Les fermes produisent +50% de nourriture",
  },
  logistics: {
    name: "Logistique", icon: "🚚", cost: 80, req: null,
    desc: "Les convois circulent 2× plus vite",
  },
  expansion: {
    name: "Expansion", icon: "🗺️", cost: 100, req: null,
    desc: "Les nouvelles villes coûtent 50% moins cher",
  },
  industry: {
    name: "Industrie", icon: "🤖", cost: 200, req: "metallurgy",
    desc: "Débloque l'Usine (2 acier + 2 briques → 1 machine)",
  },
  concrete: {
    name: "Béton", icon: "🏗️", cost: 120, req: "masonry",
    desc: "Débloque la Cimenterie : 3 briques par cycle au lieu d'1",
  },
  mechanics: {
    name: "Mécanique", icon: "🛠️", cost: 150, req: "industry",
    desc: "Débloque l'Atelier : 2 machines par cycle au lieu d'1",
  },
  commerce: {
    name: "Commerce", icon: "🏪", cost: 140, req: null,
    desc: "Débloque le Marché : échange 2 nourriture contre 1 or",
  },
  education: {
    name: "Éducation", icon: "🎓", cost: 200, req: "commerce",
    desc: "Débloque l'Université : 3 science par cycle au lieu d'1",
  },
  architecture: {
    name: "Architecture", icon: "🗿", cost: 300, req: "concrete",
    desc: "Débloque les Monuments : +100 de score chacun",
  },
};

const CITY_LEVEL_COSTS = {
  1: { bricks: 40 },
  2: { bricks: 80, tools: 40 },
  3: { bricks: 150, tools: 100 },
  4: { steel: 80, tools: 200 },
  5: { steel: 150, bricks: 200, gold: 20 },
  6: { steel: 250, machines: 10, gold: 40 },
  7: { machines: 30, gold: 80, steel: 400 },
};

const RES_ICON = {
  wood: "🪵", stone: "🪨", iron: "⚙️", coal: "⚫", food: "🌾",
  tools: "🔧", bricks: "🧱", steel: "🔩", science: "🔬", machines: "🤖", gold: "💰",
};
const RES_NAME = {
  wood: "bois", stone: "pierre", iron: "fer", coal: "charbon", food: "nourriture",
  tools: "outils", bricks: "briques", steel: "acier", science: "science", machines: "machines", gold: "or",
};
const CART_ICON = { ...RES_ICON };

const CITY_COST = { wood: 60, stone: 40 };
const START_RES = { wood: 30, stone: 0, iron: 0, coal: 0, food: 10, tools: 0, bricks: 0, steel: 0, science: 0, machines: 0, gold: 0 };

/* ---------- État du jeu ---------- */

let map = [];
let cities = [];
let res = { ...START_RES };
let techs = new Set();
let carts = [];
let growth = 0;
let tickCount = 0;
let paused = false;
let buildMode = null;
let hoverTile = null;
let logEntries = [];

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

/* ---------- Aides ---------- */

function rnd(n) { return Math.floor(Math.random() * n); }
function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
function isCity(x, y) { return cities.some((c) => c.x === x && c.y === y); }
function cityAt(x, y) { return cities.find((c) => c.x === x && c.y === y) || null; }
function hasTech(key) { return techs.has(key); }
function cartSpeed() { return hasTech("logistics") ? 16 : 8; }
function cityCost() {
  const cost = { ...CITY_COST };
  if (hasTech("expansion")) for (const k of Object.keys(cost)) cost[k] = Math.ceil(cost[k] / 2);
  return cost;
}
function cityRadius(c) { return 1 + c.level; }

function insideTerritory(x, y) {
  return cities.some((c) => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= cityRadius(c));
}

function productionMult() {
  let levelBonus = 0;
  for (const c of cities) levelBonus += c.level - 1;
  return Math.min(3, (1 + 0.05 * cities.reduce((s, c) => s + c.pop, 0)) * (1 + 0.05 * levelBonus));
}

function score() {
  let buildings = 0;
  let monuments = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!map[y][x].b || map[y][x].b === "road") continue;
      buildings++;
      if (map[y][x].b === "monument") monuments++;
    }
  }
  const pop = cities.reduce((s, c) => s + c.pop, 0);
  const levels = cities.reduce((s, c) => s + c.level - 1, 0);
  return pop * 2 + buildings * 5 + levels * 25 + techs.size * 20 + monuments * 100;
}

/* ---------- Génération de carte ---------- */

function blob(cx, cy, radius, terrain) {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (!inBounds(x, y)) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) > radius + rnd(2)) continue;
      if (map[y][x].t === "grass") map[y][x].t = terrain;
    }
  }
}

function genMap() {
  map = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) row.push({ t: "grass", b: null });
    map.push(row);
  }
  for (let i = 0; i < 3; i++) blob(rnd(COLS), rnd(ROWS), 1 + rnd(2), "water");
  for (let i = 0; i < 6; i++) blob(rnd(COLS), rnd(ROWS), 1 + rnd(2), "forest");
  for (let i = 0; i < 4; i++) blob(rnd(COLS), rnd(ROWS), rnd(2), "stone");
  for (let i = 0; i < 4; i++) blob(rnd(COLS), rnd(ROWS), rnd(2), "iron");
  for (let i = 0; i < 4; i++) blob(rnd(COLS), rnd(ROWS), rnd(2), "coal");
  cities = [];
  carts = [];
  res = { ...START_RES };
  techs = new Set();
  growth = 0;
  tickCount = 0;
  document.getElementById("win-banner").classList.add("hidden");
  logEntries = [];
  addLog("Nouvelle carte générée. Fonde ta première ville !", "good");
}

/* ---------- Logistique : chemins routes ↔ ville ---------- */

function findPath(sx, sy) {
  if (isCity(sx, sy)) return [{ x: sx, y: sy }];
  const prev = new Map();
  const seen = new Set([sx + "," + sy]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const key = nx + "," + ny;
      if (seen.has(key)) continue;
      const tile = map[ny][nx];
      if (!(tile.b === "road" || isCity(nx, ny))) continue;
      seen.add(key);
      prev.set(key, cur);
      if (isCity(nx, ny)) {
        const path = [];
        let step = { x: nx, y: ny };
        while (step) {
          path.unshift({ x: step.x, y: step.y });
          step = prev.get(step.x + "," + step.y);
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function isConnected(x, y) {
  return findPath(x, y) !== null;
}

/* ---------- Actions du joueur ---------- */

function costText(cost) {
  if (!cost) return "gratuit";
  return Object.entries(cost).map(([k, v]) => `${RES_ICON[k]}${v}`).join(" ");
}

function canAfford(cost) {
  if (!cost) return true;
  return Object.entries(cost).every(([k, v]) => res[k] >= v);
}

function pay(cost) {
  if (!cost) return;
  for (const [k, v] of Object.entries(cost)) res[k] -= v;
}

function clearModes() {
  buildMode = null;
  document.querySelectorAll("#buildbar button").forEach((b) => b.classList.remove("active"));
  showInfo(null);
}

function setMode(mode, btn) {
  buildMode = buildMode === mode ? null : mode;
  document.querySelectorAll("#buildbar button").forEach((b) => b.classList.remove("active"));
  if (buildMode) {
    btn.classList.add("active");
    showInfo(mode);
  } else {
    showInfo(null);
  }
}

function showInfo(mode) {
  const el = document.getElementById("info");
  if (!mode) { el.textContent = "Clique sur un bouton puis sur la carte."; return; }
  if (mode === "city") {
    el.textContent = cities.length === 0
      ? "Clique sur une case d'HERBE pour fonder ta ville (gratuit)."
      : `Clique sur une case d'herbe libre pour fonder une ville (${costText(cityCost())}).`;
  } else if (mode === "demolish") {
    el.textContent = "Clique sur un bâtiment pour le démolir (remboursement 50%).";
  } else if (mode === "upgrade") {
    if (!cities.length) { el.textContent = "Fonde d'abord une ville."; return; }
    const c = cities.reduce((a, b) => (a.level <= b.level ? a : b));
    const cost = c.level < MAX_CITY_LEVEL ? CITY_LEVEL_COSTS[c.level] : null;
    el.textContent = cost
      ? `Clique sur une ville pour l'améliorer : +1 rayon, +5% production. Coût niveau ${c.level + 1} : ${costText(cost)}`
      : "Toutes tes villes sont au niveau maximum (8).";
  } else {
    const b = BUILDINGS[mode];
    el.textContent = `${b.name} (${costText(b.cost)}) : ${b.desc}. Clique sur une case valide.`;
  }
}

function foundCity(x, y) {
  if (map[y][x].t !== "grass" || map[y][x].b) {
    addLog("Une ville doit être fondée sur une case d'herbe libre.", "bad");
    return;
  }
  if (isCity(x, y)) { addLog("Il y a déjà une ville ici.", "bad"); return; }
  const first = cities.length === 0;
  const cost = first ? null : cityCost();
  if (!canAfford(cost)) {
    addLog(`Nouvelle ville : il faut ${costText(cost)}. Continue à produire !`, "bad");
    return;
  }
  pay(cost);
  map[y][x].b = "city";
  cities.push({ x, y, level: 1, pop: first ? 3 : 1 });
  clearModes();
  addLog(first
    ? "🏛️ Première ville fondée ! Construis des routes et des bâtiments autour."
    : `🏛️ Nouvelle ville fondée ! (${costText(cost)})`, "good");
  updateHUD();
}

function placeBuilding(x, y, key) {
  const b = BUILDINGS[key];
  const tile = map[y][x];
  if (b.tech && !hasTech(b.tech)) {
    addLog(`${b.name} nécessite la technologie ${TECHS[b.tech].name} 🔬.`, "bad");
    return;
  }
  if (tile.t === "water") { addLog("Impossible de construire sur l'eau.", "bad"); return; }
  if (tile.b) { addLog("Cette case est déjà occupée.", "bad"); return; }
  if (b.only && !b.only.includes(tile.t)) {
    addLog(`${b.name} doit être construit sur : ${b.only.map((t) => TERRAIN[t].name).join(", ")}.`, "bad");
    return;
  }
  if (key !== "road" && !insideTerritory(x, y)) {
    addLog("Hors territoire ! Les bâtiments doivent être dans les cases dorées d'une ville.", "bad");
    return;
  }
  if (!canAfford(b.cost)) { addLog(`Pas assez de ressources (${costText(b.cost)}).`, "bad"); return; }
  pay(b.cost);
  tile.b = key;
  addLog(key === "monument"
    ? `🗿 Monument érigé ! +100 de score.`
    : `${b.icon} ${b.name} construit.`, "good");
  updateHUD();
}

function demolish(x, y) {
  const tile = map[y][x];
  if (!tile.b || isCity(x, y)) { addLog("Rien à démolir ici (les villes sont éternelles).", "bad"); return; }
  const b = BUILDINGS[tile.b];
  const refund = {};
  if (b.cost) {
    for (const [k, v] of Object.entries(b.cost)) refund[k] = Math.floor(v / 2);
    for (const [k, v] of Object.entries(refund)) res[k] += v;
  }
  tile.b = null;
  addLog(`💥 ${b.name} démoli${b.cost ? " (remboursé " + costText(refund) + ")" : ""}.`);
  updateHUD();
}

function upgradeCity(x, y) {
  const c = cityAt(x, y);
  if (!c) { addLog("Clique directement sur une ville 🏛️ pour l'améliorer.", "bad"); return; }
  if (c.level >= MAX_CITY_LEVEL) { addLog("Cette ville est déjà au niveau maximum (8).", "bad"); return; }
  const cost = CITY_LEVEL_COSTS[c.level];
  if (!canAfford(cost)) {
    addLog(`Améliorer en niveau ${c.level + 1} coûte ${costText(cost)}.`, "bad");
    return;
  }
  pay(cost);
  c.level++;
  clearModes();
  addLog(`⬆️ Ville améliorée au niveau ${c.level} ! Territoire élargi, production +5%.`, "good");
  updateHUD();
}

/* ---------- Recherche ---------- */

function techAvailable(key) {
  const t = TECHS[key];
  return !hasTech(key) && (!t.req || hasTech(t.req));
}

function buyTech(key) {
  const t = TECHS[key];
  if (hasTech(key)) return;
  if (t.req && !hasTech(t.req)) { addLog(`${t.name} nécessite d'abord : ${TECHS[t.req].name}.`, "bad"); return; }
  if (res.science < t.cost) { addLog(`Il faut ${t.cost} 🔬 pour rechercher ${t.name}.`, "bad"); return; }
  res.science -= t.cost;
  techs.add(key);
  addLog(`🔬 Recherche terminée : ${t.name} ! ${t.desc}`, "good");
  renderResearch();
  buildUI();
  updateHUD();
}

function renderResearch() {
  document.getElementById("science-amount").textContent = Math.floor(res.science);
  const list = document.getElementById("tech-list");
  list.innerHTML = "";
  for (const [key, t] of Object.entries(TECHS)) {
    const card = document.createElement("div");
    card.className = "tech-card" + (hasTech(key) ? " owned" : "");
    const locked = t.req && !hasTech(t.req);
    let html = `<div class="tech-head"><span>${t.icon} ${t.name}</span>`;
    if (hasTech(key)) html += `<span class="tech-state ok">✅ Débloqué</span>`;
    else if (locked) html += `<span class="tech-state lock">🔒 ${TECHS[t.req].name}</span>`;
    else html += `<span class="tech-state cost">${t.cost} 🔬</span>`;
    html += `</div><div class="tech-desc">${t.desc}</div>`;
    if (!hasTech(key) && !locked) {
      html += `<button data-tech="${key}" ${res.science < t.cost ? "disabled" : ""}>Rechercher</button>`;
    }
    card.innerHTML = html;
    list.appendChild(card);
  }
  list.querySelectorAll("button[data-tech]").forEach((btn) => {
    btn.addEventListener("click", () => buyTech(btn.dataset.tech));
  });
}

/* ---------- Simulation ---------- */

function tick() {
  if (paused) return;
  tickCount++;
  if (!cities.length) { updateHUD(); return; }

  const totalPop = cities.reduce((s, c) => s + c.pop, 0);
  const mult = productionMult();

  for (const c of cities) {
    const r = cityRadius(c);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (!inBounds(x, y)) continue;
        const tile = map[y][x];
        if (!tile.b || tile.b === "road" || tile.b === "city") continue;
        const b = BUILDINGS[tile.b];
        if (!b.out) continue;
        if (!isConnected(x, y)) continue;
        if (b.tech && !hasTech(b.tech)) continue;
        if (b.need) {
          if (!Object.entries(b.need).every(([k, v]) => res[k] >= v)) continue;
          for (const [k, v] of Object.entries(b.need)) res[k] -= v;
          const [outKey, outVal] = Object.entries(b.out)[0];
          spawnCart(x, y, outKey, outVal);
        } else {
          const [key, base] = Object.entries(b.out)[0];
          const amount = key === "food" && hasTech("agronomy") ? base * 1.5 : base;
          spawnCart(x, y, key, Math.max(1, Math.round(amount * mult)));
        }
      }
    }
  }

  res.food -= totalPop;
  if (res.food < 0) res.food = 0;

  if (res.food >= 15) {
    growth++;
    res.food -= 5;
    if (growth >= 5) {
      growth = 0;
      const c = cities[rnd(cities.length)];
      c.pop++;
      addLog(`👶 La population grandit ! (${totalPop + 1} habitants, production +5%)`, "good");
    }
  }

  updateHUD();
}

function spawnCart(x, y, key, amount) {
  const path = findPath(x, y);
  if (!path || path.length < 2) return;
  carts.push({ path, t: 0, key, amount });
}

/* ---------- Rendu ---------- */

function drawOre(x, y, color) {
  ctx.fillStyle = color;
  const spots = [[14, 14], [30, 20], [20, 32]];
  for (const [ox, oy] of spots) {
    ctx.beginPath();
    ctx.arc(x * TILE + ox, y * TILE + oy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEmoji(txt, x, y, size, alpha, px, py) {
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.font = size + "px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, px !== undefined ? px : x * TILE + TILE / 2, py !== undefined ? py : y * TILE + TILE / 2 + 1);
  ctx.restore();
}

function drawTileBase(x, y) {
  const tile = map[y][x];
  ctx.fillStyle = TERRAIN[tile.t].color;
  ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.strokeRect(x * TILE + 0.5, y * TILE + 0.5, TILE - 1, TILE - 1);

  if (insideTerritory(x, y)) {
    ctx.fillStyle = "rgba(255, 214, 80, 0.13)";
    ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  }

  if (tile.t === "forest") drawEmoji("🌲", x, y, 26);
  if (tile.t === "stone") drawEmoji("⛰️", x, y, 22);
  if (tile.t === "iron") drawOre(x, y, "#3d2f26");
  if (tile.t === "coal") drawOre(x, y, "#111418");
  if (tile.t === "water") {
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(x * TILE + 8, y * TILE + 22, TILE - 16, 3);
  }
}

function drawBuildings() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = map[y][x];
      if (!tile.b) continue;
      if (tile.b === "road") {
        ctx.fillStyle = "#b09a6e";
        ctx.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        for (let i = 0; i < 3; i++) ctx.fillRect(x * TILE + 10 + i * 10, y * TILE + TILE / 2 - 1, 6, 3);
      } else {
        const b = BUILDINGS[tile.b];
        drawEmoji(b.icon, x, y, tile.b === "city" ? 30 : 26);
        if (tile.b === "city") {
          const c = cityAt(x, y);
          if (c) {
            ctx.font = "bold 10px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            ctx.fillText(`N${c.level} 👥${c.pop}`, x * TILE + TILE / 2, y * TILE + TILE - 6);
          }
        }
        if (tile.b !== "city" && b.out && !isConnected(x, y)) drawEmoji("⚠️", x, y, 14);
      }
    }
  }
}

function drawCarts(dt) {
  const speed = cartSpeed();
  for (const cart of carts) {
    cart.t += dt * speed;
    const maxT = cart.path.length - 1;
    if (cart.t >= maxT) {
      res[cart.key] += cart.amount;
      cart.done = true;
      continue;
    }
    const i = Math.floor(cart.t);
    const frac = cart.t - i;
    const a = cart.path[i];
    const bpos = cart.path[i + 1];
    const px = (a.x + (bpos.x - a.x) * frac) * TILE + TILE / 2;
    const py = (a.y + (bpos.y - a.y) * frac) * TILE + TILE / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20,24,31,0.85)";
    ctx.fill();
    ctx.font = "14px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CART_ICON[cart.key], px, py + 1);
    ctx.restore();
  }
  carts = carts.filter((c) => !c.done);
}

function drawHover() {
  if (!hoverTile || !buildMode) return;
  const { x, y } = hoverTile;
  const tile = map[y][x];
  let ok = true;
  if (buildMode === "city") ok = tile.t === "grass" && !tile.b;
  else if (buildMode === "demolish") ok = !!tile.b && !isCity(x, y);
  else if (buildMode === "upgrade") ok = isCity(x, y);
  else {
    const b = BUILDINGS[buildMode];
    ok = tile.t !== "water" && !tile.b && (!b.only || b.only.includes(tile.t)) && (buildMode === "road" || insideTerritory(x, y));
  }
  ctx.fillStyle = ok ? "rgba(125, 201, 94, 0.4)" : "rgba(224, 86, 79, 0.4)";
  ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  if (buildMode === "upgrade" && ok) {
    ctx.strokeStyle = "#e8a33d";
    ctx.lineWidth = 3;
    ctx.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    ctx.lineWidth = 1;
  } else if (buildMode !== "demolish" && buildMode !== "upgrade") {
    drawEmoji(BUILDINGS[buildMode].icon, x, y, 26, 0.6);
  }
}

function draw() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - (draw.last || now)) / 1000);
  draw.last = now;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTileBase(x, y);
  drawBuildings();
  drawCarts(paused ? 0 : dt);
  drawHover();
  requestAnimationFrame(draw);
}

/* ---------- HUD & journal ---------- */

function updateHUD() {
  for (const key of Object.keys(RES_ICON)) {
    const el = document.getElementById("r-" + key);
    if (el) el.textContent = Math.floor(res[key]);
  }
  document.getElementById("r-pop").textContent = cities.reduce((s, c) => s + c.pop, 0);
  document.getElementById("r-score").textContent = score();

  for (const key of Object.keys(BUILDINGS)) {
    if (key === "city") continue;
    const btn = document.getElementById("bb-" + key);
    if (!btn) continue;
    const b = BUILDINGS[key];
    btn.disabled = (b.tech && !hasTech(b.tech)) || !canAfford(b.cost);
    btn.title = b.tech && !hasTech(b.tech) ? `Nécessite : ${TECHS[b.tech].name}` : b.desc;
    const lockEl = btn.querySelector(".bname");
    if (lockEl && b.tech) {
      lockEl.textContent = `${b.icon} ${b.name}${hasTech(b.tech) ? "" : " 🔒"}`;
    }
  }
  const cityBtn = document.getElementById("btn-city");
  if (cityBtn) {
    cityBtn.disabled = !(cities.length === 0 || canAfford(cityCost()));
    cityBtn.querySelector(".bcost").textContent = cities.length === 0 ? "gratuit" : costText(cityCost());
  }
  const researchBtn = document.getElementById("btn-research");
  if (researchBtn) {
    researchBtn.querySelector(".bcost").textContent = `${Math.floor(res.science)} 🔬`;
  }
}

function addLog(msg, cls) {
  logEntries.unshift({ msg, cls, time: tickCount });
  if (logEntries.length > 30) logEntries.pop();
  const ul = document.getElementById("log");
  ul.innerHTML = "";
  for (const e of logEntries) {
    const li = document.createElement("li");
    if (e.cls) li.className = e.cls;
    li.textContent = `[t${e.time}] ${e.msg}`;
    ul.appendChild(li);
  }
}

/* ---------- Interface ---------- */

function buildUI() {
  const bar = document.getElementById("buildbar");
  bar.innerHTML = "";

  const cityBtn = document.createElement("button");
  cityBtn.id = "btn-city";
  cityBtn.innerHTML = `<span class="bname">🏛️ Fonder une ville</span><span class="bcost">gratuit</span>`;
  cityBtn.addEventListener("click", () => setMode("city", cityBtn));
  bar.appendChild(cityBtn);

  const upgradeBtn = document.createElement("button");
  upgradeBtn.id = "bb-upgrade";
  upgradeBtn.innerHTML = `<span class="bname">⬆️ Améliorer ville</span><span class="bcost">jusqu'au niv. 8</span>`;
  upgradeBtn.addEventListener("click", () => setMode("upgrade", upgradeBtn));
  bar.appendChild(upgradeBtn);

  const order = ["road", "farm", "sawmill", "quarry", "mine", "coalmine", "lab", "university",
    "smelter", "brickyard", "cement", "furnace", "workshop", "factory", "market", "monument"];
  for (const key of order) {
    const b = BUILDINGS[key];
    const btn = document.createElement("button");
    btn.id = "bb-" + key;
    btn.innerHTML = `<span class="bname">${b.icon} ${b.name}${b.tech && !hasTech(b.tech) ? " 🔒" : ""}</span><span class="bcost">${costText(b.cost)}</span>`;
    btn.addEventListener("click", () => setMode(key, btn));
    bar.appendChild(btn);
  }

  const demoBtn = document.createElement("button");
  demoBtn.id = "bb-demolish";
  demoBtn.innerHTML = `<span class="bname">💥 Démolir</span><span class="bcost">+50%</span>`;
  demoBtn.addEventListener("click", () => setMode("demolish", demoBtn));
  bar.appendChild(demoBtn);

  const researchBtn = document.createElement("button");
  researchBtn.id = "btn-research";
  researchBtn.innerHTML = `<span class="bname">🔬 Recherche</span><span class="bcost">${Math.floor(res.science)} 🔬</span>`;
  researchBtn.addEventListener("click", () => {
    renderResearch();
    document.getElementById("research-modal").classList.remove("hidden");
  });
  bar.appendChild(researchBtn);

  updateHUD();
}

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width;
  const sy = canvas.height / rect.height;
  return {
    x: Math.floor(((e.clientX - rect.left) * sx) / TILE),
    y: Math.floor(((e.clientY - rect.top) * sy) / TILE),
  };
}

canvas.addEventListener("mousemove", (e) => {
  const p = canvasPos(e);
  hoverTile = inBounds(p.x, p.y) ? p : null;
});
canvas.addEventListener("mouseleave", () => { hoverTile = null; });
canvas.addEventListener("click", (e) => {
  const p = canvasPos(e);
  if (!inBounds(p.x, p.y) || !buildMode) return;
  if (buildMode === "city") foundCity(p.x, p.y);
  else if (buildMode === "demolish") demolish(p.x, p.y);
  else if (buildMode === "upgrade") upgradeCity(p.x, p.y);
  else placeBuilding(p.x, p.y, buildMode);
});

document.getElementById("btn-pause").addEventListener("click", (e) => {
  paused = !paused;
  e.target.textContent = paused ? "▶ Reprendre" : "⏸ Pause";
  e.target.classList.toggle("active", paused);
});

document.getElementById("btn-newmap").addEventListener("click", () => {
  if (confirm("Générer une nouvelle carte ? La partie en cours sera perdue.")) {
    genMap();
    buildUI();
  }
});

document.getElementById("btn-help").addEventListener("click", () => {
  document.getElementById("help-modal").classList.remove("hidden");
});

document.getElementById("btn-close-help").addEventListener("click", () => {
  document.getElementById("help-modal").classList.add("hidden");
});

document.getElementById("btn-close-research").addEventListener("click", () => {
  document.getElementById("research-modal").classList.add("hidden");
});

/* ---------- Démarrage ---------- */

genMap();
buildUI();
updateHUD();
requestAnimationFrame(draw);
setInterval(tick, TICK_MS);
