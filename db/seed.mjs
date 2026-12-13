import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const MONGO_URI = process.env.MONGO_URI?.trim();
if (!MONGO_URI) {
  console.error("ERROR: MONGO_URI is missing in .env");
  process.exit(1);
}

const isReset = process.argv.includes("--reset");

const DUMMY_PRODUCT = {
  productId: "primal-gold-01",
  slug: "primal-gold",
  name: "Primal Gold (প্রাইমাল গোল্ড) - মধু, নাটস ও হারবাল মিক্সড",
  subtitle:
    "প্রকৃতির মহামূল্যবান উপাদান ও সুপারফুড গুলোর মেলবন্ধনে তৈরি সুস্বাস্থ্য ও স্ট্যামিনার পাওয়ারহাউজ। 💪",
  description:
    "প্রাইমাল গোল্ড (Primal Gold) হলো প্রাকৃতিক খাঁটি মধু, বাছাইকৃত প্রিমিয়াম নাটস এবং উপকারী ভেষজ উপাদানের এক অনন্য সমন্বয়। প্রতিদিনকার কর্মব্যস্ত জীবনে শরীরের শক্তি, রোগ প্রতিরোধ ক্ষমতা ও স্বাভাবিক স্ট্যামিনা ধরে রাখতে এটি সম্পূর্ণ প্রাকৃতিক ও নিরাপদ সুপারফুড হিসেবে কাজ করে।",
  highlights: [
    "১০০% খাঁটি প্রাকৃতিক মধু, কাঠবাদাম, কাজুবাদাম, পেস্তা ও আখরোটের সমৃদ্ধ মিশ্রণ",
    "প্রাকৃতিক সুপারফুড ও হারবাল উপাদানে ভরপুর — তাৎক্ষণিক এনার্জি ও স্ট্যামিনা জোগায়",
    "কোনো প্রকার কৃত্রিম চিনি, কেমিক্যাল, রঙ বা প্রিজারভেটিভ ছাড়াই প্রস্তুত",
    "হজমশক্তি, শারীরিক দুর্বলতা দূর করতে এবং সামগ্রিক সুস্থতায় কার্যকর",
  ],
  howToUse:
    "প্রতিদিন সকালে খালি পেটে অথবা রাতে ঘুমানোর আগে ১ থেকে ২ চা চামচ সরাসরি অথবা হালকা গরম দুধ/পানির সাথে মিশিয়ে সেবন করুন।",
  image: "/images/primal-gold.webp",
  images: ["/images/primal-gold.webp"],
  seoTitle:
    "Primal Gold (প্রাইমাল গোল্ড) - মধু, নাটস ও হারবাল মিক্সড | Nurshifa",
  seoDescription:
    "খাঁটি প্রাকৃতিক মধু, প্রিমিয়াম নাটস ও হারবাল সুপারফুডের সমন্বয়ে তৈরি Primal Gold অর্ডার করুন Nurshifa থেকে। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
  seoKeywords: [
    "Primal Gold",
    "প্রাইমাল গোল্ড",
    "Honey Nuts Mix",
    "Herbal Honey Bangladesh",
    "Nurshifa",
  ],
  variants: [
    {
      id: "450gm",
      label: "450gm",
      weightText: "450gm",
      price: 950,
      originalPrice: 1200,
      inStock: true,
    },
    {
      id: "900gm",
      label: "900gm",
      weightText: "900gm",
      price: 1500,
      originalPrice: 2000,
      inStock: true,
    },
  ],
};

const DUMMY_DELIVERY_AREAS = [
  {
    areaId: "inside-dhaka",
    label: "Inside Dhaka",
    charge: 60,
    estimatedDays: "1-2 Days",
    sortOrder: 1,
    isActive: true,
  },
  {
    areaId: "sub-dhaka",
    label: "Sub Dhaka",
    charge: 70,
    estimatedDays: "2-3 Days",
    sortOrder: 2,
    isActive: true,
  },
  {
    areaId: "outside-dhaka",
    label: "Outside Dhaka",
    charge: 100,
    estimatedDays: "2-4 Days",
    sortOrder: 3,
    isActive: true,
  },
];

