import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { getTodayKey } from './game/engine';
import { GameMode } from './game/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup Firestore connection validation
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export interface LeaderboardRecord {
  id: string;
  uid: string;
  playerName: string;
  mode: GameMode;
  dateKey: string;
  score: number;
  stage: number;
  maxCombo: number;
  bestSingleMove: number;
  linesCleared: number;
  updatedAtMs: number;
}

const PLAYER_NAME_ALLOWED_RE = /[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ ._-]/g;

// Synced verbatim with firebase-blueprint.json maxLength (24), minLength (2), and pattern
export function sanitizePlayerName(raw: string): string {
  const cleaned = raw.replace(PLAYER_NAME_ALLOWED_RE, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length >= 2) return cleaned.slice(0, 24);
  return 'Kromax Oyuncu';
}

export function getLeaderboardCollectionName(mode: GameMode): string {
  if (mode === 'campaign') return 'leaderboard_campaign';
  if (mode === 'daily') return 'leaderboard_daily';
  return 'leaderboard_endless';
}

// Bounded single-field range+orderBy query (zero composite index required, matches allow list rules)
export async function fetchLeaderboard(
  mode: GameMode,
  options?: { onlyTodayDaily?: boolean }
): Promise<LeaderboardRecord[]> {
  const colName = getLeaderboardCollectionName(mode);
  try {
    const q = query(
      collection(db, colName),
      where('score', '>=', 0),
      where('score', '<=', 10000000),
      orderBy('score', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    const today = getTodayKey();
    const list: LeaderboardRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (mode === 'daily' && options?.onlyTodayDaily && d.dateKey !== today) {
        return;
      }
      const ts = d.updatedAt as Timestamp | undefined;
      list.push({
        id: docSnap.id,
        uid: String(d.uid ?? ''),
        playerName: String(d.playerName ?? 'Oyuncu'),
        mode: (d.mode as GameMode) ?? mode,
        dateKey: String(d.dateKey ?? 'all'),
        score: Number(d.score ?? 0),
        stage: Number(d.stage ?? 1),
        maxCombo: Number(d.maxCombo ?? 0),
        bestSingleMove: Number(d.bestSingleMove ?? 0),
        linesCleared: Number(d.linesCleared ?? 0),
        updatedAtMs: ts ? ts.toMillis() : Date.now(),
      });
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export interface SubmitScoreInput {
  mode: GameMode;
  playerName: string;
  score: number;
  stage: number;
  maxCombo: number;
  bestSingleMove: number;
  linesCleared: number;
}

export async function submitLeaderboardScore(
  input: SubmitScoreInput
): Promise<{ status: 'created' | 'updated' | 'kept_higher'; bestScore: number }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Skor kaydetmek için Google ile giriş yapmalısın.');
  }

  const colName = getLeaderboardCollectionName(input.mode);
  const dateKey = input.mode === 'daily' ? getTodayKey() : 'all';
  const entryId = input.mode === 'daily' ? `${user.uid}_${dateKey}` : user.uid;
  const ref = doc(db, colName, entryId);

  // Enforce exact blueprint bounds defensively before writing
  const safeName = sanitizePlayerName(input.playerName);
  const safeScore = Math.max(0, Math.min(10000000, Math.round(input.score)));
  const safeStage = Math.max(1, Math.min(999, Math.round(input.stage)));
  const safeMaxCombo = Math.max(0, Math.min(500, Math.round(input.maxCombo)));
  const safeBestMove = Math.max(0, Math.min(10000000, Math.round(input.bestSingleMove)));
  const safeLines = Math.max(0, Math.min(10000, Math.round(input.linesCleared)));

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${colName}/${entryId}`);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        playerName: safeName,
        mode: input.mode,
        dateKey,
        score: safeScore,
        stage: safeStage,
        maxCombo: safeMaxCombo,
        bestSingleMove: safeBestMove,
        linesCleared: safeLines,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { status: 'created', bestScore: safeScore };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${colName}/${entryId}`);
    }
  }

  const prevData = existingSnap.data();
  const prevScore = Number(prevData?.score ?? 0);
  if (safeScore < prevScore) {
    return { status: 'kept_higher', bestScore: prevScore };
  }

  try {
    await updateDoc(ref, {
      playerName: safeName,
      score: safeScore,
      stage: Math.max(safeStage, Number(prevData?.stage ?? 1)),
      maxCombo: Math.max(safeMaxCombo, Number(prevData?.maxCombo ?? 0)),
      bestSingleMove: Math.max(safeBestMove, Number(prevData?.bestSingleMove ?? 0)),
      linesCleared: Math.max(safeLines, Number(prevData?.linesCleared ?? 0)),
      updatedAt: serverTimestamp(),
    });
    return { status: 'updated', bestScore: safeScore };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${entryId}`);
  }
}
