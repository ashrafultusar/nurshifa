export interface ProductVariant {
  id: string;
  label: string;
  weightText: string;
  price: number;
  originalPrice: number;
  inStock: boolean;
}

export interface ProductIngredientRow {
  name: string;
  benefit: string;
}

export interface ProductComparisonRow {
  left: string;
  right: string;
}

export interface ProductRichDescription {
  descriptionImageTitle?: string;
  descriptionImage?: string;
  descriptionImages?: string[];
  useCustomHtml?: boolean;
  customHtml?: string;
  ingredientsTitle?: string;
  ingredients?: ProductIngredientRow[];
  highlightsTitle?: string;
  comparisonTitle?: string;
  comparisonLeftHeader?: string;
  comparisonRightHeader?: string;
  comparisonRows?: ProductComparisonRow[];
  howToUseTitle?: string;
  cautionNote?: string;
  benefitsTitle?: string;
  benefits?: string[];
  trustTitle?: string;
  trustPoints?: string[];
  deliverySupportTitle?: string;
  deliverySupportPoints?: string[];
  sloganTitle?: string;
  slogan?: string;
  shippingTabTitle?: string;
  shippingPaymentOptions?: string[];
  shippingTabNote?: string;
  returnPolicyPoints?: string[];
  returnExcludedPoints?: string[];
  returnSteps?: string[];
}

export interface SingleProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  highlights: string[];
  howToUse: string;
  richDescription?: ProductRichDescription;
  image: string;
  images: string[];
  variants: ProductVariant[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
}