const DUMMY_SETTINGS = {
  settingsId: "global",
  metaPixelId: "",
  metaPixelEnabled: false,
  metaCapiToken: "",
  metaTestEventCode: "",
  gtmId: "",
  gtmEnabled: false,
  ga4MeasurementId: "",
  ga4Enabled: false,
  tiktokPixelId: "",
  tiktokPixelEnabled: false,
  fakeOrderGuardEnabled: true,
  oneOrderPerDevice24h: true,
  cooldownMinutes: 15,
  maxOrdersPer24h: 1,
  blockRepeatedDigits: true,
  blockedPhones: [],
  blockedIpHashes: [],
  brandName: "Nurshifa",
  logoUrl: "",
  tagline:
    "Pure organic honey & foods, sourced from nature for your family's health.",
  hotlineDisplay: "09613-821489",
  hotlineHref: "tel:09613821489",
  telesalesNumbers: [
    { display: "09610-952952", href: "tel:+8809610952952" },
    { display: "09610-953953", href: "tel:+8809610953953" },
  ],
  email: "corporate@nurshifa.com",
  address: "Bosila Future Town, Mohammadpur, Dhaka-1207",
  addressHref:
    "https://maps.google.com/?q=Bosila+Future+Town+Mohammadpur+Dhaka+1207",
  copyright:
    "Copyright © Nurshifa 2026 – All Rights Reserved | Pure Natural & Herbal Store",
  trustSignals: [
    { id: "natural", label: "100% Natural", xlOnly: false },
    { id: "cod", label: "Cash on Delivery", xlOnly: false },
    { id: "delivery", label: "Fast Delivery", xlOnly: false },
    { id: "trusted", label: "Trusted by 10,000+ Customers", xlOnly: true },
  ],
  quickLinks: [
    { label: "Contact us", href: "#order-form" },
    { label: "About us", href: "#top" },
    { label: "Order Tracking", href: "#order-form" },
    { label: "Blog", href: "#top" },
    { label: "Careers", href: "#top" },
    { label: "Corporate orders", href: "#order-form" },
  ],
  supportLinks: [
    { label: "Shipping", href: "#order-form" },
    { label: "Returns & refunds", href: "#order-form" },
    { label: "Privacy policy", href: "#privacy-notice" },
    { label: "Terms & conditions", href: "#privacy-notice" },
    { label: "FAQ", href: "#top" },
  ],
  socials: [
    { name: "Facebook", href: "https://www.facebook.com" },
    { name: "Instagram", href: "https://www.instagram.com" },
    { name: "LinkedIn", href: "https://www.linkedin.com" },
    { name: "YouTube", href: "https://www.youtube.com" },
  ],
};

