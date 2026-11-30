/* ============================================================
   CiviForge — mélange Civ (villes, territoire) + Factorio (logistique)
   ============================================================ */

"use strict";

/* ---------- Constantes ---------- */

const TILE = 48;
const COLS = 20;
const ROWS = 14;
const TICK_MS = 1000;
const CART_SPEED = 8; // cases par seconde
const WIN_TOOLS = 25;
const CITY_RADIUS = 2;

const TERRAIN = {
  grass:  { color: "#79a852", name: "herbe" },
  forest: { color: "#5d8a44", name: "forêt" },
  stone:  { color: "#9aa0a6", name: "gisement de pierre" },
  iron:   { color: "#a0785a", name: "gisement de fer" },
  water:  { color: "#4a90d9", name: "eau" },
};

const BUILDINGS = {
  city: {
    name: "Ville", icon: "🏛️", cost: null,
    desc: "Cœur de l'empire",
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
    name: "Mine", icon: "⚒️", cost: { wood: 30, stone: 10 },
    out: { iron: 2 }, only: ["iron"],
    desc: "Produit du fer (sur gisement)",
  },
  smelter: {
    name: "Fonderie", icon: "🔥", cost: { wood: 40, stone: 20 },
    out: { tools: 1 }, need: { iron: 2, wood: 2 }, only: ["grass"],
    desc: "2 fer + 2 bois → 1 outil",
  },
};

const CART_ICON = { food: "🌾", wood: "🪵", stone: "🪨", iron: "⚙️", tools: "🔧" };
const RES_ICON = { wood: "🪵", stone: "🪨", iron: "⚙️", food: "🌾", tools: "🔧" };
const RES_NAME = { wood: "bois", stone: "pierre", iron: "fer", food: "nourriture", tools: "outils" };

const CITY_COST = { wood: 60, stone: 40 };
const START_RES = { wood: 30, stone: 0, iron: 0, food: 10, tools: 0 };

/* ---------- État du jeu ---------- */

let map = [];
let cities = [];
let res = { ...START_RES };
let carts = [];
let growth = 0;
let tickCount = 0;
let paused = false;
let won = false;
let buildMode = null; // 'city' | 'demolish' | clé de BUILDINGS
let hoverTile = null;
let logEntries = [];

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

/* ---------- Génération de carte ---------- */

function rnd(n) { return Math.floor(Math.random() * n); }

function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }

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
  for (let i = 0; i < 4; i++) blob(rnd(COLS), rnd(ROWS), 0 + rnd(2), "stone");
  for (let i = 0; i < 4; i++) blob(rnd(COLS), rnd(ROWS), 0 + rnd(2), "iron");
  cities = [];
  carts = [];
  res = { ...START_RES };
  growth = 0;
  tickCount = 0;
  won = false;
  document.getElementById("win-banner").classList.add("hidden");
  logEntries = [];
  addLog("Nouvelle carte générée. Fonde ta première ville !", "good");
}

/* ---------- Territoire & connexion ---------- */

function isCity(x, y) { return cities.some((c) => c.x === x && c.y === y); }

function insideTerritory(x, y) {
  return cities.some((c) => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= CITY_RADIUS);
}