export interface DeliveryArea {
  id: string;
  label: string;
  charge: number;
  estimatedDays?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface TrustSignal {
  id: "natural" | "cod" | "delivery" | "trusted";
  label: string;
  xlOnly?: boolean;
}

export const SINGLE_PRODUCT: SingleProduct = {
  id: "primal-gold-01",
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
  richDescription: {
    descriptionImageTitle: "ল্যাব টেস্ট রিপোর্ট ও সার্টিফিকেট:-",
    descriptionImage: "",
    descriptionImages: [],
    useCustomHtml: false,
    customHtml: "",
    ingredientsTitle: "🌿 মূল উপাদানসমূহ ও তাদের গুণাগুণ:",
    ingredients: [
      {
        name: "খাঁটি প্রাকৃতিক মধু",
        benefit: "তাৎক্ষণিক এনার্জি জোগায় ও রোগ প্রতিরোধ ক্ষমতা বাড়ায়",
      },
      {
        name: "কাঠবাদাম ও কাজুবাদাম",
        benefit: "শারীরিক শক্তি, স্ট্যামিনা ও মস্তিষ্কের কর্মক্ষমতা বৃদ্ধি করে",
      },
      {
        name: "পেস্তা ও আখরোট",
        benefit: "হৃদ্‌স্বাস্থ্য ভালো রাখে ও শরীরের পুষ্টি ঘাটতি পূরণ করে",
      },
      {
        name: "কালোজিরা ও ভেষজ উপাদান",
        benefit: "রোগ প্রতিরোধ ক্ষমতা জোরদার করে ও হজমশক্তি বাড়ায়",
      },
      {
        name: "প্রাকৃতিক সুপারফুড মিক্স",
        benefit: "ক্লান্তি ও দুর্বলতা দূর করে শরীরকে চাঙা রাখে",
      },
    ],
    highlightsTitle: "✅ কেন Primal Gold আলাদা?",
    comparisonTitle: "⚖️ সাধারণ পণ্য বনাম Primal Gold:",
    comparisonLeftHeader: "⚠️ সাধারণ মিক্স",
    comparisonRightHeader: "🌿 Primal Gold",
    comparisonRows: [
      {
        left: "চিনি বা ভেজাল সিরাপ মিশ্রিত থাকে",
        right: "১০০% খাঁটি প্রাকৃতিক মধু ও বাছাইকৃত নাটস",
      },
      {
        left: "কৃত্রিম ফ্লেভার ও প্রিজারভেটিভযুক্ত",
        right: "সম্পূর্ণ কেমিক্যাল ও প্রিজারভেটিভ মুক্ত",
      },
      {
        left: "সাময়িক স্বাদ, দীর্ঘমেয়াদী পুষ্টি কম",
        right: "নিয়মিত সেবনে শক্তি, হজম ও ইমিউনিটি বাড়ায়",
      },
    ],
    howToUseTitle: "🧾 সেবন পদ্ধতি:",
    cautionNote:
      "ডায়াবেটিস বা গুরুতর স্বাস্থ্য সমস্যা থাকলে চিকিৎসকের পরামর্শ অনুযায়ী সেবন করুন। ১ বছরের কম বয়সী শিশুদের জন্য প্রযোজ্য নয়।",
    benefitsTitle: "👩‍⚕️ যেসব ক্ষেত্রে কার্যকর:",
    benefits: [
      "✅ শারীরিক দুর্বলতা ও ক্লান্তি দূর করে",
      "✅ স্বাভাবিক এনার্জি ও স্ট্যামিনা বৃদ্ধি করে",
      "✅ রোগ প্রতিরোধ ক্ষমতা (Immunity) শক্তিশালী করে",
      "✅ হজমশক্তি ও শরীরের পুষ্টি শোষণ উন্নত করে",
      "✅ কর্মব্যস্ত দিনের মানসিক ও শারীরিক সতেজতা ধরে রাখে",
      "✅ কোনো কৃত্রিম চিনি বা কেমিক্যাল ছাড়াই সম্পূর্ণ প্রাকৃতিক",
    ],
    trustTitle: "🤝 বিশ্বাসযোগ্যতা ও গ্রাহক প্রতিক্রিয়া:",
    trustPoints: [
      "🔹 ১০,০০০+ সন্তুষ্ট গ্রাহকের আস্থা",
      "🔹 সারাদেশে নিয়মিত ক্রেতাদের পজিটিভ রিভিউ",
      "🔹 শতভাগ প্রাকৃতিক মান যাচাইকৃত সুপারফুড",
    ],
    deliverySupportTitle: "🚚 Delivery & Support:",
    deliverySupportPoints: [
      "📦 সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা",
      "⏱️ ১–৪ কার্যদিবসের মধ্যে দ্রুত হোম ডেলিভারি",
    ],
    sloganTitle: "🟢 স্লোগান:",
    slogan: "প্রাকৃতিক শক্তির বিশুদ্ধ উৎস – Primal Gold প্রতিদিন!",
    shippingTabTitle: "ডেলিভারি সময়সূচি (বাংলাদেশ)",
    shippingPaymentOptions: [
      "ক্যাশ অন ডেলিভারি (COD) — পণ্য হাতে পেয়ে টাকা পরিশোধ",
    ],
    shippingTabNote:
      "নোট: সরকারি ছুটি বা বিশেষ পরিস্থিতিতে ডেলিভারি সময় কিছুটা বাড়তে পারে।",
    returnPolicyPoints: [
      "ডেলিভারির ৭ দিনের মধ্যে রিটার্ন/এক্সচেঞ্জের আবেদন করতে হবে",
      "পণ্য অবশ্যই আনওপেনড, আনইউজড এবং আসল প্যাকেজিংসহ হতে হবে",
      "ভুল/ড্যামেজ/ডিফেক্টিভ পণ্য পেলে কুরিয়ার রিসিপ্টসহ জানান",
    ],
    returnExcludedPoints: [
      "কনসিউমেবল/ফুড/হার্বাল পণ্য খোলা থাকলে",
      "মেয়াদোত্তীর্ণ পণ্য (ডেলিভারির পরে দীর্ঘদিন রেখে দেওয়া)",
      "ব্যবহৃত বা ক্ষতিগ্রস্ত সিলযুক্ত পণ্য",
    ],
    returnSteps: [
      "হটলাইনে কল করে অর্ডার আইডি দিয়ে জানান",
      "পণ্যটি নিরাপদে প্যাক করে আমাদের নির্দেশিত ঠিকানায় পাঠান",
      "যাচাই সম্পন্ন হলে দ্রুত রিফান্ড বা রিপ্লেসমেন্ট পাঠানো হবে",
    ],
  },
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

export const DELIVERY_AREAS: DeliveryArea[] = [
  {
    id: "inside-dhaka",
    label: "Inside Dhaka",
    charge: 60,
    estimatedDays: "1-2 Days",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "sub-dhaka",
    label: "Sub Dhaka",
    charge: 70,
    estimatedDays: "2-3 Days",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "outside-dhaka",
    label: "Outside Dhaka",
    charge: 100,
    estimatedDays: "2-4 Days",
    sortOrder: 3,
    isActive: true,
  },
];

export const TRUST_SIGNALS: TrustSignal[] = [
  { id: "natural", label: "100% Natural" },
  { id: "cod", label: "Cash on Delivery" },
  { id: "delivery", label: "Fast Delivery" },
  { id: "trusted", label: "Trusted by 10,000+ Customers", xlOnly: true },
];

export const SITE_CONFIG = {
  brandName: "Nurshifa",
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

export interface AdminSampleOrder {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  variant: string;
  quantity: number;
  deliveryArea: string;
  total: number;
  status: "Pending" | "Confirmed" | "Shipped" | "Delivered";
  createdAt: string;
}

export const ADMIN_SAMPLE_ORDERS: AdminSampleOrder[] = [
  {
    id: "ORD-1042",
    customerName: "তানভীর আহমেদ",
    phone: "01712-445566",
    address: "House 14, Road 6, Dhanmondi, Dhaka",
    variant: "900gm",
    quantity: 1,
    deliveryArea: "Inside Dhaka",
    total: 1560,
    status: "Confirmed",
    createdAt: "2026-12-13 10:45 AM",
  },
  {
    id: "ORD-1041",
    customerName: "সাদিয়া ইসলাম",
    phone: "01819-332211",
    address: "Sector 11, Uttara, Dhaka",
    variant: "450gm",
    quantity: 2,
    deliveryArea: "Inside Dhaka",
    total: 1960,
    status: "Pending",
    createdAt: "2026-12-13 09:20 AM",
  },
  {
    id: "ORD-1040",
    customerName: "মাহমুদুল হাসান",
    phone: "01911-778899",
    address: "Savar Bazar, Dhaka",
    variant: "450gm",
    quantity: 1,
    deliveryArea: "Sub Dhaka",
    total: 1020,
    status: "Shipped",
    createdAt: "2026-12-12 06:15 PM",
  },
  {
    id: "ORD-1039",
    customerName: "রাফিউল করিম",
    phone: "01675-990011",
    address: "Agrabad C/A, Chattogram",
    variant: "900gm",
    quantity: 2,
    deliveryArea: "Outside Dhaka",
    total: 3100,
    status: "Delivered",
    createdAt: "2026-12-12 02:10 PM",
  },
];