const DUMMY_ORDERS = [
  {
    orderId: "ORD-1046",
    customerName: "তানভীর আহমেদ",
    phone: "01712445566",
    normalizedPhone: "01712445566",
    address: "House 14, Road 6, Dhanmondi, Dhaka",
    notes: "বিকাল ৪টার পর ডেলিভারি দেবেন",
    productName: DUMMY_PRODUCT.name,
    variant: "900gm",
    quantity: 1,
    deliveryArea: "Inside Dhaka",
    deliveryCharge: 60,
    subtotal: 1500,
    total: 1560,
    status: "Pending",
  },
  {
    orderId: "ORD-1045",
    customerName: "সাদিয়া ইসলাম",
    phone: "01819332211",
    normalizedPhone: "01819332211",
    address: "Sector 11, Road 8, Uttara, Dhaka",
    notes: "",
    productName: DUMMY_PRODUCT.name,
    variant: "450gm",
    quantity: 2,
    deliveryArea: "Inside Dhaka",
    deliveryCharge: 60,
    subtotal: 1900,
    total: 1960,
    status: "Confirmed",
  },
  {
    orderId: "ORD-1044",
    customerName: "মাহমুদুল হাসান",
    phone: "01911778899",
    normalizedPhone: "01911778899",
    address: "Savar Bazar, Ashulia Road, Dhaka",
    notes: "কল দিয়ে আসবেন",
    productName: DUMMY_PRODUCT.name,
    variant: "450gm",
    quantity: 1,
    deliveryArea: "Sub Dhaka",
    deliveryCharge: 70,
    subtotal: 950,
    total: 1020,
    status: "Shipped",
  },
  {
    orderId: "ORD-1043",
    customerName: "রাফিউল করিম",
    phone: "01675990011",
    normalizedPhone: "01675990011",
    address: "Agrabad C/A, Lane 3, Chattogram",
    notes: "",
    productName: DUMMY_PRODUCT.name,
    variant: "900gm",
    quantity: 2,
    deliveryArea: "Outside Dhaka",
    deliveryCharge: 100,
    subtotal: 3000,
    total: 3100,
    status: "Delivered",
  },
  {
    orderId: "ORD-1042",
    customerName: "নুসরাত জাহান",
    phone: "01552884422",
    normalizedPhone: "01552884422",
    address: "Zindabazar Point, Sylhet",
    notes: "গিফট প্যাকিং হলে ভালো হয়",
    productName: DUMMY_PRODUCT.name,
    variant: "900gm",
    quantity: 1,
    deliveryArea: "Outside Dhaka",
    deliveryCharge: 100,
    subtotal: 1500,
    total: 1600,
    status: "Delivered",
  },
  {
    orderId: "ORD-1041",
    customerName: "ফয়সাল মাহমুদ",
    phone: "01309665544",
    normalizedPhone: "01309665544",
    address: "Chashara, Narayanganj",
    notes: "",
    productName: DUMMY_PRODUCT.name,
    variant: "450gm",
    quantity: 1,
    deliveryArea: "Sub Dhaka",
    deliveryCharge: 70,
    subtotal: 950,
    total: 1020,
    status: "Cancelled",
  },
];

const DUMMY_BLOCKED_ATTEMPTS = [
  {
    attemptId: "blk-seed-01",
    phone: "01711111111",
    customerName: "test user",
    address: "asdf test address",
    reason: "FAKE_PHONE_PATTERN",
    detail: "Rejected repeated-digit dummy BD phone number",
    ipHash: "seed-ip-hash-01",
  },
  {
    attemptId: "blk-seed-02",
    phone: "01812345678",
    customerName: "demo order",
    address: "Mirpur 10, Dhaka",
    reason: "DEVICE_24H_LIMIT",
    detail: "Blocked duplicate order from same device within 24 hours",
    ipHash: "seed-ip-hash-02",
  },
];

