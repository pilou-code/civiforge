# ⚙️ CiviForge

Un jeu web 2D qui mélange **Civilization** (carte à cases, villes, territoire) et **Factorio / Satisfactory** (chaînes de production, logistique par routes).

## 🎮 Comment jouer

1. **🏛️ Fonde ta première ville** (gratuite) sur une case d'herbe. Elle revendique le territoire autour d'elle (cases dorées).
2. **🛣️ Pose des routes** : un bâtiment ne produit que s'il est relié à ta ville par une route. Des convois transportent visuellement les ressources le long des routes.
3. **Construis sur le bon terrain** :
   - 🪓 **Scierie** sur la forêt → bois
   - ⛏️ **Carrière** sur la pierre → pierre
   - ⚒️ **Mine** sur le fer → fer
   - 🌾 **Ferme** sur l'herbe → nourriture
   - 🔥 **Fonderie** sur l'herbe → 2 fer + 2 bois = 1 **outil**
4. **👥 Population** : elle mange de la nourriture. Un surplus la fait grandir, et chaque habitant booste toute la production de +5%.
5. **🏆 Victoire** : produire **25 outils**.

Un bâtiment non connecté affiche un ⚠️ et ne produit rien. **💥 Démolir** rembourse 50% du coût.

## 🚀 Lancer le jeu

Aucune installation : ouvrir simplement `index.html` dans un navigateur, ou servir le dossier :

```bash
npx serve .
```

## 🧪 Tests

La logique de jeu est testée sans navigateur (Node.js simule le DOM) :

```bash
node test.js
```

## 🗂️ Structure

| Fichier      | Rôle                                              |
|--------------|---------------------------------------------------|
| `index.html` | Page du jeu, interface, aide                      |
| `style.css`  | Apparence (thème sombre)                          |
| `game.js`    | Toute la logique : carte, villes, routes, convois |
| `test.js`    | Tests automatiques de la logique de jeu           |

## 🛠️ Idées pour la suite

- Recherche / technologies (débloquer de nouveaux bâtiments)
- Bâtiments à chaîne multiple (fonderie → atelier → machines)
- Brouillard de guerre et exploration
- IA rivale qui fonde ses propres villes
- Sauvegarde de la partie (localStorage)
