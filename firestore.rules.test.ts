/**
 * Phase 0 Security Specification Test Suite for KINETIX 3D Firestore Rules.
 * Verifies all 12 Dirty Dozen payloads against firestore.rules when run with
 * @firebase/rules-unit-testing against the local Firestore emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Pro Plan on Signup',
    operation: 'create',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'userA',
      email: 'a@example.com',
      displayName: 'User A',
      plan: 'pro',
      buildsUsed: 0,
      maxFreeBuilds: 2,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Quota Reset Attack (Decrement buildsUsed)',
    operation: 'update',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { buildsUsed: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Exceed Free Build Cap (buildsUsed = 3)',
    operation: 'update',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { buildsUsed: 3 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection (isAdmin: true)',
    operation: 'update',
    path: 'users/userA',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { displayName: 'Legit', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: 'users/userB',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Blanket Users Collection List',
    operation: 'list',
    path: 'users',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: 'users/userA/savedModels/invalid$id..slash',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'userA', title: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Owner Identity Spoofing on Saved Model',
    operation: 'create',
    path: 'users/userA/savedModels/model1',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'userB', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Write to siteModels Denied',
    operation: 'create',
    path: 'siteModels/injected_model',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { title: 'Injected Model', generatedCode: 'alert(1)' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Write to siteOffers Denied',
    operation: 'update',
    path: 'siteOffers/offer1',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { title: 'Free Forever' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Server-Only simCache Read/Write Denied',
    operation: 'get',
    path: 'simCache/v3_black_hole',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Server-Only auditLog Read/Write Denied',
    operation: 'get',
    path: 'auditLog/entry1',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
