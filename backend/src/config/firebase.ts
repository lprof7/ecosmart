import dns from "node:dns";
import net from "node:net";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  addDoc,
  collection as fsCollection,
  connectFirestoreEmulator,
  doc as fsDoc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  limit as fsLimit,
  orderBy as fsOrderBy,
  query as fsQuery,
  runTransaction as fsRunTransaction,
  setDoc,
  Timestamp,
  updateDoc,
  where as fsWhere,
  type DocumentReference,
  type OrderByDirection,
  type QueryConstraint,
  type Transaction,
  type WhereFilterOp
} from "firebase/firestore";
import { env } from "./env.js";

// Prevent Node.js 20+ Happy Eyeballs IPv6 ETIMEDOUT against Google APIs
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

declare global {
  namespace FirebaseFirestore {
    type DocumentData = Record<string, any>;
    type Query = CompatQuery;
  }
}

function initFirebaseClient(): FirebaseApp {
  const existing = getApps()[0];
  if (existing) return existing;
  return initializeApp({
    apiKey: env.FIREBASE_API_KEY,
    authDomain: env.FIREBASE_AUTH_DOMAIN,
    projectId: env.FIREBASE_PROJECT_ID,
    storageBucket: env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
    appId: env.FIREBASE_APP_ID
  });
}

export const firebaseClientApp = initFirebaseClient();
const rawDb = getFirestore(firebaseClientApp);

if (env.USE_FIREBASE_EMULATOR) {
  connectFirestoreEmulator(rawDb, "127.0.0.1", 8080);
}

// ---------- Firestore Admin-compatible lightweight wrapper ----------

class CompatDocSnapshot {
  constructor(
    public readonly id: string,
    public readonly ref: CompatDocRef,
    private readonly _data: Record<string, any> | undefined
  ) {}
  get exists(): boolean {
    return this._data !== undefined;
  }
  data(): Record<string, any> | undefined {
    return this._data;
  }
}

class CompatQueryDocSnapshot {
  constructor(
    public readonly id: string,
    public readonly ref: CompatDocRef,
    private readonly _data: Record<string, any>
  ) {}
  get exists(): true {
    return true;
  }
  data(): Record<string, any> {
    return this._data;
  }
}

class CompatQuerySnapshot {
  constructor(public readonly docs: CompatQueryDocSnapshot[]) {}
  get empty(): boolean {
    return this.docs.length === 0;
  }
  get size(): number {
    return this.docs.length;
  }
}

class CompatDocRef {
  constructor(public readonly rawRef: DocumentReference) {}
  get id(): string {
    return this.rawRef.id;
  }
  async get(): Promise<CompatDocSnapshot> {
    const snap = await getDoc(this.rawRef);
    return new CompatDocSnapshot(snap.id, this, snap.exists() ? snap.data() : undefined);
  }
  async set(data: Record<string, any>, options?: { merge?: boolean }): Promise<void> {
    if (options?.merge) {
      await setDoc(this.rawRef, data, { merge: true });
    } else {
      await setDoc(this.rawRef, data);
    }
  }
  async update(data: Record<string, any>): Promise<void> {
    await updateDoc(this.rawRef, data);
  }
}

class CompatQuery {
  constructor(
    protected readonly colPath: string,
    protected readonly constraints: QueryConstraint[] = []
  ) {}

  where(field: string, op: WhereFilterOp, value: unknown): CompatQuery {
    return new CompatQuery(this.colPath, [...this.constraints, fsWhere(field, op, value)]);
  }

  orderBy(field: string, dir: OrderByDirection = "asc"): CompatQuery {
    return new CompatQuery(this.colPath, [...this.constraints, fsOrderBy(field, dir)]);
  }

  limit(n: number): CompatQuery {
    return new CompatQuery(this.colPath, [...this.constraints, fsLimit(n)]);
  }

  async get(): Promise<CompatQuerySnapshot> {
    const colRef = fsCollection(rawDb, this.colPath);
    const q = this.constraints.length ? fsQuery(colRef, ...this.constraints) : colRef;
    const snap = await getDocs(q);
    return new CompatQuerySnapshot(
      snap.docs.map((d) => new CompatQueryDocSnapshot(d.id, new CompatDocRef(d.ref), d.data()))
    );
  }
}

class CompatCollectionRef extends CompatQuery {
  constructor(colPath: string) {
    super(colPath, []);
  }

  doc(id?: string): CompatDocRef {
    const colRef = fsCollection(rawDb, this.colPath);
    return new CompatDocRef(id ? fsDoc(colRef, id) : fsDoc(colRef));
  }

