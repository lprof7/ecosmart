import { adminAuth, db } from "../../config/firebase.js";
import { toIsoString } from "../../shared/utils/hash.js";
import type { Locale, Role } from "../../shared/types/domain.js";

export interface UserProfile {
  uid: string;
  role: Role;
  producerId?: string;
  name: string;
  email: string;
  locale: Locale;
  status: "active" | "suspended";
  fcmTokens: string[];
  createdAt: string;
  updatedAt: string;
}

export class AuthRepository {
  private readonly users = db.collection("users");
  private readonly producers = db.collection("producers");

  async getUser(uid: string): Promise<UserProfile | null> {
    const snap = await this.users.doc(uid).get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    return {
      uid: snap.id,
      role: d.role,
      producerId: d.producerId,
      name: d.name ?? "",
      email: d.email ?? "",
      locale: d.locale ?? "ar",
      status: d.status ?? "active",
      fcmTokens: Array.isArray(d.fcmTokens) ? d.fcmTokens : [],
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt)
    };
  }

  async upsertUser(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
    const now = new Date().toISOString();
    const ref = this.users.doc(uid);
    const snap = await ref.get();
    if (!snap.exists) {
      const created: UserProfile = {
        uid,
        role: data.role ?? "producer",
        producerId: data.producerId,
        name: data.name ?? "",
        email: data.email ?? "",
        locale: data.locale ?? "ar",
        status: data.status ?? "active",
        fcmTokens: data.fcmTokens ?? [],
        createdAt: now,
        updatedAt: now
      };
      await ref.set(created);
      return created;
    }
    await ref.set({ ...data, updatedAt: now }, { merge: true });
    return (await this.getUser(uid))!;
  }

  async getProducerSummary(producerId: string) {
    const snap = await this.producers.doc(producerId).get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    return {
      id: snap.id,
      companyName: d.companyName,
      logo: d.logo ?? null,
      status: d.status ?? "active",
      subscription: d.subscription ?? null,
      settings: d.settings ?? null
    };
  }

  async setCustomClaims(uid: string, claims: { role: Role; producerId?: string }): Promise<void> {
    await adminAuth.setCustomUserClaims(uid, claims);
  }
}
