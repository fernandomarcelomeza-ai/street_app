
export enum Category {
  ENTRADAS = 'Entradas',
  PLATOS_PRINCIPALES = 'Platos Principales',
  POSTRES = 'Postres',
  BEBIDAS = 'Bebidas',
}

export const DIETARY_TAGS: { [key: string]: { icon: string; label: string; color: string; } } = {
  VEGETARIANO: { icon: '🌱', label: 'Vegetariano', color: 'bg-green-600' },
  VEGANO: { icon: '🌿', label: 'Vegano', color: 'bg-emerald-600' },
  SIN_GLUTEN: { icon: '🚫', label: 'Sin Gluten', color: 'bg-sky-600' },
  PICANTE: { icon: '🌶️', label: 'Picante', color: 'bg-red-600' },
};

export interface ProductOptionChoice {
  id: string;
  name: string;
  priceModifier: number;
  isDefault?: boolean;
}

export interface ProductOption {
  id:string;
  name: string;
  choices: ProductOptionChoice[];
}

export interface TieredPrice {
  quantity: number;
  price: number;
}

export interface Driver {
  id: string;
  name: string;
  plate: string;
  phone: string;
  pin?: string;
  status: 'pending' | 'approved' | 'rejected';
  isOnline?: boolean;
  feeType?: 'fixed' | 'percent';
  feeValue?: number;
}

export interface Vendor {
  id: string;
  name: string;
  image: string;
  isActive: boolean;
  isOpen: boolean;
  isMain: boolean;
  address?: string;
  description?: string;
  distance?: string;
}

export interface DeliveryTask {
  id: string;
  timestamp: string;
  customerName: string;
  address: string;
  phone: string;
  total: number;
  paymentMethod: string;
  items: string;
  status: 'pending' | 'kitchen' | 'ready' | 'assigned' | 'picked_up' | 'delivered' | 'offered';
  driverId: string;
  assignedAt: number;
  pickedUpAt?: number;
  deliveredAt?: number;
  deliveryCode?: string;
  vendorStops: { vendorName: string, items: string[], completed: boolean }[];
  distance?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  cost?: number; // NUEVO: Costo del producto para cálculo de rentabilidad
  image: string;
  category: string;
  isAvailable: boolean;
  stock: number | null;
  crossSellCategoryIds?: string[];
  isFeatured?: boolean;
  dietaryTags?: string[];
  options?: ProductOption[];
  tieredPricing?: TieredPrice[];
  vendorId?: string;
  imageBorder?: boolean; 
}

export interface CartItem extends Omit<Product, 'options'> {
  cartItemId: string;
  quantity: number;
  options?: { [key: string]: string };
  finalPrice: number;
  vendorId?: string;
}

export interface BusinessHours {
    open: string;
    close: string;
    enabled: boolean;
}

export interface Promotion {
  id: string;
  name: string;
  isEnabled: boolean;
  type: '2x1' | '3x2' | 'combo' | 'category_discount' | 'second_product_discount' | 'none';
  productId: string | null;
  comboProductIds: [string | null, string | null, string | null];
  comboDiscount: number;
  categoryId: string | null;
  categoryDiscount: number;
  displayText: string;
  secondProductDiscountPercentage?: number;
}

export interface LoyaltyReward {
  id: string;
  pointsRequired: number;
  type: 'discount' | 'free_product';
  value: number | string;
  description: string;
}

export interface LoyaltyTierConfig {
  bronzeThreshold: number;
  silverThreshold: number;
  goldThreshold: number;
  bronzeDiscountPercentage: number;
  silverDiscountPercentage: number;
  goldDiscountPercentage: number;
  silverShippingDiscountPercentage: number;
  goldShippingDiscountPercentage: number;
}

export interface LoyaltyProgram {
  isEnabled: boolean;
  earningRule: {
    moneySpent: number;
    pointsEarned: number;
  };
  rewards: LoyaltyReward[];
  tiers?: LoyaltyTierConfig;
}

export interface AlertSettings {
  sound: 'sonar' | 'siren' | 'beep' | 'bell' | 'whistle' | 'ding' | 'retro';
  vibration: 'long' | 'double' | 'short' | 'triple';
  screenFlash: boolean;
}

export type ExpenseType = 'fixed' | 'variable';

export interface ExpenseCategoryMetadata {
    type: ExpenseType;
    monthlyAmount?: number;
}