  async add(data: Record<string, any>): Promise<CompatDocRef> {
    const ref = await addDoc(fsCollection(rawDb, this.colPath), data);
    return new CompatDocRef(ref);
  }
}

class CompatTransaction {
  constructor(private readonly tx: Transaction) {}
  async get(docRef: CompatDocRef): Promise<CompatDocSnapshot> {
    const snap = await this.tx.get(docRef.rawRef);
    return new CompatDocSnapshot(snap.id, docRef, snap.exists() ? snap.data() : undefined);
  }
  set(docRef: CompatDocRef, data: Record<string, any>, options?: { merge?: boolean }): this {
    if (options?.merge) {
      this.tx.set(docRef.rawRef, data, { merge: true });
    } else {
      this.tx.set(docRef.rawRef, data);
    }
    return this;
  }
  update(docRef: CompatDocRef, data: Record<string, any>): this {
    this.tx.update(docRef.rawRef, data);
    return this;
  }
}

export const db = {
  collection(path: string): CompatCollectionRef {
    return new CompatCollectionRef(path);
  },
  async runTransaction<T>(fn: (tx: CompatTransaction) => Promise<T>): Promise<T> {
    return fsRunTransaction(rawDb, (tx) => fn(new CompatTransaction(tx)));
  }
};

export const FieldValue = {
  increment: (n: number) => increment(n)
};

// ---------- Firebase Identity Toolkit REST Auth (API Key only — ZERO Service Account!) ----------

const IDENTITY_BASE = env.USE_FIREBASE_EMULATOR
  ? "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1"
  : "https://identitytoolkit.googleapis.com/v1";

async function identityRequest<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${IDENTITY_BASE}/${endpoint}?key=${env.FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = (await res.json()) as Record<string, any>;
  if (!res.ok) {
    const message = data?.error?.message || `AUTH_HTTP_${res.status}`;
    const err = new Error(message) as Error & { code?: string };
    if (message === "EMAIL_EXISTS") err.code = "auth/email-already-exists";
    throw err;
  }
  return data as T;
}

export const adminAuth = {
  async verifyIdToken(idToken: string): Promise<{
    uid: string;
    email?: string;
    role?: string;
    producerId?: string;
  }> {
    const res = await identityRequest<{
      users?: { localId: string; email?: string; customAttributes?: string }[];
    }>("accounts:lookup", { idToken });

    const user = res.users?.[0];
    if (!user?.localId) {
      throw new Error("Invalid Firebase ID token");
    }

    let claims: Record<string, any> = {};
    if (user.customAttributes) {
      try {
        claims = JSON.parse(user.customAttributes);
      } catch {
        claims = {};
      }
    }

    return {
      uid: user.localId,
      email: user.email,
      role: claims.role,
      producerId: claims.producerId
    };
  },

  async createUser(params: { email: string; password: string; displayName?: string }) {
    const res = await identityRequest<{ localId: string; email: string; idToken?: string }>(
      "accounts:signUp",
      {
        email: params.email,
        password: params.password,
        returnSecureToken: true
      }
    );

    if (params.displayName && res.idToken) {
      await identityRequest("accounts:update", {
        idToken: res.idToken,
        displayName: params.displayName,
        returnSecureToken: false
      }).catch(() => undefined);
    }

    return { uid: res.localId, email: res.email };
  },

  async getUserByEmail(email: string) {
    const snap = await db.collection("users").where("email", "==", email).limit(1).get();
    const doc = snap.docs[0];
    if (!doc) throw new Error("auth/user-not-found");
    return { uid: doc.id, email };
  },

  async setCustomUserClaims(uid: string, claims: { role: string; producerId?: string }) {
    // Store authoritative role & producerId directly in Firestore users/{uid}
    await db.collection("users").doc(uid).set(
      {
        role: claims.role,
        ...(claims.producerId ? { producerId: claims.producerId } : {}),
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
  },

  async generatePasswordResetLink(email: string): Promise<string> {
    await identityRequest("accounts:sendOobCode", {
      requestType: "PASSWORD_RESET",
      email
    });
    return `${env.APP_BASE_URL}/producer/login`;
  }
};

export const adminMessaging = {
  async sendEachForMulticast(_payload: {
    tokens: string[];
    notification: { title: string; body: string };
    data?: Record<string, string>;
  }) {
    // Web Push multicast requires FCM server credentials; gracefully no-op in API-key-only mode
    return { responses: [] as { success: boolean; error?: { code?: string } }[] };
  }
};

export { Timestamp };
