# Panneau de marque en direct

| Page | Qui | Rôle |
|------|-----|------|
| `/` | Spectateurs (via le QR code) | Score, chrono, exclusions, historique en direct |
| `/ecran` | Écran de projection | Grand tableau + QR code à scanner |
| `/admin` | Animateur (code PIN) | Console de gestion du match |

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

Tous les fichiers sont dans un seul dossier (pas de sous-dossier). Aucune dépendance npm : rien à installer.

## « Toujours actif sauf quand l'animateur l'éteint »

- Tant que le panneau est **allumé**, le serveur s'auto-sollicite toutes les 10 min et la console envoie un signal toutes les 4 min, ce qui évite la mise en veille de Render.
- Bouton **⏻** dans la console : le panneau passe à « éteint » pour les spectateurs et l'auto-sollicitation s'arrête, donc Render pourra s'endormir.
- Limite de l'offre gratuite de Render : un service endormi met ~1 min à se réveiller à la première visite. Pour un événement important, ouvrez `/admin` quelques minutes avant, ou passez à une formule payante (`plan: starter` dans `render.yaml`), qui ne s'endort jamais.
- L'état du match est mémorisé côté serveur ; si Render redémarre, la console le restaure en la rouvrant.

## Sécurité

- Seule la console peut modifier le match (PIN vérifié à chaque envoi, blocage après 10 essais ratés).
- Choisissez un PIN que vous ne réutilisez pas ailleurs.
