import mongoose, { Model, Schema } from "mongoose";

import type { ProductRichDescription } from "@/data/product";

export interface IUserDoc {
  userId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "admin" | "user";
  status: "active" | "suspended";
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProductVariantDoc {
  id: string;
  label: string;
  weightText: string;
  price: number;
  originalPrice: number;
  inStock: boolean;
}

export interface IProductDoc {
  productId: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  highlights: string[];
  howToUse: string;
  richDescription?: ProductRichDescription | null;
  image: string;
  images: string[];
  variants: IProductVariantDoc[];
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  updatedAt: Date;
}

export interface IDeliveryAreaDoc {
  areaId: string;
  label: string;
  charge: number;
  estimatedDays: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderDoc {
  orderId: string;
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
  status: "Pending" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";
  createdAt: Date;
  updatedAt: Date;
}

export interface IBlockedOrderAttemptDoc {
  attemptId: string;
  phone: string;
  customerName: string;
  address: string;
  reason: string;
  detail: string;
  ipHash: string;
  createdAt: Date;
}

export interface ISiteSettingsDoc {
  settingsId: string;
  // Tracking: Pixel & GTM
  metaPixelId: string;
  metaPixelEnabled: boolean;
  metaCapiToken: string;
  metaTestEventCode: string;
  gtmId: string;
  gtmEnabled: boolean;
  ga4MeasurementId: string;
  ga4Enabled: boolean;
  tiktokPixelId: string;
  tiktokPixelEnabled: boolean;
  // Auto Fake Order Guard
  fakeOrderGuardEnabled: boolean;
  oneOrderPerDevice24h: boolean;
  cooldownMinutes: number;
  maxOrdersPer24h: number;
  blockRepeatedDigits: boolean;
  blockedPhones: string[];
  blockedIpHashes: string[];
  // Site & Brand Profile (Dynamic from MongoDB)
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
  trustSignals: Array<{
    id: "natural" | "cod" | "delivery" | "trusted";
    label: string;
    xlOnly?: boolean;
  }>;
  quickLinks: Array<{ label: string; href: string }>;
  supportLinks: Array<{ label: string; href: string }>;
  socials: Array<{ name: string; href: string }>;
  updatedAt: Date;
}

export interface IAuditLogDoc {
  logId: string;
  action:
    | "LOGIN_SUCCESS"
    | "LOGIN_FAILED"
    | "LOGIN_LOCKED"
    | "REGISTER"
    | "ORDER_CREATED"
    | "ORDER_STATUS_UPDATED"
    | "ORDER_DELETED"
    | "ORDER_BLOCKED_FAKE"
    | "PRODUCT_UPDATED"
    | "DELIVERY_UPDATED"
    | "TRACKING_UPDATED"
    | "FAKE_GUARD_UPDATED"
    | "SITE_PROFILE_UPDATED"
    | "USER_UPDATED";
  actorEmail: string;
  target: string;
  detail: string;
  severity: "info" | "warning" | "critical";
  createdAt: Date;
}

const UserSchema = new Schema<IUserDoc>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const ProductVariantSchema = new Schema<IProductVariantDoc>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    weightText: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    originalPrice: { type: Number, required: true, min: 1 },
    inStock: { type: Boolean, default: true },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProductDoc>(
  {
    productId: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    subtitle: { type: String, required: true },
    description: { type: String, required: true },
    highlights: { type: [String], default: [] },
    howToUse: { type: String, default: "" },
    richDescription: { type: Schema.Types.Mixed, default: null },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    variants: { type: [ProductVariantSchema], required: true },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    seoKeywords: { type: [String], default: [] },
  },
  { timestamps: true }
);

const DeliveryAreaSchema = new Schema<IDeliveryAreaDoc>(
  {
    areaId: { type: String, required: true, unique: true, index: true },
    label: { type: String, required: true, trim: true },
    charge: { type: Number, required: true, min: 0 },
    estimatedDays: { type: String, default: "1-3 Days" },
    sortOrder: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const OrderSchema = new Schema<IOrderDoc>(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, default: "", index: true },
    clientIpHash: { type: String, default: "", index: true },
    deviceHash: { type: String, default: "", index: true },
    clientDeviceTokenHash: { type: String, default: "", index: true },
    address: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    productName: { type: String, required: true },
    variant: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    deliveryArea: { type: String, required: true },
    deliveryCharge: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
      default: "Pending",
      index: true,
    },
  },
  { timestamps: true }
);

OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ normalizedPhone: 1, createdAt: -1 });
OrderSchema.index({ deviceHash: 1, createdAt: -1 });
OrderSchema.index({ clientDeviceTokenHash: 1, createdAt: -1 });
OrderSchema.index({ clientIpHash: 1, createdAt: -1 });

