# Vibra 📳

Touche ton écran pour faire vibrer le téléphone de l'autre.

## Lancer l'app

```bash
cd vibra-app
npm install
npm start
```

Le serveur démarre sur `http://localhost:3000`.

## Utilisation

1. **Personne A** ouvre l'app et clique **"Créer une room"** → un code à 4 chiffres s'affiche
2. **Personne B** ouvre l'app et clique **"Rejoindre une room"** → entre le code
3. Une fois connectés, **appuie sur l'écran** pour faire vibrer le téléphone de l'autre !

## Accès depuis un téléphone

Pour tester sur des vrais téléphones sur le même réseau Wi-Fi :

1. Trouve l'IP locale de ton ordinateur (ex: `192.168.1.42`)
2. Ouvre `http://192.168.1.42:3000` sur chaque téléphone

## Déployer en ligne

Pour que ça fonctionne à distance (pas sur le même Wi-Fi), tu peux déployer gratuitement sur :

- **[Render](https://render.com)** — connecte ton repo GitHub, ça se déploie automatiquement
- **[Railway](https://railway.app)** — même principe, très simple
- **[Fly.io](https://fly.io)** — un peu plus technique mais gratuit

## Notes

- **Android** : la vibration fonctionne nativement via le navigateur
- **iPhone** : le navigateur Safari ne supporte pas l'API Vibration, donc un son "buzz" est joué à la place comme feedback
