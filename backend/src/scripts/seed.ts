import { adminAuth, db } from "../config/firebase.js";
import { env } from "../config/env.js";
import { isoDateUtc, todayKeyUtc } from "../shared/utils/hash.js";

async function ensureUser(email: string, password: string, displayName: string) {
  try {
    const existing = await adminAuth.getUserByEmail(email);
    return existing;
  } catch {
    return adminAuth.createUser({ email, password, displayName });
  }
}

async function seed() {
  const now = new Date();
  const nowIso = now.toISOString();
  const nextMonth = new Date(now);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  // 1. Admin account
  const adminUser = await ensureUser("admin@ecosmart.dz", "Admin1234!", "EcoSmart Admin");
  await adminAuth.setCustomUserClaims(adminUser.uid, { role: "admin" });
  await db.collection("users").doc(adminUser.uid).set({
    role: "admin",
    name: "EcoSmart Admin",
    email: "admin@ecosmart.dz",
    locale: "ar",
    status: "active",
    fcmTokens: [],
    createdAt: nowIso,
    updatedAt: nowIso
  });

  // 2. Demo producer account
  const producerId = "prod_elwaha";
  const producerUser = await ensureUser("producer@elwaha.dz", "Producer1234!", "مزرعة الواحة");
  await adminAuth.setCustomUserClaims(producerUser.uid, {
    role: "producer",
    producerId
  });

  await db.collection("users").doc(producerUser.uid).set({
    role: "producer",
    producerId,
    name: "مزرعة الواحة",
    email: "producer@elwaha.dz",
    locale: "ar",
    status: "active",
    fcmTokens: [],
    createdAt: nowIso,
    updatedAt: nowIso
  });

  await db.collection("producers").doc(producerId).set({
    companyName: "مزرعة الواحة",
    email: "producer@elwaha.dz",
    ownerUid: producerUser.uid,
    logo: null,
    phone: "+213 555 12 34 56",
    address: "المنطقة الفلاحية، الوادي",
    wilaya: "الوادي",
    partnerProducers: ["تعاونية الجنوب العضوية", "مزارع بسكرة"],
    settings: {
      alertThreshold: 3,
      manualReportWeight: 0.5,
      expiryAlertDays: 3,
      channels: { inapp: true, push: false, email: true }
    },
    subscription: {
      plan: "pro",
      status: "active",
      monthlyPriceDzd: 18000,
      currentPeriodEnd: nextMonth.toISOString()
    },
    status: "active",
    createdAt: nowIso,
    updatedAt: nowIso
  });

  // 3. Two Products (AR/FR/EN)
  const prod1Id = "product_dried_tomato";
  await db.collection("products").doc(prod1Id).set({
    producerId,
    name: {
      ar: "طماطم مجففة عضوية",
      fr: "Tomates séchées biologiques",
      en: "Organic Dried Tomatoes"
    },
    story: {
      ar: "منتج جزائري طبيعي من مزارع وادي سوف، مجفف تحت الشمس دون مواد حافظة.",
      fr: "Produit algérien naturel de Oued Souf, séché au soleil sans conservateurs.",
      en: "Natural Algerian product from Oued Souf, sun-dried without preservatives."
    },
    ingredients: {
      ar: ["طماطم عضوية 97%", "ملح بحري 3%"],
      fr: ["Tomates biologiques 97%", "Sel marin 3%"],
      en: ["Organic tomatoes 97%", "Sea salt 3%"]
    },
    allergens: [],
    nutrition: {
      perHundred: { kcal: 258, fat: 3, sat: 0.4, carbs: 55, sugar: 37, protein: 14, salt: 2.1 }
    },
    storageAdvice: {
      ar: "يحفظ في مكان بارد وجاف بعيدًا عن أشعة الشمس المباشرة (15-22°م).",
      fr: "Conserver dans un endroit frais et sec à l'abri de la lumière (15-22°C).",
      en: "Store in a cool, dry place away from direct sunlight (15-22°C)."
    },
    usageTips: {
      ar: "مثالي مع زيت الزيتون والسلطات والأطباق التقليدية.",
      fr: "Idéal avec de l'huile d'olive, les salades et plats traditionnels.",
      en: "Ideal with olive oil, salads, and traditional dishes."
    },
    certifications: [{ name: "BIO DZ", issuer: "INPV" }],
    origin: { wilaya: "الوادي", description: "منتج محلي 100% من الجنوب الجزائري" },
    storageLimits: { minTempC: 10, maxTempC: 25, maxHumidityPct: 60 },
    images: [],
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso
  });

  const prod2Id = "product_deglet_nour";
  await db.collection("products").doc(prod2Id).set({
    producerId,
    name: {
      ar: "تمور دقلة نور ممتازة",
      fr: "Dattes Deglet Nour Extra",
      en: "Premium Deglet Nour Dates"
    },
    story: {
      ar: "تمور منتقاة يدويًا من واحات طولقة، مغلفة بأكياس EcoSmart الحيوية.",
      fr: "Dattes triées à la main des oasis de Tolga, en emballage biodégradable EcoSmart.",
      en: "Hand-selected dates from Tolga oases in EcoSmart biodegradable packaging."
    },
    ingredients: {
      ar: ["تمور دقلة نور طبيعية 100%"],
      fr: ["Dattes Deglet Nour naturelles 100%"],
      en: ["100% natural Deglet Nour dates"]
    },
    allergens: [],
    nutrition: {
      perHundred: { kcal: 282, fat: 0.4, sat: 0.1, carbs: 75, sugar: 63, protein: 2.5, salt: 0.02 }
    },
    storageAdvice: {
      ar: "يحفظ في درجة حرارة معتدلة (8-18°م).",
      fr: "Conserver à température fraîche (8-18°C).",
      en: "Keep in a cool place (8-18°C)."
    },
    usageTips: {
      ar: "تُستهلك مباشرة أو تُستخدم في الحلويات التقليدية.",
      fr: "À déguster directement ou en pâtisserie traditionnelle.",
      en: "Enjoy directly or in traditional pastries."
    },
    certifications: [{ name: "IG Tolga", issuer: "Ministère de l'Agriculture" }],
    origin: { wilaya: "بسكرة", description: "واحات طولقة — بسكرة" },
    storageLimits: { minTempC: 4, maxTempC: 20, maxHumidityPct: 65 },
    images: [],
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso
  });

  // 4. Three Batches + QR Codes
  const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString().slice(0, 10);
  const batches = [
    {
      id: "batch_lot001",
      productId: prod1Id,
      lotNumber: "LOT-001",
      productionDate: inDays(-15),
      expiryDate: inDays(45),
      quantityProduced: 500,
      quantityInStock: 310,
      destination: [{ wilaya: "الجزائر", pointOfSale: "سوق حيدرة العضوي" }, { wilaya: "وهران" }],
      qrId: "ecoLOT001ABC",
      status: "active",
      counters: { green: 42, yellow: 5, red: 1, inconclusive: 1, manualRed: 0 },
      alertScore: 1
    },
    {
      id: "batch_lot002",
      productId: prod2Id,
      lotNumber: "LOT-002",
      productionDate: inDays(-20),
      expiryDate: inDays(2),
      quantityProduced: 300,
      quantityInStock: 85,
      destination: [{ wilaya: "قسنطينة" }, { wilaya: "سطيف" }],
      qrId: "ecoLOT002DEF",
      status: "watch",
      counters: { green: 18, yellow: 4, red: 0, inconclusive: 0, manualRed: 0 },
      alertScore: 0
    },
    {
      id: "batch_lot003",
      productId: prod1Id,
      lotNumber: "LOT-003",
      productionDate: inDays(-5),
      expiryDate: inDays(60),
      quantityProduced: 400,
      quantityInStock: 400,
      destination: [{ wilaya: "الجزائر" }],
      qrId: "ecoLOT003GHI",
      status: "active",
      counters: { green: 10, yellow: 0, red: 0, inconclusive: 0, manualRed: 0 },
      alertScore: 0
    }
  ];

  for (const b of batches) {
    await db.collection("batches").doc(b.id).set({
      ...b,
      producerId,
      indicatorType: "natural_ph_humidity",
      lastScanAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso
    });
    await db.collection("qrCodes").doc(b.qrId).set({
      batchId: b.id,
      productId: b.productId,
      producerId,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso
    });
  }

  // 5. Daily stats for analytics
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 86_400_000);
    const key = `${producerId}_${todayKeyUtc(day)}`;
    const g = 8 + (6 - i) * 2;
    const y = i % 3 === 0 ? 2 : 1;
    const r = i === 1 ? 1 : 0;
    await db.collection("statsDaily").doc(key).set({
      producerId,
      date: isoDateUtc(day),
      totals: { scans: g + y + r, green: g, yellow: y, red: r, inconclusive: 0 },
      byProduct: {
        [prod1Id]: { scans: Math.ceil((g + y + r) * 0.6), green: Math.ceil(g * 0.6), yellow: y, red: r },
        [prod2Id]: { scans: Math.floor((g + y + r) * 0.4), green: Math.floor(g * 0.4), yellow: 0, red: 0 }
      },
      byWilaya: {
        الجزائر: { scans: g, red: r },
        وهران: { scans: y + 2, red: 0 },
        قسنطينة: { scans: 3, red: 0 }
      },
      updatedAt: nowIso
    });
  }

  console.log("Seed completed successfully!");
  console.log("  Admin login:    admin@ecosmart.dz / Admin1234!");
  console.log("  Producer login: producer@elwaha.dz / Producer1234!");
  console.log(`  Sample QR URL:  ${env.APP_BASE_URL}/s/ecoLOT001ABC`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
