# FIT AI

Application de coaching sportif et nutritionnel (web installable sur iPhone et Android, hors ligne pour tout ce qui est calcul).

## Lancer l'application (2 minutes)

Prérequis : Node.js 18 ou plus récent. Aucune dépendance à installer.

    node server.js                      # mode local, sans IA
    ANTHROPIC_API_KEY=sk-ant-... node server.js   # avec le coach IA, les recettes IA et les scans photo/étiquette

Ouvrez http://localhost:3000. Pour l'utiliser sur votre téléphone, il faut une adresse HTTPS (obligatoire pour l'installation, la caméra et les notifications) :
- hébergez le dossier sur un service Node (Render, Railway, Fly.io, un VPS) en définissant ANTHROPIC_API_KEY et APP_TOKEN ;
- ou, sans IA, déposez le dossier (sans server.js) sur un hébergement statique HTTPS (Netlify, GitHub Pages, Cloudflare Pages).

Puis, sur le téléphone : « Ajouter à l'écran d'accueil » (Safari) ou « Installer l'application » (Chrome).

## Ce qui fonctionne sans clé API
Profil, calcul Mifflin-St Jeor et macros, journal alimentaire, recherche Open Food Facts et scan de code-barres (hors bac à sable), recettes et menus générés par le moteur local (calculés à partir d'une base de ~50 aliments), liste de courses, programmes de musculation et suivi des séances avec progression, mensurations, photos de progression, sommeil/fatigue, statistiques, bilan hebdomadaire avec ajustement validé par l'utilisateur, notifications locales, export JSON/CSV, suppression des données, coach en mode local (calories restantes, protéines, repas sur mesure, programme).

## Ce qui demande le serveur et une clé API
Conversation libre avec le coach IA, recettes rédigées par l'IA (les valeurs nutritionnelles restent calculées par l'application), photo d'assiette, lecture d'étiquette. La clé reste dans le serveur ; elle n'est jamais envoyée au navigateur.

## Limites actuelles (à lire)
- Les données sont stockées sur l'appareil (localStorage / IndexedDB). Pas encore de comptes ni de synchronisation entre appareils : prévoir PostgreSQL + authentification (voir architecture cible).
- La base d'aliments intégrée est une base générique de ~50 aliments (valeurs moyennes, à vérifier). Brancher Ciqual ou USDA est la suite logique ; Open Food Facts couvre les produits emballés.
- Les prix sont des moyennes indicatives, pas des prix de magasin.
- Pas d'illustrations ni de vidéos d'exercices : consignes écrites seulement. Pas de photos réelles des recettes.
- Les notifications fonctionnent quand l'application est ouverte ou installée ; des notifications fiables en arrière-plan demandent un serveur Web Push.
- Apple Santé, Health Connect et montres : non intégrés (nécessitent une application native, par exemple React Native).
- Application web, pas encore publiée sur l'App Store ni Google Play.
- RGPD : les données restent sur l'appareil, export et suppression intégrés. Si vous hébergez des comptes, vous devrez ajouter consentement, chiffrement côté serveur, sauvegardes et mentions légales.

## Architecture
index.html + app.js (interface, état) · foods.js (base d'aliments, recettes, moteur de dimensionnement) · train.js (coach sportif) · extras.js (menus, suivi, bilan, coach, scans) · server.js (statique + relais IA) · sw.js + manifest.json (installation et hors ligne).
Les calculs nutritionnels sont déterministes. L'IA ne produit jamais de valeurs nutritionnelles : elle choisit des ingrédients et des quantités, ou lit une étiquette, puis l'application calcule et l'utilisateur valide.
