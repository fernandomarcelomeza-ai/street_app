
import { AppState } from '../types';

export const INITIAL_STATE: AppState = {
  dataVersion: 0, // Inicia en 0 para forzar la primera carga
  business: {
    name: 'Street Monkey',
    logoUrl: 'https://i.ibb.co/3WFMx0M/street-monkey-logo.png', // Placeholder URL
    whatsapp: '5491122539742',
    adminPin: '1234', // CONTRASEÑA POR DEFECTO DEL ADMIN
    dispatchToGroupEnabled: false, 
    deliveryGroupLink: '', 
    hours1: { open: '11:00', close: '15:00', enabled: true },
    hours2: { open: '19:00', close: '23:00', enabled: true },
    manualOverride: 'auto', 
    delayMinutes: 0, // INICIALIZAMOS EN 0
    googleDriveFolderId: '', 
    googleSheetUrl: '', // YA NO SE USA
    firebaseConfig: {
      apiKey: "AIzaSyDoeDNafzX3AGKDV6Ivr16EbaYQ69s6X9s",
      authDomain: "app-menu-e06ad.firebaseapp.com",
      projectId: "app-menu-e06ad",
      storageBucket: "app-menu-e06ad.firebasestorage.app",
      messagingSenderId: "62933692875",
      appId: "1:62933692875:web:ba0e49b9248093531d464e",
      measurementId: "G-SSLP40GEKM"
    },
    promotions: [],
    instagram: 'https://instagram.com/streetmonkey',
    facebook: 'https://facebook.com/streetmonkey',
    loyaltyProgram: {
      isEnabled: true,
      earningRule: { moneySpent: 1, pointsEarned: 10 }, 
      tiers: {
        bronzeThreshold: 7500,
        silverThreshold: 15000,
        goldThreshold: 30000,
        bronzeDiscountPercentage: 2,
        silverDiscountPercentage: 5,
        goldDiscountPercentage: 10,
        silverShippingDiscountPercentage: 40, 
        goldShippingDiscountPercentage: 100, 
      },
      rewards: [
        { id: '1', pointsRequired: 500, type: 'discount', value: 2, description: 'Descuento de $2' },
        { id: '2', pointsRequired: 1000, type: 'free_product', value: '10', description: 'Una Copa de Vino Malbec gratis' },
        { id: '3', pointsRequired: 2500, type: 'discount', value: 5, description: 'Descuento de $5' },
        { id: '4', pointsRequired: 4000, type: 'free_product', value: '7', description: 'Un Flan con Dulce de Leche gratis' },
      ]
    },
    deliveryFee: 5, 
    deliveryEnabled: true, 
    freeShippingThreshold: 50, 
    showDietaryTagsFilter: true, 
    expenseCategories: ['Mercadería', 'Servicios', 'Sueldos', 'Alquiler', 'Marketing', 'Otro'],
    expenseCategoryMetadata: {
        'Mercadería': { type: 'variable' },
        'Servicios': { type: 'fixed' },
        'Sueldos': { type: 'fixed' },
        'Alquiler': { type: 'fixed' },
        'Marketing': { type: 'variable' },
        'Otro': { type: 'fixed' }
    },
    autoAssignEnabled: false,
    theme: 'default', // Default theme
    customThemeColors: { primary: '#EA0029', secondary: '#C40023' }, // Default Custom colors
    customThemeBackground: '#111827', // Default Gray 900
    customThemeFont: 'Inter', // Default Font
    customThemeEmoji: '🎈', // Default emoji for custom theme
    bankAlias: '', 
    bankCbu: '',   
    bankName: '',  
    alertSettings: {
      sound: 'sonar',
      vibration: 'long',
      screenFlash: true,
    },
    financialGoals: { 
      daily: 0,
      monthly: 0,
      yearly: 0,
    },
  },
  categories: ['Entradas', 'Platos Principales', 'Postres', 'Bebidas'],
  products: [
    {
      id: '1',
      name: 'Empanadas',
      description: 'Clásicas empanadas caseras horneadas. ¡Aprovecha el descuento por cantidad llevando 6 o 12 unidades!',
      price: 3.50,
      image: 'https://i.ibb.co/vzD9n8y/empanadas.jpg', // Better placeholder
      category: 'Entradas',
      isAvailable: true,
      stock: 50,
      dietaryTags: [],
      tieredPricing: [
        { quantity: 12, price: 2.75 }, 
        { quantity: 6, price: 3.00 },  
      ],
      vendorId: 'main'
    },
    {
      id: '3',
      name: 'Bife de Chorizo Guerrero',
      description: 'Un corte clásico argentino, tierno y lleno de sabor, directo de la parrilla.',
      price: 18.50,
      image: 'https://i.ibb.co/hWtVqZm/bife.jpg',
      category: 'Platos Principales',
      isAvailable: true,
      crossSellCategoryIds: ['Bebidas'],
      isFeatured: true,
      stock: 15, 
      dietaryTags: ['SIN_GLUTEN'],
      vendorId: 'main'
    },
    {
      id: '4',
      name: 'Milanesa a la Napolitana',
      description: 'Cubierta con salsa de tomate, jamón y queso mozzarella derretido.',
      price: 15.00,
      image: 'https://i.ibb.co/0j6W0qM/milanesa.jpg',
      category: 'Platos Principales',
      isAvailable: true,
      crossSellCategoryIds: ['Bebidas'],
      stock: null, 
      dietaryTags: [],
      vendorId: 'main'
    },
    {
      id: '7',
      name: 'Flan con Dulce de Leche',
      description: 'El postre casero por excelencia, suave, cremoso y bañado en caramelo.',
      price: 6.50,
      image: 'https://i.ibb.co/7XqY9qM/flan.jpg',
      category: 'Postres',
      isAvailable: true,
      isFeatured: true,
      stock: null, 
      dietaryTags: ['VEGETARIANO', 'SIN_GLUTEN'],
      vendorId: 'main'
    },
  ],
  banners: [],
  clientProfiles: [],
  vendors: [
      { id: 'main', name: 'Street Monkey', image: '', isOpen: true, isMain: true, distance: '0m', isActive: true }
  ]
};
