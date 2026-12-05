# Gift list

Christmas and birthday gift tracker. Each person signs in and keeps one or more lists, and a list can be shared with other people. It's one static page (`public/index.html`) using Firebase Auth (email + password) and Firestore, hosted on Firebase Hosting.

## Setup (once, all doable from a phone)

**Firebase console** (console.firebase.google.com):

1. **Create a project.** You can leave Google Analytics off. The free Spark plan is enough.
2. **Build → Authentication → Get started → Email/Password:** turn it on.
3. **Authentication → Users → Add user:** create an account for each person. Any email works, Outlook included.
4. **Authentication → Settings → User actions:** untick *Enable create (sign-up)*. **This is what stops strangers signing up**, so the rules depend on it.
5. **Build → Firestore Database → Create database:** pick production mode and location `europe-west2` (London).
6. **Project settings → General → Your apps → Web (`</>`):** register an app. Don't tick Firebase Hosting setup. Copy the `firebaseConfig` values into `public/index.html`, replacing the `REPLACE_ME` placeholders.

**Deploy credentials** (Google Cloud console, console.cloud.google.com, same project):

7. **IAM & Admin → Service accounts → Create service account** named `github-deploy`, with the roles **Firebase Admin** and **Service Usage Consumer**. The deploy fails without the second one.
8. Open the account → **Keys → Add key → JSON**. A file downloads.

**GitHub** (repo → Settings → Secrets and variables → Actions):

9. **Secrets → New repository secret:** name it `FIREBASE_SERVICE_ACCOUNT` and paste the whole JSON file. Then delete the downloaded file.
10. **Variables → New repository variable:** name it `FIREBASE_PROJECT_ID` and set it to your project ID.

Every push to `main` then runs the rules tests and, if they pass, deploys the rules and the site to `https://<project-id>.web.app`. To redeploy without a code change, use **Actions → Test rules and deploy → Run workflow**.

From a computer, you can do the same deploy by hand with `npx firebase-tools deploy --only firestore:rules,hosting`. You could also later swap the JSON key for keyless Workload Identity Federation.

## Adding someone

1. Create their account in the console (Authentication → Users → Add user) and give them the password.
2. In the app, tap the list name at the top → *Invite someone* → their email.
3. When they sign in they see the invite and tap **Join**. Without an invite they get an empty welcome screen where they can start their own list.

Everyone on a list can see and edit everything in it, apart from gifts marked *Only visible to me*. Only the owner can rename the list, invite or remove people, or delete it.

## Testing the rules

```sh
npm install
npm run test:rules   # starts the Firestore emulator (needs Java 21) and runs tests/rules.test.js
```

CI runs the same tests on every push and pull request.

## Data

| Path | What |
|---|---|
| `lists/{list}` | name, `owner`, `members` (uids), `invites` (lower-case emails), `emails` (uid → email) |
| `lists/{list}/people/{id}` | name, `bday` (`MM-DD`), `byear`, notes, `hh` (household id) |
| `lists/{list}/gifts/{id}` | `pid` (person id, or `hh:{household}` for a household gift), title, status, `occ` (`xmas-2026`, `bday-2027`, or `""` for the idea bank), price, link, tag, notes |
| `lists/{list}/budgets/{occ}__{pid}` | `occ`, `pid`, amount (`pid` may be `hh:{household}`) |
| `lists/{list}/households/{id}` | name, `covered` (`{occ: [person ids covered by the household gift]}`) |
| `lists/{list}/cards/{year}` | `sent` (`{household key or person id: true}`) |
| `lists/{list}/users/{uid}/gifts/{id}` | that member's private gifts, same shape as `gifts` |

There's a **Download everything (CSV)** button at the bottom of the home screen. Use it now and then as a backup.
