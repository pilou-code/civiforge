# ⚙️ CiviForge

Un jeu web 2D **sans fin** qui mélange **Civilization** (carte à cases, villes, territoire, niveaux) et **Factorio / Satisfactory** (chaînes de production, logistique par routes), avec un **arbre de recherche** à 11 technologies et un **score** à maximiser.

## 🎮 Comment jouer

1. **🏛️ Fonde ta première ville** (gratuite) sur une case d'herbe. Les villes suivantes sont payantes (🪵🪨) — la technologie *Expansion* les rend 50% moins chères.
2. **🛣️ Pose des routes** : un bâtiment ne produit que si une route le relie à ta ville. Les convois transportent visuellement les ressources.
3. **⬆️ Améliore tes villes jusqu'au niveau 8** : +1 rayon de territoire et +5% production par niveau. Les hauts niveaux exigent acier, machines et or.
4. **🔬 Recherche** : les laboratoires puis universités produisent de la science à dépenser dans l'arbre de recherche.
5. **👑 Score** : population ×2 + bâtiments ×5 + niveaux de ville ×25 + technologies ×20 + monuments ×100. Le contenu de fin de partie, ce sont les **monuments 🗿** !

### ⛓️ Chaînes de production

| Bâtiment | Terrain | Recette | Production |
|---|---|---|---|
| 🪓 Scierie | forêt | — | bois |
| ⛏️ Carrière | gisement de pierre | — | pierre |
| ⚒️ Mine de fer | gisement de fer | — | fer |
| 🕳️ Mine de charbon | gisement de charbon | — | charbon |
| 🌾 Ferme | herbe | — | nourriture |
| 🔬 Laboratoire | herbe | — | 1 science |
| 🎓 Université *(Éducation)* | herbe | — | 3 science |
| 🔥 Fonderie | herbe | 2 fer + 2 bois | 1 outil |
| 🧱 Briqueterie *(Maçonnerie)* | herbe | 2 pierre + 1 bois | 1 brique |
| 🏗️ Cimenterie *(Béton)* | herbe | 2 pierre + 1 charbon | 3 briques |
| 🏭 Haut fourneau *(Métallurgie)* | herbe | 2 fer + 2 charbon | 1 acier |
| 🤖 Usine *(Industrie)* | herbe | 2 acier + 2 briques | 1 machine |
| 🛠️ Atelier *(Mécanique)* | herbe | 2 outils + 2 acier | 2 machines |
| 🏪 Marché *(Commerce)* | herbe | 2 nourriture | 1 or |
| 🗿 Monument *(Architecture)* | herbe | 50 or + 30 acier + 60 briques | +100 score |

### 🔬 Arbre de recherche (11 technologies)

| Technologie | Coût | Prérequis | Effet |
|---|---|---|---|
| 🧱 Maçonnerie | 40 🔬 | — | Briqueterie |
| 🌾 Agronomie | 60 🔬 | — | Fermes +50% |
| 🚚 Logistique | 80 🔬 | — | Convois 2× plus rapides |
| 🏭 Métallurgie | 90 🔬 | Maçonnerie | Haut fourneau |
| 🏗️ Béton | 120 🔬 | Maçonnerie | Cimenterie (3 briques/cycle) |
| 🏪 Commerce | 140 🔬 | — | Marché (or) |
| 🛠️ Mécanique | 150 🔬 | Industrie | Atelier (2 machines/cycle) |
| 🗺️ Expansion | 100 🔬 | — | Villes 50% moins chères |
| 🤖 Industrie | 200 🔬 | Métallurgie | Usine |
| 🎓 Éducation | 200 🔬 | Commerce | Université (3 science/cycle) |
| 🗿 Architecture | 300 🔬 | Béton | Monuments (+100 score) |

Un bâtiment non relié à une ville par une route affiche ⚠️ et ne produit rien. **💥 Démolir** rembourse 50%.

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

21 tests automatiques couvrent : fondation, territoire, connexions routières réelles, toutes les chaînes de production, l'arbre de recherche, les niveaux de ville et le score.

## 🗂️ Structure

| Fichier      | Rôle                                              |
|--------------|---------------------------------------------------|
| `index.html` | Page du jeu, interface, aide, arbre de recherche  |
| `style.css`  | Apparence (thème sombre)                          |
| `game.js`    | Toute la logique : carte, villes, routes, convois, recherche, score |
| `test.js`    | Tests automatiques de la logique de jeu           |
