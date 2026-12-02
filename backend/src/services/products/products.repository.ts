import { db } from "../../config/firebase.js";
import type { LocalizedList, LocalizedText, MediaAsset } from "../../shared/types/domain.js";
import { toIsoString } from "../../shared/utils/hash.js";

export interface Product {
  id: string;
  producerId: string;
  name: LocalizedText;
  story: LocalizedText;
  ingredients: LocalizedList;
  allergens: string[];
  nutrition: {
    perHundred: {
      kcal: number;
      fat: number;
      sat: number;
      carbs: number;
      sugar: number;
      protein: number;
      salt: number;
    };
  };
  storageAdvice: LocalizedText;
  usageTips: LocalizedText;
  certifications: { name: string; issuer?: string }[];
  origin: { wilaya: string; description: string };
  storageLimits?: { minTempC?: number; maxTempC?: number; maxHumidityPct?: number };
  images: MediaAsset[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

function mapProduct(id: string, d: FirebaseFirestore.DocumentData): Product {
  return {
    id,
    producerId: d.producerId,
    name: d.name ?? { ar: "", fr: "", en: "" },
    story: d.story ?? { ar: "", fr: "", en: "" },
    ingredients: d.ingredients ?? { ar: [], fr: [], en: [] },
    allergens: Array.isArray(d.allergens) ? d.allergens : [],
    nutrition: d.nutrition ?? {
      perHundred: { kcal: 0, fat: 0, sat: 0, carbs: 0, sugar: 0, protein: 0, salt: 0 }
    },
    storageAdvice: d.storageAdvice ?? { ar: "", fr: "", en: "" },
    usageTips: d.usageTips ?? { ar: "", fr: "", en: "" },
    certifications: Array.isArray(d.certifications) ? d.certifications : [],
    origin: d.origin ?? { wilaya: "", description: "" },
    storageLimits: d.storageLimits,
    images: Array.isArray(d.images) ? d.images : [],
    active: d.active !== false,
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt)
  };
}

export class ProductsRepository {
  private readonly collection = db.collection("products");

  async listByProducer(producerId: string, limit = 50): Promise<Product[]> {
    const snap = await this.collection
      .where("producerId", "==", producerId)
      .where("active", "==", true)
      .orderBy("createdAt", "desc")
      .limit(Math.min(limit, 50))
      .get();
    return snap.docs.map((doc) => mapProduct(doc.id, doc.data()));
  }

  async findById(id: string): Promise<Product | null> {
    const snap = await this.collection.doc(id).get();
    if (!snap.exists) return null;
    return mapProduct(snap.id, snap.data()!);
  }

  async findByIdForProducer(id: string, producerId: string): Promise<Product | null> {
    const product = await this.findById(id);
    if (!product || product.producerId !== producerId) return null;
    return product;
  }

  async create(
    producerId: string,
    data: Omit<Product, "id" | "producerId" | "active" | "createdAt" | "updatedAt">
  ): Promise<Product> {
    const now = new Date().toISOString();
    const record = {
      ...data,
      producerId,
      active: true,
      createdAt: now,
      updatedAt: now
    };
    const ref = await this.collection.add(record);
    return { id: ref.id, ...record };
  }

  async update(
    id: string,
    producerId: string,
    patch: Record<string, unknown>
  ): Promise<Product | null> {
    const existing = await this.findByIdForProducer(id, producerId);
    if (!existing) return null;
    await this.collection.doc(id).set({ ...patch, updatedAt: new Date().toISOString() }, { merge: true });
    return this.findById(id);
  }

  async softDelete(id: string, producerId: string): Promise<boolean> {
    const existing = await this.findByIdForProducer(id, producerId);
    if (!existing) return false;
    await this.collection.doc(id).set(
      { active: false, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return true;
  }
}
