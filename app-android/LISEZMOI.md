# Vertige — application Android

Affiche le jeu publié sur https://jpotron.github.io/vertige/ en plein écran. Le jeu se met à jour tout seul : on ne refabrique l'APK que si on change cette application (icône, nom, touche retour).

Fabriquer l'APK depuis un dossier local (le disque E: est synchronisé, ce qui casse `node_modules`) :

```powershell
$B="$env:USERPROFILE\vertige-app"; New-Item -ItemType Directory -Force $B | Out-Null
Copy-Item App.js,index.js,app.json,eas.json,package.json,package-lock.json,.gitignore $B; Copy-Item assets $B -Recurse -Force
cd $B; npm ci; $env:EAS_NO_VCS=1; npx eas-cli build -p android --profile apk
```

Augmenter `android.versionCode` dans `app.json` avant chaque nouvelle fabrication.