export interface BusinessInfo {
  name: string;
  logoUrl: string;
  whatsapp: string;
  adminPin?: string;
  hours1: BusinessHours;
  hours2: BusinessHours;
  manualOverride: 'open' | 'closed' | 'auto';
  delayMinutes?: number; // NUEVO: Tiempo de demora global
  googleDriveFolderId?: string;
  googleSheetUrl?: string; 
  firebaseConfig?: any; 
  promotions: Promotion[];
  instagram?: string;
  facebook?: string;
  loyaltyProgram: LoyaltyProgram;
  deliveryFee: number;
  deliveryEnabled?: boolean;
  freeShippingThreshold: number;
  showDietaryTagsFilter: boolean;
  theme?: string;
  customThemeColors?: { primary: string; secondary: string; };
  customThemeBackground?: string; 
  customThemeFont?: string; 
  customThemeEmoji?: string;
  customThemeText?: string;
  bankAlias?: string;
  bankCbu?: string;
  bankName?: string;
  alertSettings?: AlertSettings;
  financialGoals?: {
    daily: number;
    monthly: number;
    yearly: number;
  };
  expenseCategories?: string[];
  expenseCategoryMetadata?: Record<string, ExpenseCategoryMetadata>;
  autoAssignEnabled?: boolean;
  dispatchToGroupEnabled?: boolean;
  deliveryGroupLink?: string;
}

export interface Banner {
  id: string;
  imageUrl: string;
  linkUrl?: string;
  promotionId?: string;
  isActive: boolean;
  activeDays?: number[]; 
  title?: string;
  subtitle?: string;
  textColor?: 'text-white' | 'text-brand-dark' | 'text-brand-primary';
}

export interface ClientProfile {
  id: string;
  name:string;
  address: string;
  phone: string;
  notes: string;
  birthdate?: string;
  points: number;
  lifetimePoints: number;
  alias?: string;
  pin?: string;
  avatar?: string;
  wins?: number;
  losses?: number;
  locality?: string;
  lastVisit?: string;
  gloryPoints?: number;
  email?: string;
}

export interface RankingEntry {
  alias: string;
  points: number;
  tier: 'Oro' | 'Plata' | 'Bronce';
  rank: number;
}

export interface SheetOrder {
  id: string;
  timestamp: string;
  date: string;
  customerName: string;
  address: string;
  phone: string;
  orderDetails: string;
  total: number;
  paymentMethod: string;
  notes: string;
  deliveryMethod: string;
  assignedDriverId?: string;
  status?: 'pending' | 'kitchen' | 'ready' | 'assigned' | 'picked_up' | 'delivered' | 'offered' | 'archived';
  profileId?: string | null;
  pointsEarned?: number;
  pointsSpent?: number;
}

export interface SheetTableOrder {
  id: string;
  tableNumber: string;
  customerName: string;
  items: string;
  total: number;
  lastUpdate: string;
}

export type RpsMove = 'rock' | 'paper' | 'scissors';

export interface Duel {
  id: string;
  challengerId: string;
  challengerAlias: string;
  challengerMoves: [RpsMove, RpsMove, RpsMove];
  opponentId?: string;
  opponentAlias?: string;
  opponentMoves?: [RpsMove, RpsMove, RpsMove];
  points: number;
  status: 'waiting_for_opponent' | 'resolved' | 'cancelled' | 'error';
  winnerId?: string;
  roundResults?: ('challenger' | 'opponent' | 'tie')[];
  createdAt: number;
}

export interface RPGStats {
    level: number;
    maxHp: number;
    energy: number;
    attackDice: 'D20';
    attackBonus: number;
    defenseBonus: number;
    defenseBase: number;
    activeBuff: {
        name: string;
        effect: string;
        icon: string;
        description: string;
    } | null;
}

export interface DriverLocation {
  driverId: string;
  driverName: string;
  lat: number;
  lng: number;
  timestamp: number;
}

export interface AppState {
  business: BusinessInfo;
  categories: string[];
  products: Product[];
  banners: Banner[];
  clientProfiles: ClientProfile[];
  vendors: Vendor[];
  dataVersion?: number; 
}

export interface TableOrder {
  id: string;
  tableNumber: string;
  customerName: string;
  items: CartItem[];
  createdAt: number;
}

export interface SaleRecord {
    id: string;
    customerName: string;
    total: number;
    cost?: number; // NUEVO: Costo total de mercadería vendida en esta orden
    categoryBreakdown?: Record<string, number>; // NUEVO: Desglose de venta por categoría de producto
    paymentMethod: string;
    itemsSummary: string;
    date: string;
    timestamp: number;
}

export const EXPENSE_CATEGORIES = [
    'Mercadería',
    'Gastos Fijos',
    'Alquiler',
    'Sueldos',
    'Servicios',
    'Mantenimiento',
    'Marketing',
    'Impuestos',
    'Varios'
];

export interface ExpenseRecord {
    id: string;
    description: string;
    amount: number;
    category: string;
    date: string;
    timestamp: number;
}