const BlockedOrderAttemptSchema = new Schema<IBlockedOrderAttemptDoc>(
  {
    attemptId: { type: String, required: true, unique: true },
    phone: { type: String, default: "" },
    customerName: { type: String, default: "" },
    address: { type: String, default: "" },
    reason: { type: String, required: true },
    detail: { type: String, required: true },
    ipHash: { type: String, default: "" },
  },
  { timestamps: true }
);

const SiteSettingsSchema = new Schema<ISiteSettingsDoc>(
  {
    settingsId: { type: String, required: true, unique: true, index: true },
    metaPixelId: { type: String, default: "" },
    metaPixelEnabled: { type: Boolean, default: false },
    metaCapiToken: { type: String, default: "" },
    metaTestEventCode: { type: String, default: "" },
    gtmId: { type: String, default: "" },
    gtmEnabled: { type: Boolean, default: false },
    ga4MeasurementId: { type: String, default: "" },
    ga4Enabled: { type: Boolean, default: false },
    tiktokPixelId: { type: String, default: "" },
    tiktokPixelEnabled: { type: Boolean, default: false },
    fakeOrderGuardEnabled: { type: Boolean, default: true },
    oneOrderPerDevice24h: { type: Boolean, default: true },
    cooldownMinutes: { type: Number, default: 15, min: 1, max: 1440 },
    maxOrdersPer24h: { type: Number, default: 1, min: 1, max: 50 },
    blockRepeatedDigits: { type: Boolean, default: true },
    blockedPhones: { type: [String], default: [] },
    blockedIpHashes: { type: [String], default: [] },
    brandName: { type: String, default: "Nurshifa" },
    logoUrl: { type: String, default: "" },
    tagline: { type: String, default: "" },
    hotlineDisplay: { type: String, default: "09613-821489" },
    hotlineHref: { type: String, default: "tel:09613821489" },
    callNowNumber: { type: String, default: "" },
    whatsappNumber: { type: String, default: "" },
    whatsappMessage: { type: String, default: "" },
    floatingSupportMode: { type: String, default: "whatsapp" },
    headerOrderLabel: { type: String, default: "Order Now" },
    checkoutButtonLabel: { type: String, default: "অর্ডার কনফার্ম করুন" },
    callButtonLabel: { type: String, default: "Call Now" },
    whatsappButtonLabel: { type: String, default: "WhatsApp" },
    contactPromptText: {
      type: String,
      default: "সরাসরি কথা বলে অর্ডার করতে যোগাযোগ করুন",
    },
    privacyNoticeText: {
      type: String,
      default:
        "Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy.",
    },
    orderSuccessTitle: {
      type: String,
      default: "ধন্যবাদ! আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে",
    },
    orderSuccessSubtitle: {
      type: String,
      default: "আমাদের প্রতিনিধি শীঘ্রই কল করে আপনার অর্ডারটি কনফার্ম করবেন।",
    },
    telesalesNumbers: { type: Schema.Types.Mixed, default: [] },
    email: { type: String, default: "corporate@nurshifa.com" },
    address: { type: String, default: "" },
    addressHref: { type: String, default: "" },
    copyright: { type: String, default: "" },
    trustSignals: { type: Schema.Types.Mixed, default: [] },
    quickLinks: { type: Schema.Types.Mixed, default: [] },
    supportLinks: { type: Schema.Types.Mixed, default: [] },
    socials: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true }
);

const AuditLogSchema = new Schema<IAuditLogDoc>(
  {
    logId: { type: String, required: true, unique: true },
    action: { type: String, required: true },
    actorEmail: { type: String, required: true },
    target: { type: String, required: true },
    detail: { type: String, required: true },
    severity: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "info",
    },
  },
  { timestamps: true }
);

export const UserModel: Model<IUserDoc> =
  mongoose.models.User ?? mongoose.model<IUserDoc>("User", UserSchema);

export const ProductModel: Model<IProductDoc> =
  mongoose.models.Product ??
  mongoose.model<IProductDoc>("Product", ProductSchema);

export const DeliveryAreaModel: Model<IDeliveryAreaDoc> =
  mongoose.models.DeliveryArea ??
  mongoose.model<IDeliveryAreaDoc>("DeliveryArea", DeliveryAreaSchema);

export const OrderModel: Model<IOrderDoc> =
  mongoose.models.Order ?? mongoose.model<IOrderDoc>("Order", OrderSchema);

export const BlockedOrderAttemptModel: Model<IBlockedOrderAttemptDoc> =
  mongoose.models.BlockedOrderAttempt ??
  mongoose.model<IBlockedOrderAttemptDoc>(
    "BlockedOrderAttempt",
    BlockedOrderAttemptSchema
  );

export const SiteSettingsModel: Model<ISiteSettingsDoc> =
  mongoose.models.SiteSettings ??
  mongoose.model<ISiteSettingsDoc>("SiteSettings", SiteSettingsSchema);

export const AuditLogModel: Model<IAuditLogDoc> =
  mongoose.models.AuditLog ??
  mongoose.model<IAuditLogDoc>("AuditLog", AuditLogSchema);
