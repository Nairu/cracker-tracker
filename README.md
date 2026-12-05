# Gift list

Christmas and birthday gift tracker. Each person signs in and keeps one or more lists, and a list can be shared with other people. It's one static page (`public/index.html`) using Firebase Auth (email + password) and Firestore, hosted on Firebase Hosting.

## Setup (once)

1. **Create a project** at console.firebase.google.com. The free Spark plan is enough.
2. **Authentication → Sign-in method:** enable *Email/Password*.
3. **Authentication → Users → Add user:** create an account for each person. Any email works, Outlook included.
4. **Authentication → Settings → User actions:** untick *Enable create (sign-up)*. **This is what stops strangers signing up**, so the rules depend on it.
5. **Firestore Database → Create database** in production mode, location `europe-west2` (London).
6. **Project settings → Your apps → Web app:** register an app and paste its config into `firebaseConfig` near the top of the script in `public/index.html`.
7. Deploy:
   ```sh
   nix shell nixpkgs#firebase-tools   # or: npm i -g firebase-tools
   firebase login
   firebase use --add                 # pick the project
   firebase deploy --only firestore:rules,hosting
   ```
   The site is then live at `https://<project-id>.web.app`.

## Adding someone

1. Create their account in the console (Authentication → Users → Add user) and give them the password.
2. In the app, tap the list name at the top → *Invite someone* → their email.
3. When they sign in they see the invite and tap **Join**. Without an invite they get an empty welcome screen where they can start their own list.

Everyone on a list can see and edit everything in it, apart from gifts marked *Only visible to me*. Only the owner can rename the list, invite or remove people, or delete it.

## Testing the rules

```sh
npm install
npm run test:rules   # starts the Firestore emulator (needs Java) and runs tests/rules.test.js
```

## Deploy on push

Run `firebase init hosting:github` once. It creates a service account, stores it as a repo secret and adds the GitHub Actions workflows. After that, every push to `main` deploys the hosting.

Rule changes still need `firebase deploy --only firestore:rules`.

## Data

| Path | What |
|---|---|
| `lists/{list}` | name, `owner`, `members` (uids), `invites` (lower-case emails), `emails` (uid → email) |
| `lists/{list}/people/{id}` | name, `bday` (`MM-DD`), `byear`, notes |
| `lists/{list}/gifts/{id}` | `pid`, title, status, `occ` (`xmas-2026`, `bday-2027`, or `""` for the idea bank), price, link, tag, notes |
| `lists/{list}/budgets/{occ}__{pid}` | `occ`, `pid`, amount |
| `lists/{list}/users/{uid}/gifts/{id}` | that member's private gifts, same shape as `gifts` |

There's a **Download everything (CSV)** button at the bottom of the home screen. Use it now and then as a backup.
