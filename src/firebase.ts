import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { MemoryItem, SiteSettings } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const ADMIN_EMAIL = 'youssefeslam906@gmail.com';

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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const DEFAULT_SETTINGS: SiteSettings = {
  recipientName: 'ملك',
  yearLabel: '2027',
  countdownTarget: '2027-01-01T00:00:00',
  countdownNote: 'الموعد المنتظر: ليلة 31 ديسمبر الساعة 12',
  letterSalutation: 'ملك،',
  letterBody:
    'السنة دي جريت بسرعة، بس من أجمل ما فيها إنك كنتي فيها.\nشكراً على كل ضحكة وكل لحظة، وعلى كل مرة قابلتي يومي فيها وخلّيتيه أحلى.\nالسنة الجاية عندي ليكي خطط كتير، وواثق إن كل واحدة منهم جنبك هتكون أجمل بكتير.',
  letterClosing: 'حبيبك',
  questionTitle: 'نكمّل 2027 سوا؟',
  questionAnswer: '',
  questionAnsweredAt: null,
  audioUrl: '',
  updatedAt: new Date().toISOString(),
};

// Preserve the 6 real photos already uploaded by the user inside /public/memories/
export const INITIAL_MEMORIES: Array<Omit<MemoryItem, 'createdAt'>> = [
  {
    id: 'mem_1',
    imageUrl: '/memories/2d7c35bf-52c5-46b4-9270-2362a09cd2b9.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 1,
    imageScale: 1,
    visibility: 'public',
  },
  {
    id: 'mem_2',
    imageUrl: '/memories/6d492509-0d41-4fb9-a465-eafbc0c5c1e4.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 2,
    imageScale: 1,
    visibility: 'public',
  },
  {
    id: 'mem_3',
    imageUrl: '/memories/5d801823-b0de-4ef9-bab0-9ac526d1bbca.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 3,
    imageScale: 1,
    visibility: 'public',
  },
  {
    id: 'mem_4',
    imageUrl: '/memories/38246396-01b8-48f6-9f58-cd9e7c1d2cfe.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 4,
    imageScale: 1,
    visibility: 'public',
  },
  {
    id: 'mem_5',
    imageUrl: '/memories/9beee6c5-91b7-4f61-9bca-6cf634bbdc0a.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 5,
    imageScale: 1,
    visibility: 'public',
  },
  {
    id: 'mem_6',
    imageUrl: '/memories/7ceca26e-f1d3-43f7-b0d4-d4c0c368a313.jpg',
    caption: '',
    memoryDate: '',
    sortOrder: 6,
    imageScale: 1,
    visibility: 'public',
  },
];
