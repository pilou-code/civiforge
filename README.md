# ⚙️ CiviForge

Un jeu web 2D qui mélange **Civilization** (carte à cases, villes, territoire, niveaux) et **Factorio / Satisfactory** (chaînes de production, logistique par routes), avec un **arbre de recherche**.

## 🎮 Comment jouer

1. **🏛️ Fonde ta première ville** (gratuite) sur une case d'herbe. Elle revendique le territoire autour d'elle (cases dorées). Les villes suivantes coûtent 🪵🪨 — la technologie *Expansion* les rend 50% moins chères.
2. **🛣️ Pose des routes** : un bâtiment ne produit que si une route le relie à ta ville. Les convois transportent visuellement les ressources le long des routes.
3. **⬆️ Améliore tes villes** : chaque niveau élargit le territoire (+1 rayon) et booste la production (+5%). Jusqu'au niveau 5.
4. **🔬 Recherche** : les laboratoires produisent de la science à dépenser dans l'arbre de recherche.

### ⛓️ Chaînes de production

| Bâtiment | Terrain | Recette | Production |
|---|---|---|---|
| 🪓 Scierie | forêt | — | bois |
| ⛏️ Carrière | gisement de pierre | — | pierre |
| ⚒️ Mine de fer | gisement de fer | — | fer |
| 🕳️ Mine de charbon | gisement de charbon | — | charbon |
| 🌾 Ferme | herbe | — | nourriture |
| 🔥 Fonderie | herbe | 2 fer + 2 bois | outils |
| 🧱 Briqueterie *(tech Maçonnerie)* | herbe | 2 pierre + 1 bois | briques |
| 🏭 Haut fourneau *(tech Métallurgie)* | herbe | 2 fer + 2 charbon | acier |
| 🤖 Usine *(tech Industrie)* | herbe | 2 acier + 2 briques | machines |
| 🔬 Laboratoire | herbe | — | science |

### 🔬 Arbre de recherche

| Technologie | Coût | Prérequis | Effet |
|---|---|---|---|
| 🧱 Maçonnerie | 40 🔬 | — | Débloque la Briqueterie |
| 🌾 Agronomie | 60 🔬 | — | Fermes +50% |
| 🚚 Logistique | 80 🔬 | — | Convois 2× plus rapides |
| 🏭 Métallurgie | 90 🔬 | Maçonnerie | Débloque le Haut fourneau |
| 🗺️ Expansion | 100 🔬 | — | Villes 50% moins chères |
| 🤖 Industrie | 200 🔬 | Métallurgie | Débloque l'Usine |

**🏆 Victoire** : produire **10 machines 🤖**.

**👥 Population** : elle mange de la nourriture. Un surplus la fait grandir (+5% de production par habitant). Un bâtiment non connecté affiche ⚠️ et ne produit rien. **💥 Démolir** rembourse 50%.

## 🚀 Lancer le jeu

Aucune installation : ouvrir `index.html` dans un navigateur, ou :

```bash
npx serve .
```

Le jeu est en ligne : https://pilou-code.github.io/civiforge/

## 🧪 Tests

```bash
node test.js
```

26 tests automatiques couvrent la logique : fondation, territoire, connexions routières réelles, chaînes de production, recherche, niveaux de ville, victoire.

## 🗂️ Structure

| Fichier      | Rôle                                              |
|--------------|---------------------------------------------------|
| `index.html` | Page du jeu, interface, aide, arbre de recherche  |
| `style.css`  | Apparence (thème sombre)                          |
| `game.js`    | Toute la logique : carte, villes, routes, convois, recherche |
| `test.js`    | Tests automatiques de la logique de jeu           |
