# Arena Live — panneau de marque en direct

| Page | Qui | Rôle |
|------|-----|------|
| `/` | Spectateurs (via le QR code) | Score, chrono, exclusions avec décompte sous chaque équipe, en direct (s'adapte à tous les écrans, sans défilement) |
| `/ecran` | Écran de projection | Grand tableau + QR code à scanner |
| `/admin` | Animateur (code PIN) | Console de gestion du match |

## Ce que peut faire l'animateur (console `/admin`)

- **🎁 Animations** : un clic lance un effet vu en même temps par tous (35 effets : confettis, feux d'artifice, ballons, coeurs, pluie de ballons de sport, neige, flammes…) ou un message plein écran (« BRAVO ! », texte libre).
- **🎨 Thèmes** : 9 ambiances (Nuit, Pelouse, Arena, Sunset, Néon, Noir & or, Feu, Glace, Jour), changeables en plein match.
- **🔊 Sons** : ~90 sons au choix pour les 5 évènements (but, début, fin, temps mort, sanction), dont ~60 générés par le navigateur (aucun fichier à charger).
- **👥 Spectateurs en direct** : le nombre de personnes connectées via le QR code s'affiche sur la console et sur la projection ; un clic sur « 📣 Annoncer » l'envoie à l'écran de tout le monde.
- **Console tout sous la main** : choisir un joueur puis un bouton (but, carton, exclusion) = 2 clics ; animations et messages favoris directement sur la console.
- **Logos** des équipes, rapport **PDF**, bouton **⏻** pour éteindre.

## Mise en ligne

1. **GitHub** : créez un dépôt et envoyez-y tout le contenu de ce dossier.
2. **Render** : *New → Web Service*, choisissez le dépôt.
   - Runtime : **Node**
   - Build Command : *(laisser vide)*
   - Start Command : `node server.js`
   - Environment : ajoutez **`ADMIN_PIN`** = votre code secret (obligatoire)
   - (ou *New → Blueprint* : Render lit `render.yaml`)
3. Ouvrez `https://votre-app.onrender.com/admin`, entrez le PIN, lancez le match.
4. Cliquez sur **📺** pour ouvrir `/ecran` et glissez la fenêtre sur le 2e écran (double-clic = plein écran).

Tous les fichiers sont dans un seul dossier (pas de sous-dossier) : server.js, package.json, render.yaml, admin.html, index.html, ecran.html, live.js, board.css, theme.css. Aucune dépendance npm : rien à installer.

## « Toujours actif sauf quand l'animateur l'éteint »

- Tant que le panneau est **allumé**, le serveur s'auto-sollicite toutes les 10 min et la console envoie un signal toutes les 4 min, ce qui évite la mise en veille de Render.
- Bouton **⏻** dans la console : le panneau passe à « éteint » pour les spectateurs et l'auto-sollicitation s'arrête, donc Render pourra s'endormir.
- Limite de l'offre gratuite de Render : un service endormi met ~1 min à se réveiller à la première visite. Pour un événement important, ouvrez `/admin` quelques minutes avant, ou passez à une formule payante (`plan: starter` dans `render.yaml`), qui ne s'endort jamais.
- L'état du match est mémorisé côté serveur ; si Render redémarre, la console le restaure en la rouvrant.

## Sécurité

- Seule la console peut modifier le match (PIN vérifié à chaque envoi, blocage après 10 essais ratés).
- Choisissez un PIN que vous ne réutilisez pas ailleurs.


## Fonctions avancées (v2)

- **43 sports** avec réglages proposés (durées, temps morts, exclusions) et règles résumées ; durée en minutes **et secondes**.
- **Pendant le match** : temps additionnel, ajustement du chrono (±1 s / ±10 s), possession/service, fautes d'équipe avec alerte au seuil,
  meilleur marqueur et cartons sous chaque équipe, score par période / par set, prolongation, tirs au but, fin de match avec résumé.
- **Avant le match** : numéros, capitaine `(C)` et remplaçants `(R)` (ex. `10 Dupont (C)`), présentation des compos, configurations
  sauvegardées (💾), tournoi avec classement, sponsors (logos + textes défilants) et message d'accueil.
- **Public** : compteur de spectateurs (affichage au choix : projection et/ou téléphones), sondage en direct, alerte « 1 minute »,
  animation automatique à chaque but, carte de résumé à enregistrer (téléphones), export CSV et feuille de match imprimable.
- **Confort** : raccourcis clavier (touche ⌨️), copie de secours locale + écran de projection en **mode secours** si internet coupe,
  page **/aide** pour un 2e animateur (fautes, possession). Variable facultative `ASSIST_PIN` (sinon `ADMIN_PIN`).