async function runSeed() {
  await mongoose.connect(MONGO_URI, {
    dbName: "nurshifa",
    bufferCommands: false,
  });

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("Database handle unavailable after connecting");
  }

  const now = new Date();
  const initialAdminEmail = (
    process.env.INITIAL_ADMIN_EMAIL || "admin@nurshifa.com"
  )
    .trim()
    .toLowerCase();
  const initialAdminPassword =
    process.env.INITIAL_ADMIN_PASSWORD || "Admin@1234";

  if (isReset) {
    console.log("--reset flag detected: clearing collections before seeding...");
    await Promise.all([
      db.collection("users").deleteMany({}),
      db.collection("products").deleteMany({}),
      db.collection("deliveryareas").deleteMany({}),
      db.collection("sitesettings").deleteMany({}),
      db.collection("orders").deleteMany({}),
      db.collection("blockedorderattempts").deleteMany({}),
      db.collection("auditlogs").deleteMany({}),
    ]);
  }

  // 1. Seed Users
  const usersCol = db.collection("users");
  if ((await usersCol.countDocuments()) === 0) {
    await usersCol.insertMany([
      {
        userId: "usr-admin-01",
        name: "Nurshifa Super Admin",
        email: initialAdminEmail,
        passwordHash: bcrypt.hashSync(initialAdminPassword, 10),
        role: "admin",
        status: "active",
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        userId: "usr-user-01",
        name: "Demo Customer",
        email: "user@nurshifa.com",
        passwordHash: bcrypt.hashSync("User@1234", 10),
        role: "user",
        status: "active",
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    console.log(`Seeded Users (Admin: ${initialAdminEmail})`);
  } else {
    console.log("Users collection already populated, skipping.");
  }

  // 2. Seed Single Product
  const productsCol = db.collection("products");
  if ((await productsCol.countDocuments()) === 0) {
    await productsCol.insertOne({
      ...DUMMY_PRODUCT,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Seeded Product: Primal Gold");
  } else {
    console.log("Products collection already populated, skipping.");
  }

  // 3. Seed Delivery Areas
  const deliveryCol = db.collection("deliveryareas");
  if ((await deliveryCol.countDocuments()) === 0) {
    await deliveryCol.insertMany(
      DUMMY_DELIVERY_AREAS.map((area) => ({
        ...area,
        createdAt: now,
        updatedAt: now,
      }))
    );
    console.log("Seeded 3 Delivery Zones");
  } else {
    console.log("Delivery areas collection already populated, skipping.");
  }

  // 4. Seed Global Site Settings
  const settingsCol = db.collection("sitesettings");
  if ((await settingsCol.countDocuments({ settingsId: "global" })) === 0) {
    await settingsCol.insertOne({
      ...DUMMY_SETTINGS,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Seeded Site Settings, Contact & Guard Rules");
  } else {
    console.log("Site settings already populated, skipping.");
  }

  // 5. Seed Sample Orders
  const ordersCol = db.collection("orders");
  if ((await ordersCol.countDocuments()) === 0) {
    await ordersCol.insertMany(
      DUMMY_ORDERS.map((order, idx) => {
        const created = new Date(now.getTime() - idx * 3 * 60 * 60 * 1000);
        return {
          ...order,
          clientIpHash: crypto
            .createHash("sha256")
            .update(`seed-ip-${idx}`)
            .digest("hex")
            .slice(0, 24),
          deviceHash: crypto
            .createHash("sha256")
            .update(`seed-dev-${idx}`)
            .digest("hex")
            .slice(0, 24),
          clientDeviceTokenHash: "",
          createdAt: created,
          updatedAt: created,
        };
      })
    );
    console.log(`Seeded ${DUMMY_ORDERS.length} Dummy Orders`);
  } else {
    console.log("Orders collection already populated, skipping.");
  }

  // 6. Seed Blocked Order Attempts
  const blockedCol = db.collection("blockedorderattempts");
  if ((await blockedCol.countDocuments()) === 0) {
    await blockedCol.insertMany(
      DUMMY_BLOCKED_ATTEMPTS.map((attempt, idx) => ({
        ...attempt,
        createdAt: new Date(now.getTime() - idx * 45 * 60 * 1000),
        updatedAt: now,
      }))
    );
    console.log(`Seeded ${DUMMY_BLOCKED_ATTEMPTS.length} Blocked Attempts`);
  }

  // 7. Seed Audit Logs
  const auditCol = db.collection("auditlogs");
  if ((await auditCol.countDocuments()) === 0) {
    await auditCol.insertMany([
      {
        logId: "log-seed-01",
        action: "PRODUCT_UPDATED",
        actorEmail: initialAdminEmail,
        target: DUMMY_PRODUCT.productId,
        detail: "Database seeded with Primal Gold product & delivery zones",
        severity: "info",
        createdAt: now,
        updatedAt: now,
      },
      {
        logId: "log-seed-02",
        action: "ORDER_BLOCKED_FAKE",
        actorEmail: "01711111111",
        target: "FAKE_PHONE_PATTERN",
        detail: "Blocked dummy spam phone number attempt",
        severity: "critical",
        createdAt: new Date(now.getTime() - 30 * 60 * 1000),
        updatedAt: now,
      },
    ]);
    console.log("Seeded Audit Logs");
  }

  await mongoose.disconnect();
  console.log("Database seed completed successfully!");
}

runSeed().catch(async (err) => {
  console.error("Database seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