function nearestCity(x, y) {
  let best = null, bestD = Infinity;
  for (const c of cities) {
    const d = Math.max(Math.abs(c.x - x), Math.abs(c.y - y));
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

/* Recherche du chemin route → ville le plus court (BFS) */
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
      const passable = tile.b === "road" || isCity(nx, ny);
      if (!passable) continue;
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
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (inBounds(nx, ny) && (map[ny][nx].b === "road" || isCity(nx, ny))) return true;
  }
  return false;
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

function setMode(mode, btn) {
  buildMode = buildMode === mode ? null : mode;
  document.querySelectorAll("#buildbar button, #btn-city").forEach((b) => b.classList.remove("active"));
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
      : `Clique sur une case d'herbe pour fonder une ville (${costText(CITY_COST)}).`;
  } else if (mode === "demolish") {
    el.textContent = "Clique sur un bâtiment pour le démolir (remboursement 50%).";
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
  const cost = cities.length === 0 ? null : CITY_COST;
  if (!canAfford(cost)) { addLog(`Pas assez de ressources pour une nouvelle ville (${costText(CITY_COST)}).`, "bad"); return; }
  pay(cost);
  map[y][x].b = "city";
  cities.push({ x, y, pop: cities.length === 0 ? 3 : 1 });
  buildMode = null;
  document.querySelectorAll("#buildbar button, #btn-city").forEach((b) => b.classList.remove("active"));
  showInfo(null);
  addLog(cities.length === 1 ? "🏛️ Première ville fondée ! Construis des routes et des bâtiments autour." : "🏛️ Nouvelle ville fondée !", "good");
  updateHUD();
}

function placeBuilding(x, y, key) {
  const b = BUILDINGS[key];
  const tile = map[y][x];
  if (tile.t === "water") { addLog("Impossible de construire sur l'eau.", "bad"); return; }
  if (tile.b) { addLog("Cette case est déjà occupée.", "bad"); return; }
  if (b.only && !b.only.includes(tile.t)) {
    addLog(`${b.name} doit être construit sur : ${b.only.map((t) => TERRAIN[t].name).join(", ")}.`, "bad");
    return;
  }
  if (key !== "road" && !insideTerritory(x, y)) {
    addLog("Hors territoire ! Les bâtiments doivent être près d'une ville (cases dorées).", "bad");
    return;
  }
  if (!canAfford(b.cost)) { addLog(`Pas assez de ressources (${costText(b.cost)}).`, "bad"); return; }
  pay(b.cost);
  tile.b = key;
  addLog(`${b.icon} ${b.name} construit.`, "good");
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

/* ---------- Simulation ---------- */

function tick() {
  if (paused) return;
  tickCount++;
  const totalPop = cities.reduce((s, c) => s + c.pop, 0);
  if (!cities.length) return;

  const mult = Math.min(2, 1 + 0.05 * totalPop);

  for (const c of cities) {
    for (let dy = -CITY_RADIUS; dy <= CITY_RADIUS; dy++) {
      for (let dx = -CITY_RADIUS; dx <= CITY_RADIUS; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (!inBounds(x, y)) continue;
        const tile = map[y][x];
        if (!tile.b || tile.b === "road" || tile.b === "city") continue;
        const b = BUILDINGS[tile.b];
        if (!isConnected(x, y)) continue;
        if (b.need) {
          const hasAll = Object.entries(b.need).every(([k, v]) => res[k] >= v);
          if (!hasAll) continue;
          for (const [k, v] of Object.entries(b.need)) res[k] -= v;
          spawnCart(x, y, "tools", b.out.tools);
        } else {
          const [key, base] = Object.entries(b.out)[0];
          spawnCart(x, y, key, Math.max(1, Math.round(base * mult)));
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

  if (!won && res.tools >= WIN_TOOLS) {
    won = true;
    document.getElementById("win-banner").classList.remove("hidden");
    addLog("🎉 VICTOIRE ! Ton empire produit 25 outils !", "good");
  }

  updateHUD();
}

function spawnCart(x, y, key, amount) {
  const path = findPath(x, y);
  if (!path || path.length < 2) return;
  carts.push({ path, t: 0, key, amount });
}

/* ---------- Rendu ---------- */

function tileColor(tile) {
  return TERRAIN[tile.t].color;
}

function drawTileBase(x, y) {
  const tile = map[y][x];
  ctx.fillStyle = tileColor(tile);
  ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.strokeRect(x * TILE + 0.5, y * TILE + 0.5, TILE - 1, TILE - 1);

  if (insideTerritory(x, y)) {
    ctx.fillStyle = "rgba(255, 214, 80, 0.13)";
    ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  }

  if (tile.t === "forest") drawEmoji("🌲", x, y, 26);
  if (tile.t === "stone") { drawEmoji("⛰️", x, y, 22); }
  if (tile.t === "iron") drawOre(x, y);
  if (tile.t === "water") {
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(x * TILE + 8, y * TILE + 22, TILE - 16, 3);
  }
}

function drawOre(x, y) {
  ctx.fillStyle = "#3d2f26";
  const spots = [[14, 14], [30, 20], [20, 32]];
  for (const [ox, oy] of spots) {
    ctx.beginPath();
    ctx.arc(x * TILE + ox, y * TILE + oy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEmoji(txt, x, y, size, alpha) {
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.font = size + "px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, x * TILE + TILE / 2, y * TILE + TILE / 2 + 1);
  ctx.restore();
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
          const c = cities.find((cc) => cc.x === x && cc.y === y);
          if (c) {
            ctx.font = "bold 11px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            const label = "👥" + c.pop;
            ctx.fillText(label, x * TILE + TILE / 2, y * TILE + TILE - 6);
          }
        }
        if (tile.b !== "city" && !isConnected(x, y)) drawEmoji("⚠️", x, y, 14);
      }
    }
  }
}

function drawCarts(dt) {
  for (const cart of carts) {
    cart.t += dt * CART_SPEED;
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
  else {
    const b = BUILDINGS[buildMode];
    ok = tile.t !== "water" && !tile.b && (!b.only || b.only.includes(tile.t)) && (buildMode === "road" || insideTerritory(x, y));
  }
  ctx.fillStyle = ok ? "rgba(125, 201, 94, 0.4)" : "rgba(224, 86, 79, 0.4)";
  ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
  if (buildMode !== "demolish") {
    const icon = buildMode === "city" ? "🏛️" : BUILDINGS[buildMode].icon;
    drawEmoji(icon, x, y, 26, 0.6);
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
  document.getElementById("r-wood").textContent = Math.floor(res.wood);
  document.getElementById("r-stone").textContent = Math.floor(res.stone);
  document.getElementById("r-iron").textContent = Math.floor(res.iron);
  document.getElementById("r-food").textContent = Math.floor(res.food);
  document.getElementById("r-tools").textContent = Math.floor(res.tools);
  document.getElementById("r-pop").textContent = cities.reduce((s, c) => s + c.pop, 0);

  for (const key of Object.keys(BUILDINGS)) {
    if (key === "city") continue;
    const btn = document.getElementById("bb-" + key);
    if (btn) btn.disabled = !canAfford(BUILDINGS[key].cost);
  }
  const cityBtn = document.getElementById("btn-city");
  if (cityBtn) cityBtn.disabled = !(cities.length === 0 || canAfford(CITY_COST));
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

  const cityBtn = document.createElement("button");
  cityBtn.id = "btn-city";
  cityBtn.innerHTML = `<span class="bname">🏛️ Fonder une ville</span><span class="bcost">${costText(null)}</span>`;
  cityBtn.addEventListener("click", () => setMode("city", cityBtn));
  bar.appendChild(cityBtn);

  const order = ["road", "farm", "sawmill", "quarry", "mine", "smelter"];
  for (const key of order) {
    const b = BUILDINGS[key];
    const btn = document.createElement("button");
    btn.id = "bb-" + key;
    btn.innerHTML = `<span class="bname">${b.icon} ${b.name}</span><span class="bcost">${costText(b.cost)}</span>`;
    btn.addEventListener("click", () => setMode(key, btn));
    bar.appendChild(btn);
  }

  const demoBtn = document.createElement("button");
  demoBtn.id = "bb-demolish";
  demoBtn.innerHTML = `<span class="bname">💥 Démolir</span><span class="bcost">+50%</span>`;
  demoBtn.addEventListener("click", () => setMode("demolish", demoBtn));
  bar.appendChild(demoBtn);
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
    updateHUD();
  }
});

document.getElementById("btn-help").addEventListener("click", () => {
  document.getElementById("help-modal").classList.remove("hidden");
});

document.getElementById("btn-close-help").addEventListener("click", () => {
  document.getElementById("help-modal").classList.add("hidden");
});

/* ---------- Démarrage ---------- */

genMap();
buildUI();
updateHUD();
requestAnimationFrame(draw);
setInterval(tick, TICK_MS);
