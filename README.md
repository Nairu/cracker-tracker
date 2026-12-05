# Gift list

Christmas and birthday gift tracker for two people. One static page (`public/index.html`), Firebase Auth (email + password) and Firestore, hosted on Firebase Hosting.

## Setup (once)

1. **Create a project** at console.firebase.google.com. The free Spark plan is enough.
2. **Authentication → Sign-in method:** enable *Email/Password*.
3. **Authentication → Users → Add user:** create both accounts. Any email works, Outlook included.
4. **Authentication → Settings → User actions:** untick *Enable create (sign-up)* so nobody else can make an account.
5. **Firestore Database → Create database** in production mode, location `europe-west2` (London).
6. **Project settings → Your apps → Web app:** register an app and paste its config into `firebaseConfig` near the top of the script in `public/index.html`.
7. Put your two emails, in lower case, into `firestore.rules`.
8. Deploy:
   ```sh
   nix shell nixpkgs#firebase-tools   # or: npm i -g firebase-tools
   firebase login
   firebase use --add                 # pick the project
   firebase deploy --only firestore:rules,hosting
   ```
   The site is then live at `https://<project-id>.web.app`.

## Deploy on push

Run `firebase init hosting:github` once. It creates a service account, stores it as a repo secret and adds the GitHub Actions workflows. After that, every push to `main` deploys the hosting.

Rule changes still need `firebase deploy --only firestore:rules`.

## Data

| Path | What |
|---|---|
| `people/{id}` | name, `bday` (`MM-DD`), `byear`, notes |
| `gifts/{id}` | `pid`, title, status, `occ` (`xmas-2026`, `bday-2027`, or `""` for the idea bank), price, link, tag, notes |
| `budgets/{occ}__{pid}` | `occ`, `pid`, amount |
| `data/users/{uid}/{id}` | private gifts, same shape as `gifts` |

There's a **Download everything (CSV)** button at the bottom of the home screen. Use it now and then as a backup.
