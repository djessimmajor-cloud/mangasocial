# MangaSocial ✦

Petit réseau social manga, codé par **djessim** (ジェッシム).
Poste des messages, des images/vidéos, suis tes amis, like.

## Deux façons de l'utiliser

### 1. En local (entre appareils du même WiFi)
Aucune dépendance, serveur Node pur, données stockées sur disque.

```bash
node server.js
```

Puis ouvre `http://<ton-ip-locale>:3000` sur les autres appareils.

### 2. En ligne (Vercel + Supabase)
Version hébergée : les données sont stockées dans **Supabase** (base Postgres +
stockage de fichiers), donc elles persistent et sont partagées entre tous.

Le dossier `api/` contient les fonctions serverless, `public/` le frontend.

#### Variables d'environnement (Vercel → Settings → Environment Variables)

| Variable | Valeur |
|---|---|
| `SUPABASE_URL` | l'URL de ton projet Supabase |
| `SUPABASE_ANON_KEY` | la clé `anon` / publishable du projet |

> La table SQL et le bucket de stockage `mangasocial` doivent exister
> (voir la migration appliquée côté Supabase).

## Stack
- Frontend : HTML/CSS/JS vanilla, zéro framework
- Backend local : Node.js pur (`http`)
- Backend en ligne : fonctions serverless Vercel + Supabase
