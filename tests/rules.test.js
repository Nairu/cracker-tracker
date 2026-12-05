// Run with: npm install && npm run test:rules   (needs Java for the Firestore emulator)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';

let env;
const L = 'lists/L1';
const as = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const alice = () => as('alice', 'alice@example.com');
const bob = () => as('bob', 'Bob@Outlook.com');      // mixed case on purpose
const carol = () => as('carol', 'carol@example.com');
const base = { name: 'Ours', owner: 'alice', members: ['alice'], invites: [], emails: { alice: 'alice@example.com' }, created: 1 };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cracker-tracker',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), L), { ...base, invites: ['bob@outlook.com'] });
    await setDoc(doc(ctx.firestore(), L, 'people', 'p1'), { name: 'Mum' });
    await setDoc(doc(ctx.firestore(), L, 'users', 'alice', 'gifts', 'g1'), { title: 'secret' });
  });
});

const joined = { members: ['alice', 'bob'], invites: [], 'emails.bob': 'bob@outlook.com' };

test('creating a list: only yourself as owner and member', async () => {
  await assertSucceeds(setDoc(doc(carol(), 'lists/C1'), { ...base, owner: 'carol', members: ['carol'], emails: {} }));
  await assertFails(setDoc(doc(carol(), 'lists/C2'), { ...base, owner: 'carol', members: ['carol', 'alice'], emails: {} }));
  await assertFails(setDoc(doc(carol(), 'lists/C3'), { ...base }));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'lists/C4'), { ...base }));
});

test('strangers see nothing', async () => {
  await assertFails(getDoc(doc(carol(), L)));
  await assertFails(getDoc(doc(carol(), L, 'people', 'p1')));
  await assertFails(setDoc(doc(carol(), L, 'people', 'p2'), { name: 'x' }));
});

test('invited person can read the list and find it by query, but not its data', async () => {
  await assertSucceeds(getDoc(doc(bob(), L)));
  await assertSucceeds(getDocs(query(collection(bob(), 'lists'), where('invites', 'array-contains', 'bob@outlook.com'))));
  await assertFails(getDoc(doc(bob(), L, 'people', 'p1')));
});

test('member query for own lists works', async () => {
  await assertSucceeds(getDocs(query(collection(alice(), 'lists'), where('members', 'array-contains', 'alice'))));
});

test('joining: exactly yourself, only if invited', async () => {
  await assertFails(updateDoc(doc(bob(), L), { ...joined, members: ['alice', 'bob', 'carol'] }));
  await assertFails(updateDoc(doc(bob(), L), { ...joined, 'emails.bob': 'someone@else.com' }));
  await assertFails(updateDoc(doc(bob(), L), { ...joined, name: 'Mine now' }));
  await assertFails(updateDoc(doc(carol(), L), { members: ['alice', 'carol'], 'emails.carol': 'carol@example.com' }));
  await assertSucceeds(updateDoc(doc(bob(), L), joined));
  await assertSucceeds(getDoc(doc(bob(), L, 'people', 'p1')));
  await assertSucceeds(setDoc(doc(bob(), L, 'gifts', 'x'), { title: 'Scarf' }));
});

test('declining removes only your own invite', async () => {
  await assertSucceeds(updateDoc(doc(bob(), L), { invites: [] }));
});

test('private gifts stay private within a shared list', async () => {
  await updateDoc(doc(bob(), L), joined);
  await assertSucceeds(getDoc(doc(alice(), L, 'users', 'alice', 'gifts', 'g1')));
  await assertFails(getDoc(doc(bob(), L, 'users', 'alice', 'gifts', 'g1')));
  await assertFails(getDocs(collection(bob(), L, 'users', 'alice', 'gifts')));
  await assertSucceeds(setDoc(doc(bob(), L, 'users', 'bob', 'gifts', 'g2'), { title: 'for alice' }));
  await assertFails(getDoc(doc(alice(), L, 'users', 'bob', 'gifts', 'g2')));
});

test('members can leave but not remove others or rename', async () => {
  await updateDoc(doc(bob(), L), joined);
  await assertFails(updateDoc(doc(bob(), L), { members: ['bob'] }));
  await assertFails(updateDoc(doc(bob(), L), { name: 'x' }));
  await assertFails(deleteDoc(doc(bob(), L)));
  await assertSucceeds(updateDoc(doc(bob(), L), { members: ['alice'] }));
  await assertFails(getDoc(doc(bob(), L, 'people', 'p1')));
});

test('owner manages the list but cannot drop or hand over themselves', async () => {
  await updateDoc(doc(bob(), L), joined);
  await assertSucceeds(updateDoc(doc(alice(), L), { name: 'Renamed', invites: ['carol@example.com'] }));
  await assertFails(updateDoc(doc(alice(), L), { members: ['bob'] }));
  await assertFails(updateDoc(doc(alice(), L), { owner: 'bob' }));
  await assertSucceeds(updateDoc(doc(alice(), L), { members: ['alice'] }));
  await assertSucceeds(deleteDoc(doc(alice(), L)));
});

test('households and card lists: members only', async () => {
  await updateDoc(doc(bob(), L), joined);
  await assertSucceeds(setDoc(doc(bob(), L, 'households', 'h1'), { name: 'Tarny, Ben & kids', covered: {} }));
  await assertSucceeds(setDoc(doc(alice(), L, 'cards', '2026'), { sent: { 'hh:h1': true } }, { merge: true }));
  await assertSucceeds(getDoc(doc(bob(), L, 'cards', '2026')));
  await assertFails(getDoc(doc(carol(), L, 'households', 'h1')));
  await assertFails(setDoc(doc(carol(), L, 'cards', '2026'), { sent: {} }));
  await assertFails(setDoc(doc(alice(), L, 'secrets', 'x'), { a: 1 }));
});
