import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {
  ADMIN_SAMPLE_ORDERS,
  DELIVERY_AREAS,
  DeliveryArea,
  ProductRichDescription,
  ProductVariant,
  SINGLE_PRODUCT,
  SITE_CONFIG,
  SingleProduct,
  TRUST_SIGNALS,
  TrustSignal,
} from "@/data/product";
import { connectMongo } from "@/db/mongodb";
import {
  AuditLogModel,
  BlockedOrderAttemptModel,
  DeliveryAreaModel,
  IAuditLogDoc,
  IBlockedOrderAttemptDoc,
  IDeliveryAreaDoc,
  IOrderDoc,
  IProductDoc,
  ISiteSettingsDoc,
  IUserDoc,
  OrderModel,
  ProductModel,
  SiteSettingsModel,
  UserModel,
} from "@/model/models";
import type { UserRole } from "@/types/next-auth";

export type UserStatus = "active" | "suspended";
export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface OrderRecord {
  id: string;
  customerName: string;
  phone: string;
  normalizedPhone?: string;
  address: string;
  notes?: string;
  productName?: string;
  variant: string;
  quantity: number;
  deliveryArea: string;
  deliveryCharge: number;
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface BlockedOrderAttemptRecord {
  id: string;
  phone: string;
  customerName: string;
  address: string;
  reason: string;
  detail: string;
  ipHash: string;
  createdAt: string;
}

export interface PublicTrackingConfig {
  metaPixelId: string;
  metaPixelEnabled: boolean;
  gtmId: string;
  gtmEnabled: boolean;
}

export interface AdminTrackingConfig extends PublicTrackingConfig {
  metaCapiToken: string;
  metaTestEventCode: string;
}

export interface FakeOrderGuardConfig {
  fakeOrderGuardEnabled: boolean;
  oneOrderPerDevice24h: boolean;
  cooldownMinutes: number;
  maxOrdersPer24h: number;
  blockRepeatedDigits: boolean;
  blockedPhones: string[];
  blockedIpHashes: string[];
}

export interface SiteProfileConfig {
  brandName: string;
  logoUrl: string;
  tagline: string;
  hotlineDisplay: string;
  hotlineHref: string;
  callNowNumber?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  floatingSupportMode?: "call" | "whatsapp";
  headerOrderLabel?: string;
  checkoutButtonLabel?: string;
  callButtonLabel?: string;
  whatsappButtonLabel?: string;
  contactPromptText?: string;
  privacyNoticeText?: string;
  orderSuccessTitle?: string;
  orderSuccessSubtitle?: string;
  telesalesNumbers: Array<{ display: string; href: string }>;
  email: string;
  address: string;
  addressHref: string;
  copyright: string;
  trustSignals: TrustSignal[];
  quickLinks: Array<{ label: string; href: string }>;
  supportLinks: Array<{ label: string; href: string }>;
  socials: Array<{ name: string; href: string }>;
}

export interface AdminSettingsConfig
  extends AdminTrackingConfig,
    FakeOrderGuardConfig,
    SiteProfileConfig {}

export interface SecurityAuditLog {
  id: string;
  action: IAuditLogDoc["action"];
  actorEmail: string;
  target: string;
  detail: string;
  severity: "info" | "warning" | "critical";
  createdAt: string;
}

let seedPromise: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  await connectMongo();
  if (!seedPromise) {
    seedPromise = (async () => {
      const alreadySeeded = await SiteSettingsModel.exists({
        settingsId: "global",
      });
      if (alreadySeeded) {
        return;
      }

      const [userCount, productCount, deliveryCount, settingsCount] =
        await Promise.all([
          UserModel.countDocuments(),
          ProductModel.countDocuments(),
          DeliveryAreaModel.countDocuments(),
          SiteSettingsModel.countDocuments(),
        ]);

      if (userCount === 0) {
        const initialEmail = (
          process.env.INITIAL_ADMIN_EMAIL || "admin@nurshifa.com"
        )
          .trim()
          .toLowerCase();
        const initialPassword =
          process.env.INITIAL_ADMIN_PASSWORD || "Admin@1234";
        const adminHash = bcrypt.hashSync(initialPassword, 10);
        const userHash = bcrypt.hashSync("User@1234", 10);
        await UserModel.create([
          {
            userId: "usr-admin-01",
            name: "Nurshifa Super Admin",
            email: initialEmail,
            passwordHash: adminHash,
            role: "admin",
            status: "active",
            lastLoginAt: null,
          },
          {
            userId: "usr-user-01",
            name: "Demo Customer",
            email: "user@nurshifa.com",
            passwordHash: userHash,
            role: "user",
            status: "active",
            lastLoginAt: null,
          },
        ]);
      }

      if (productCount === 0) {
        await ProductModel.create({
          productId: SINGLE_PRODUCT.id,
          slug: SINGLE_PRODUCT.slug,
          name: SINGLE_PRODUCT.name,
          subtitle: SINGLE_PRODUCT.subtitle,
          description: SINGLE_PRODUCT.description,
          highlights: SINGLE_PRODUCT.highlights,
          howToUse: SINGLE_PRODUCT.howToUse,
          richDescription: SINGLE_PRODUCT.richDescription ?? null,
          image: SINGLE_PRODUCT.image,
          images: SINGLE_PRODUCT.images,
          variants: SINGLE_PRODUCT.variants,
          seoTitle: SINGLE_PRODUCT.seoTitle ?? "",
          seoDescription: SINGLE_PRODUCT.seoDescription ?? "",
          seoKeywords: SINGLE_PRODUCT.seoKeywords ?? [],
        });
      }

      if (deliveryCount === 0) {
        await DeliveryAreaModel.create(
          DELIVERY_AREAS.map((area, index) => ({
            areaId: area.id,
            label: area.label,
            charge: area.charge,
            estimatedDays: area.estimatedDays ?? "1-3 Days",
            sortOrder: area.sortOrder ?? index + 1,
            isActive: area.isActive ?? true,
          }))
        );
      }

      if (settingsCount === 0) {
        await SiteSettingsModel.create({
          settingsId: "global",
          fakeOrderGuardEnabled: true,
          oneOrderPerDevice24h: true,
          cooldownMinutes: 15,
          maxOrdersPer24h: 1,
          blockRepeatedDigits: true,
          blockedPhones: [],
          blockedIpHashes: [],
          brandName: SITE_CONFIG.brandName,
          logoUrl: "",
          tagline: SITE_CONFIG.tagline,
          hotlineDisplay: SITE_CONFIG.hotlineDisplay,
          hotlineHref: SITE_CONFIG.hotlineHref,
          whatsappNumber: "",
          telesalesNumbers: SITE_CONFIG.telesalesNumbers,
          email: SITE_CONFIG.email,
          address: SITE_CONFIG.address,
          addressHref: SITE_CONFIG.addressHref,
          copyright: SITE_CONFIG.copyright,
          trustSignals: TRUST_SIGNALS,
          quickLinks: SITE_CONFIG.quickLinks,
          supportLinks: SITE_CONFIG.supportLinks,
          socials: SITE_CONFIG.socials,
        });
      }

      const orderCount = await OrderModel.countDocuments();
      if (orderCount === 0) {
        await OrderModel.create(
          ADMIN_SAMPLE_ORDERS.map((order) => {
            const deliveryCharge =
              order.deliveryArea === "Inside Dhaka"
                ? 60
                : order.deliveryArea === "Sub Dhaka"
                  ? 70
                  : 100;
            return {
              orderId: order.id,
              customerName: order.customerName,
              phone: order.phone,
              normalizedPhone: order.phone.replace(/[^\d]/g, ""),
              clientIpHash: "",
              address: order.address,
              notes: "",
              productName: SINGLE_PRODUCT.name,
              variant: order.variant,
              quantity: order.quantity,
              deliveryArea: order.deliveryArea,
              deliveryCharge,
              subtotal: order.total - deliveryCharge,
              total: order.total,
              status: order.status as OrderStatus,
            };
          })
        );
      }

      const logCount = await AuditLogModel.countDocuments();
      if (logCount === 0) {
        await AuditLogModel.create({
          logId: "log-seed-01",
          action: "LOGIN_SUCCESS",
          actorEmail: "admin@nurshifa.com",
          target: "MongoDB Atlas",
          detail: "MongoDB store bootstrapped with product, delivery zones & RBAC",
          severity: "info",
        });
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

function mapUser(doc: IUserDoc): StoredUser {
  return {
    id: doc.userId,
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    lastLoginAt: doc.lastLoginAt ? doc.lastLoginAt.toISOString() : null,
  };
}

export function toSafeUser(user: StoredUser): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function mapProduct(doc: IProductDoc): SingleProduct {
  const images =
    Array.isArray(doc.images) && doc.images.length > 0
      ? doc.images
      : [doc.image];
  return {
    id: doc.productId,
    slug: doc.slug,
    name: doc.name,
    subtitle: doc.subtitle,
    description: doc.description,
    highlights: doc.highlights ?? [],
    howToUse: doc.howToUse ?? "",
    richDescription:
      doc.richDescription && typeof doc.richDescription === "object"
        ? doc.richDescription
        : SINGLE_PRODUCT.richDescription,
    image: images[0] || doc.image,
    images,
    variants: doc.variants.map((v) => ({
      id: v.id,
      label: v.label,
      weightText: v.weightText,
      price: v.price,
      originalPrice: v.originalPrice,
      inStock: v.inStock,
    })),
    seoTitle: doc.seoTitle || undefined,
    seoDescription: doc.seoDescription || undefined,
    seoKeywords: doc.seoKeywords ?? [],
  };
}

function mapDeliveryArea(doc: IDeliveryAreaDoc): DeliveryArea {
  return {
    id: doc.areaId,
    label: doc.label,
    charge: doc.charge,
    estimatedDays: doc.estimatedDays,
    sortOrder: doc.sortOrder,
    isActive: doc.isActive,
  };
}

function mapOrder(doc: IOrderDoc): OrderRecord {
  return {
    id: doc.orderId,
    customerName: doc.customerName,
    phone: doc.phone,
    normalizedPhone: doc.normalizedPhone,
    address: doc.address,
    notes: doc.notes,
    productName: doc.productName,
    variant: doc.variant,
    quantity: doc.quantity,
    deliveryArea: doc.deliveryArea,
    deliveryCharge: doc.deliveryCharge,
    subtotal: doc.subtotal,
    total: doc.total,
    status: doc.status,
    createdAt: doc.createdAt.toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function mapBlockedAttempt(
  doc: IBlockedOrderAttemptDoc
): BlockedOrderAttemptRecord {
  return {
    id: doc.attemptId,
    phone: doc.phone,
    customerName: doc.customerName,
    address: doc.address,
    reason: doc.reason,
    detail: doc.detail,
    ipHash: doc.ipHash,
    createdAt: doc.createdAt.toISOString(),
  };
}

function mapSettings(doc: ISiteSettingsDoc | null): AdminSettingsConfig {
  return {
    metaPixelId: doc?.metaPixelId ?? "",
    metaPixelEnabled: doc?.metaPixelEnabled ?? false,
    metaCapiToken: doc?.metaCapiToken ?? "",
    metaTestEventCode: doc?.metaTestEventCode ?? "",
    gtmId: doc?.gtmId ?? "",
    gtmEnabled: doc?.gtmEnabled ?? false,
    fakeOrderGuardEnabled: doc?.fakeOrderGuardEnabled ?? true,
    oneOrderPerDevice24h: doc?.oneOrderPerDevice24h ?? true,
    cooldownMinutes: doc?.cooldownMinutes ?? 15,
    maxOrdersPer24h: doc?.maxOrdersPer24h ?? 1,
    blockRepeatedDigits: doc?.blockRepeatedDigits ?? true,
    blockedPhones: doc?.blockedPhones ?? [],
    blockedIpHashes: doc?.blockedIpHashes ?? [],
    brandName: doc?.brandName || SITE_CONFIG.brandName,
    logoUrl: doc?.logoUrl ?? "",
    tagline: doc?.tagline || SITE_CONFIG.tagline,
    hotlineDisplay: doc?.hotlineDisplay || SITE_CONFIG.hotlineDisplay,
    hotlineHref: doc?.hotlineHref || SITE_CONFIG.hotlineHref,
    callNowNumber: doc?.callNowNumber ?? "",
    whatsappNumber: doc?.whatsappNumber ?? "",
    whatsappMessage: doc?.whatsappMessage ?? "",
    floatingSupportMode:
      doc?.floatingSupportMode === "call" ? "call" : "whatsapp",
    headerOrderLabel: doc?.headerOrderLabel || "Order Now",
    checkoutButtonLabel: doc?.checkoutButtonLabel || "অর্ডার কনফার্ম করুন",
    callButtonLabel: doc?.callButtonLabel || "Call Now",
    whatsappButtonLabel: doc?.whatsappButtonLabel || "WhatsApp",
    contactPromptText:
      doc?.contactPromptText || "সরাসরি কথা বলে অর্ডার করতে যোগাযোগ করুন",
    privacyNoticeText:
      doc?.privacyNoticeText ||
      "Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy.",
    orderSuccessTitle:
      doc?.orderSuccessTitle || "ধন্যবাদ! আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে",
    orderSuccessSubtitle:
      doc?.orderSuccessSubtitle ||
      "আমাদের প্রতিনিধি শীঘ্রই কল করে আপনার অর্ডারটি কনফার্ম করবেন।",
    telesalesNumbers:
      Array.isArray(doc?.telesalesNumbers) && doc.telesalesNumbers.length > 0
        ? doc.telesalesNumbers
        : SITE_CONFIG.telesalesNumbers,
    email: doc?.email || SITE_CONFIG.email,
    address: doc?.address || SITE_CONFIG.address,
    addressHref: doc?.addressHref || SITE_CONFIG.addressHref,
    copyright: doc?.copyright || SITE_CONFIG.copyright,
    trustSignals:
      Array.isArray(doc?.trustSignals) && doc.trustSignals.length > 0
        ? doc.trustSignals
        : TRUST_SIGNALS,
    quickLinks:
      Array.isArray(doc?.quickLinks) && doc.quickLinks.length > 0
        ? doc.quickLinks
        : SITE_CONFIG.quickLinks,
    supportLinks:
      Array.isArray(doc?.supportLinks) && doc.supportLinks.length > 0
        ? doc.supportLinks
        : SITE_CONFIG.supportLinks,
    socials:
      Array.isArray(doc?.socials) && doc.socials.length > 0
        ? doc.socials
        : SITE_CONFIG.socials,
  };
}

function mapAuditLog(doc: IAuditLogDoc): SecurityAuditLog {
  return {
    id: doc.logId,
    action: doc.action,
    actorEmail: doc.actorEmail,
    target: doc.target,
    detail: doc.detail,
    severity: doc.severity,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function appendAuditLog(
  entry: Omit<SecurityAuditLog, "id" | "createdAt">
): Promise<SecurityAuditLog> {
  await connectMongo();
  const created = await AuditLogModel.create({
    logId: `log-${crypto.randomUUID().slice(0, 8)}`,
    ...entry,
  });
  return mapAuditLog(created.toObject());
}

export async function findUserByEmail(
  email: string
): Promise<StoredUser | undefined> {
  await ensureSeeded();
  const normalized = email.trim().toLowerCase();
  const doc = await UserModel.findOne({ email: normalized }).lean<IUserDoc>();
  return doc ? mapUser(doc) : undefined;
}

export async function recordUserLogin(userId: string): Promise<void> {
  await ensureSeeded();
  await UserModel.updateOne(
    { userId },
    { $set: { lastLoginAt: new Date() } }
  );
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  actorEmail?: string;
}): Promise<SafeUser> {
  await ensureSeeded();
  const normalizedEmail = input.email.trim().toLowerCase();
  const exists = await UserModel.exists({ email: normalizedEmail });
  if (exists) {
    throw new Error("EMAIL_EXISTS");
  }

  const passwordHash = bcrypt.hashSync(input.password, 10);
  const created = await UserModel.create({
    userId: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: input.role,
    status: "active",
    lastLoginAt: null,
  });

  await appendAuditLog({
    action: "REGISTER",
    actorEmail: input.actorEmail ?? created.email,
    target: created.email,
    detail: `Created new ${created.role} account (${created.email})`,
    severity: created.role === "admin" ? "warning" : "info",
  });

  return toSafeUser(mapUser(created.toObject()));
}

export async function getSingleProduct(): Promise<SingleProduct> {
  await ensureSeeded();
  const doc = await ProductModel.findOne().lean<IProductDoc>();
  return doc ? mapProduct(doc) : SINGLE_PRODUCT;
}

export async function getDeliveryAreas(
  activeOnly = false
): Promise<DeliveryArea[]> {
  await ensureSeeded();
  const query = activeOnly ? { isActive: true } : {};
  const docs = await DeliveryAreaModel.find(query)
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean<IDeliveryAreaDoc[]>();
  return docs.map(mapDeliveryArea);
}

export async function getAdminSettings(): Promise<AdminSettingsConfig> {
  await ensureSeeded();
  const doc = await SiteSettingsModel.findOne({
    settingsId: "global",
  }).lean<ISiteSettingsDoc>();
  return mapSettings(doc);
}

export interface CheckoutValidationSnapshot {
  productName: string;
  variants: ProductVariant[];
  deliveryAreas: DeliveryArea[];
  settings: AdminSettingsConfig;
}

export async function getCheckoutValidationSnapshot(): Promise<CheckoutValidationSnapshot> {
  await ensureSeeded();
  const [productDoc, areaDocs, settingsDoc] = await Promise.all([
    ProductModel.findOne()
      .select({ name: 1, variants: 1 })
      .lean<Pick<IProductDoc, "name" | "variants"> | null>(),
    DeliveryAreaModel.find({ isActive: true })
      .select({ areaId: 1, label: 1, charge: 1, estimatedDays: 1, sortOrder: 1, isActive: 1 })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean<IDeliveryAreaDoc[]>(),
    SiteSettingsModel.findOne({ settingsId: "global" })
      .select({
        fakeOrderGuardEnabled: 1,
        oneOrderPerDevice24h: 1,
        cooldownMinutes: 1,
        maxOrdersPer24h: 1,
        blockRepeatedDigits: 1,
        blockedPhones: 1,
        blockedIpHashes: 1,
        hotlineDisplay: 1,
        metaPixelId: 1,
        metaPixelEnabled: 1,
        metaCapiToken: 1,
        metaTestEventCode: 1,
      })
      .lean<ISiteSettingsDoc | null>(),
  ]);

  return {
    productName: productDoc?.name ?? SINGLE_PRODUCT.name,
    variants: productDoc?.variants?.length
      ? productDoc.variants.map((v) => ({
          id: v.id,
          label: v.label,
          weightText: v.weightText,
          price: v.price,
          originalPrice: v.originalPrice,
          inStock: v.inStock,
        }))
      : SINGLE_PRODUCT.variants,
    deliveryAreas:
      areaDocs.length > 0 ? areaDocs.map(mapDeliveryArea) : DELIVERY_AREAS,
    settings: mapSettings(settingsDoc),
  };
}

export async function getPublicStorefrontSettings(): Promise<{
  trackingConfig: PublicTrackingConfig;
  siteConfig: SiteProfileConfig;
}> {
  const s = await getAdminSettings();
  return {
    trackingConfig: {
      metaPixelId: s.metaPixelId,
      metaPixelEnabled: s.metaPixelEnabled,
      gtmId: s.gtmId,
      gtmEnabled: s.gtmEnabled,
    },
    siteConfig: {
      brandName: s.brandName,
      logoUrl: s.logoUrl,
      tagline: s.tagline,
      hotlineDisplay: s.hotlineDisplay,
      hotlineHref: s.hotlineHref,
      callNowNumber: s.callNowNumber ?? "",
      whatsappNumber: s.whatsappNumber ?? "",
      whatsappMessage: s.whatsappMessage ?? "",
      floatingSupportMode: s.floatingSupportMode ?? "whatsapp",
      headerOrderLabel: s.headerOrderLabel ?? "Order Now",
      checkoutButtonLabel: s.checkoutButtonLabel ?? "অর্ডার কনফার্ম করুন",
      callButtonLabel: s.callButtonLabel ?? "Call Now",
      whatsappButtonLabel: s.whatsappButtonLabel ?? "WhatsApp",
      contactPromptText:
        s.contactPromptText ?? "সরাসরি কথা বলে অর্ডার করতে যোগাযোগ করুন",
      privacyNoticeText: s.privacyNoticeText ?? "",
      orderSuccessTitle: s.orderSuccessTitle ?? "",
      orderSuccessSubtitle: s.orderSuccessSubtitle ?? "",
      telesalesNumbers: s.telesalesNumbers,
      email: s.email,
      address: s.address,
      addressHref: s.addressHref,
      copyright: s.copyright,
      trustSignals: s.trustSignals,
      quickLinks: s.quickLinks,
      supportLinks: s.supportLinks,
      socials: s.socials,
    },
  };
}

export async function getPublicTrackingConfig(): Promise<PublicTrackingConfig> {
  const { trackingConfig } = await getPublicStorefrontSettings();
  return trackingConfig;
}

export async function getPublicSiteProfile(): Promise<SiteProfileConfig> {
  const { siteConfig } = await getPublicStorefrontSettings();
  return siteConfig;
}

export async function updateSiteProfile(
  patch: Partial<SiteProfileConfig>,
  actorEmail: string
): Promise<AdminSettingsConfig> {
  await ensureSeeded();
  const doc = await SiteSettingsModel.findOneAndUpdate(
    { settingsId: "global" },
    { $set: patch },
    { returnDocument: "after", upsert: true }
  ).lean<ISiteSettingsDoc>();

  await appendAuditLog({
    action: "SITE_PROFILE_UPDATED",
    actorEmail,
    target: "Site Profile",
    detail: `Updated site contact & brand settings (${doc.brandName})`,
    severity: "info",
  });

  return mapSettings(doc);
}

export async function updateTrackingSettings(
  patch: Partial<AdminTrackingConfig>,
  actorEmail: string
): Promise<AdminSettingsConfig> {
  await ensureSeeded();
  const doc = await SiteSettingsModel.findOneAndUpdate(
    { settingsId: "global" },
    { $set: patch },
    { returnDocument: "after", upsert: true }
  ).lean<ISiteSettingsDoc>();

  await appendAuditLog({
    action: "TRACKING_UPDATED",
    actorEmail,
    target: "Pixel & GTM",
    detail: `Updated tracking tags (Meta=${doc.metaPixelEnabled ? "ON" : "OFF"}, GTM=${doc.gtmEnabled ? "ON" : "OFF"})`,
    severity: "info",
  });

  return mapSettings(doc);
}

export async function updateFakeGuardSettings(
  patch: Partial<FakeOrderGuardConfig>,
  actorEmail: string
): Promise<AdminSettingsConfig> {
  await ensureSeeded();
  const doc = await SiteSettingsModel.findOneAndUpdate(
    { settingsId: "global" },
    { $set: patch },
    { returnDocument: "after", upsert: true }
  ).lean<ISiteSettingsDoc>();

  await appendAuditLog({
    action: "FAKE_GUARD_UPDATED",
    actorEmail,
    target: "Fake Order Guard",
    detail: `Updated guard (enabled=${doc.fakeOrderGuardEnabled}, cooldown=${doc.cooldownMinutes}m, max24h=${doc.maxOrdersPer24h})`,
    severity: "warning",
  });

  return mapSettings(doc);
}

export async function blockOrUnblockPhone(
  phone: string,
  block: boolean,
  actorEmail: string
): Promise<AdminSettingsConfig> {
  await ensureSeeded();
  const normalized = phone.trim();
  const updateOp = block
    ? { $addToSet: { blockedPhones: normalized } }
    : { $pull: { blockedPhones: normalized } };

  const doc = await SiteSettingsModel.findOneAndUpdate(
    { settingsId: "global" },
    updateOp,
    { returnDocument: "after", upsert: true }
  ).lean<ISiteSettingsDoc>();

  await appendAuditLog({
    action: "FAKE_GUARD_UPDATED",
    actorEmail,
    target: normalized,
    detail: block
      ? `Added ${normalized} to Fake Order Blacklist`
      : `Removed ${normalized} from Fake Order Blacklist`,
    severity: "warning",
  });

  return mapSettings(doc);
}

export async function recordBlockedOrderAttempt(input: {
  phone: string;
  customerName: string;
  address: string;
  reason: string;
  detail: string;
  ipHash: string;
}): Promise<void> {
  await connectMongo();
  await Promise.all([
    BlockedOrderAttemptModel.create({
      attemptId: `blk-${crypto.randomUUID().slice(0, 8)}`,
      ...input,
    }),
    appendAuditLog({
      action: "ORDER_BLOCKED_FAKE",
      actorEmail: input.phone || "unknown",
      target: input.reason,
      detail: input.detail,
      severity: "critical",
    }),
  ]);
}

export async function countRecentOrdersForGuard(params: {
  normalizedPhone: string;
  ipHash: string;
  deviceHash: string;
  clientDeviceTokenHash: string;
  cooldownMinutes: number;
}): Promise<{
  inCooldown: boolean;
  count24h: number;
  deviceOrderCount24h: number;
}> {
  await connectMongo();
  const now = Date.now();
  const cooldownMs = params.cooldownMinutes * 60 * 1000;
  const last24hMs = 24 * 60 * 60 * 1000;
  const lookbackDate = new Date(now - Math.max(cooldownMs, last24hMs));
  const cooldownCutoff = now - cooldownMs;
  const last24hCutoff = now - last24hMs;

  const deviceMatchOr: Array<Record<string, string>> = [
    { normalizedPhone: params.normalizedPhone },
  ];
  if (params.deviceHash) {
    deviceMatchOr.push({ deviceHash: params.deviceHash });
  }
  if (params.clientDeviceTokenHash) {
    deviceMatchOr.push({ clientDeviceTokenHash: params.clientDeviceTokenHash });
  }
  if (params.ipHash) {
    deviceMatchOr.push({ clientIpHash: params.ipHash });
  }

  // Single indexed query with tight projection & limit
  const hits = await OrderModel.find({
    $or: deviceMatchOr,
    status: { $ne: "Cancelled" },
    createdAt: { $gte: lookbackDate },
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .select({ createdAt: 1, normalizedPhone: 1, clientIpHash: 1 })
    .lean<
      Array<{
        createdAt: Date;
        normalizedPhone?: string;
        clientIpHash?: string;
      }>
    >();

  let inCooldown = false;
  let count24h = 0;
  let deviceOrderCount24h = 0;

  for (const hit of hits) {
    const ts = new Date(hit.createdAt).getTime();
    if (ts >= cooldownCutoff) {
      inCooldown = true;
    }
    if (ts >= last24hCutoff) {
      deviceOrderCount24h += 1;
      if (
        hit.normalizedPhone === params.normalizedPhone ||
        (params.ipHash && hit.clientIpHash === params.ipHash)
      ) {
        count24h += 1;
      }
    }
  }

  return {
    inCooldown,
    count24h,
    deviceOrderCount24h,
  };
}

export interface AdminNavCounts {
  pendingOrders: number;
  deliveryAreas: number;
  blockedAttempts: number;
  users: number;
}

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  await ensureSeeded();
  const [pendingOrders, deliveryAreas, blockedAttempts, users] =
    await Promise.all([
      OrderModel.countDocuments({ status: "Pending" }),
      DeliveryAreaModel.countDocuments(),
      BlockedOrderAttemptModel.countDocuments(),
      UserModel.countDocuments(),
    ]);
  return {
    pendingOrders,
    deliveryAreas,
    blockedAttempts,
    users,
  };
}

export async function getAdminOrdersList(): Promise<OrderRecord[]> {
  await ensureSeeded();
  const docs = await OrderModel.find().sort({ createdAt: -1 }).lean<IOrderDoc[]>();
  return docs.map(mapOrder);
}

export async function getAdminSecurityData(): Promise<{
  users: SafeUser[];
  auditLogs: SecurityAuditLog[];
}> {
  await ensureSeeded();
  const [userDocs, logDocs] = await Promise.all([
    UserModel.find().sort({ createdAt: -1 }).lean<IUserDoc[]>(),
    AuditLogModel.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean<IAuditLogDoc[]>(),
  ]);
  return {
    users: userDocs.map((u) => toSafeUser(mapUser(u))),
    auditLogs: logDocs.map(mapAuditLog),
  };
}

export async function getAdminBlockedAttempts(): Promise<
  BlockedOrderAttemptRecord[]
> {
  await ensureSeeded();
  const docs = await BlockedOrderAttemptModel.find()
    .sort({ createdAt: -1 })
    .limit(50)
    .lean<IBlockedOrderAttemptDoc[]>();
  return docs.map(mapBlockedAttempt);
}

export async function getStoreSnapshot(): Promise<{
  product: SingleProduct;
  deliveryAreas: DeliveryArea[];
  orders: OrderRecord[];
  users: SafeUser[];
  auditLogs: SecurityAuditLog[];
  settings: AdminSettingsConfig;
  blockedAttempts: BlockedOrderAttemptRecord[];
}> {
  await ensureSeeded();
  const [
    productDoc,
    areaDocs,
    orderDocs,
    userDocs,
    logDocs,
    settingsDoc,
    blockedDocs,
  ] = await Promise.all([
    ProductModel.findOne().lean<IProductDoc>(),
    DeliveryAreaModel.find()
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean<IDeliveryAreaDoc[]>(),
    OrderModel.find().sort({ createdAt: -1 }).lean<IOrderDoc[]>(),
    UserModel.find().sort({ createdAt: -1 }).lean<IUserDoc[]>(),
    AuditLogModel.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean<IAuditLogDoc[]>(),
    SiteSettingsModel.findOne({
      settingsId: "global",
    }).lean<ISiteSettingsDoc>(),
    BlockedOrderAttemptModel.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean<IBlockedOrderAttemptDoc[]>(),
  ]);

  return {
    product: productDoc ? mapProduct(productDoc) : SINGLE_PRODUCT,
    deliveryAreas: areaDocs.map(mapDeliveryArea),
    orders: orderDocs.map(mapOrder),
    users: userDocs.map((u) => toSafeUser(mapUser(u))),
    auditLogs: logDocs.map(mapAuditLog),
    settings: mapSettings(settingsDoc),
    blockedAttempts: blockedDocs.map(mapBlockedAttempt),
  };
}

export async function updateSingleProduct(input: {
  name: string;
  subtitle: string;
  description?: string;
  highlights?: string[];
  howToUse?: string;
  richDescription?: ProductRichDescription;
  image?: string;
  images?: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  variants: ProductVariant[];
  actorEmail: string;
}): Promise<SingleProduct> {
  await ensureSeeded();
  const doc = await ProductModel.findOne();
  if (!doc) {
    throw new Error("Product record not found");
  }

  doc.name = input.name;
  doc.subtitle = input.subtitle;
  if (typeof input.description === "string") doc.description = input.description;
  if (Array.isArray(input.highlights)) doc.highlights = input.highlights;
  if (typeof input.howToUse === "string") doc.howToUse = input.howToUse;
  if (input.richDescription && typeof input.richDescription === "object") {
    doc.richDescription = input.richDescription;
    doc.markModified("richDescription");
  }
  if (Array.isArray(input.images) && input.images.length > 0) {
    doc.images = input.images;
    doc.image = input.images[0];
  } else if (typeof input.image === "string" && input.image.trim()) {
    doc.image = input.image.trim();
    doc.images = [input.image.trim()];
  }
  if (typeof input.seoTitle === "string") doc.seoTitle = input.seoTitle;
  if (typeof input.seoDescription === "string") {
    doc.seoDescription = input.seoDescription;
  }
  if (Array.isArray(input.seoKeywords)) doc.seoKeywords = input.seoKeywords;
  doc.variants = input.variants;

  await doc.save();

  await appendAuditLog({
    action: "PRODUCT_UPDATED",
    actorEmail: input.actorEmail,
    target: doc.productId,
    detail: `Updated product "${doc.name}" (${doc.variants.length} variants)`,
    severity: "info",
  });

  return mapProduct(doc.toObject());
}

export async function createDeliveryArea(input: {
  label: string;
  charge: number;
  estimatedDays: string;
  sortOrder: number;
  isActive: boolean;
  actorEmail: string;
}): Promise<DeliveryArea> {
  await ensureSeeded();
  const slugBase = input.label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const areaId = `${slugBase || "zone"}-${crypto.randomUUID().slice(0, 4)}`;

  const created = await DeliveryAreaModel.create({
    areaId,
    label: input.label,
    charge: input.charge,
    estimatedDays: input.estimatedDays,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  });

  await appendAuditLog({
    action: "DELIVERY_UPDATED",
    actorEmail: input.actorEmail,
    target: areaId,
    detail: `Added delivery zone "${input.label}" (৳${input.charge})`,
    severity: "info",
  });

  return mapDeliveryArea(created.toObject());
}

export async function updateDeliveryArea(
  areaId: string,
  patch: {
    label?: string;
    charge?: number;
    estimatedDays?: string;
    sortOrder?: number;
    isActive?: boolean;
  },
  actorEmail: string
): Promise<DeliveryArea | null> {
  await ensureSeeded();
  const doc = await DeliveryAreaModel.findOne({ areaId });
  if (!doc) return null;

  if (typeof patch.label === "string" && patch.label.trim()) {
    doc.label = patch.label.trim();
  }
  if (typeof patch.charge === "number" && Number.isFinite(patch.charge)) {
    doc.charge = patch.charge;
  }
  if (typeof patch.estimatedDays === "string") {
    doc.estimatedDays = patch.estimatedDays.trim() || "1-3 Days";
  }
  if (typeof patch.sortOrder === "number" && Number.isFinite(patch.sortOrder)) {
    doc.sortOrder = patch.sortOrder;
  }
  if (typeof patch.isActive === "boolean") {
    if (!patch.isActive) {
      const otherActiveCount = await DeliveryAreaModel.countDocuments({
        areaId: { $ne: areaId },
        isActive: true,
      });
      if (otherActiveCount === 0) {
        throw new Error("LAST_ACTIVE_DELIVERY");
      }
    }
    doc.isActive = patch.isActive;
  }

  await doc.save();

  await appendAuditLog({
    action: "DELIVERY_UPDATED",
    actorEmail,
    target: areaId,
    detail: `Updated "${doc.label}" (৳${doc.charge}, active=${doc.isActive})`,
    severity: "info",
  });

  return mapDeliveryArea(doc.toObject());
}

export async function deleteDeliveryArea(
  areaId: string,
  actorEmail: string
): Promise<boolean> {
  await ensureSeeded();
  const totalCount = await DeliveryAreaModel.countDocuments();
  if (totalCount <= 1) {
    throw new Error("LAST_DELIVERY_ZONE");
  }

  const target = await DeliveryAreaModel.findOne({ areaId });
  if (!target) return false;

  if (target.isActive) {
    const otherActive = await DeliveryAreaModel.countDocuments({
      areaId: { $ne: areaId },
      isActive: true,
    });
    if (otherActive === 0) {
      throw new Error("LAST_ACTIVE_DELIVERY");
    }
  }

  await DeliveryAreaModel.deleteOne({ areaId });

  await appendAuditLog({
    action: "DELIVERY_UPDATED",
    actorEmail,
    target: areaId,
    detail: `Deleted delivery zone "${target.label}"`,
    severity: "warning",
  });

  return true;
}

export async function createOrder(input: {
  customerName: string;
  phone: string;
  normalizedPhone: string;
  clientIpHash: string;
  deviceHash: string;
  clientDeviceTokenHash: string;
  address: string;
  notes?: string;
  productName: string;
  variant: string;
  quantity: number;
  deliveryArea: string;
  deliveryCharge: number;
  subtotal: number;
  total: number;
  skipAuditLog?: boolean;
}): Promise<OrderRecord> {
  await connectMongo();
  const timeSuffix = String(1000 + (Math.floor(Date.now() / 1000) % 9000));
  const orderId = `ORD-${timeSuffix}-${crypto.randomUUID().slice(0, 3).toUpperCase()}`;

  const created = await OrderModel.create({
    orderId,
    customerName: input.customerName,
    phone: input.phone,
    normalizedPhone: input.normalizedPhone,
    clientIpHash: input.clientIpHash,
    deviceHash: input.deviceHash,
    clientDeviceTokenHash: input.clientDeviceTokenHash,
    address: input.address,
    notes: input.notes ?? "",
    productName: input.productName,
    variant: input.variant,
    quantity: input.quantity,
    deliveryArea: input.deliveryArea,
    deliveryCharge: input.deliveryCharge,
    subtotal: input.subtotal,
    total: input.total,
    status: "Pending",
  });

  if (!input.skipAuditLog) {
    await appendAuditLog({
      action: "ORDER_CREATED",
      actorEmail: input.phone,
      target: orderId,
      detail: `New COD order (${input.variant} × ${input.quantity}) • ৳${input.total}`,
      severity: "info",
    });
  }

  return mapOrder(created.toObject());
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actorEmail: string
): Promise<OrderRecord | null> {
  await ensureSeeded();
  const doc = await OrderModel.findOne({ orderId });
  if (!doc) return null;

  const previous = doc.status;
  doc.status = status;
  await doc.save();

  await appendAuditLog({
    action: "ORDER_STATUS_UPDATED",
    actorEmail,
    target: orderId,
    detail: `Changed order status from ${previous} to ${status}`,
    severity: status === "Cancelled" ? "warning" : "info",
  });

  return mapOrder(doc.toObject());
}

export async function deleteOrderById(
  orderId: string,
  actorEmail: string
): Promise<boolean> {
  await ensureSeeded();
  const deleted = await OrderModel.findOneAndDelete({ orderId });
  if (!deleted) return false;

  await appendAuditLog({
    action: "ORDER_DELETED",
    actorEmail,
    target: orderId,
    detail: `Deleted order for ${deleted.customerName} (৳${deleted.total})`,
    severity: "warning",
  });

  return true;
}

export async function updateUserAccess(
  userId: string,
  patch: { role?: UserRole; status?: UserStatus },
  actorEmail: string
): Promise<SafeUser | null> {
  await ensureSeeded();
  const doc = await UserModel.findOne({ userId });
  if (!doc) return null;

  if (patch.role) doc.role = patch.role;
  if (patch.status) doc.status = patch.status;
  await doc.save();

  await appendAuditLog({
    action: "USER_UPDATED",
    actorEmail,
    target: doc.email,
    detail: `Updated access: role=${doc.role}, status=${doc.status}`,
    severity: "warning",
  });

  return toSafeUser(mapUser(doc.toObject()));
}
