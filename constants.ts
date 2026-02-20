
// FIX: Changed import from FoodItem to Product and imported the new Category enum.
import { Product, Category } from './types';

// FIX: Updated the data structure to match the Product interface.
// - Changed type from FoodItem[] to Product[]
// - Converted 'id' from number to string.
// - Added an empty 'description' field.
// FIX: Added the 'isAvailable' property to all products to satisfy the Product interface.
// FIX: Added the 'stock' property to all products to satisfy the Product interface.
export const FOOD_ITEMS: Product[] = [
  {
    id: '1',
    name: 'Empanadas de Carne',
    description: '',
    price: 3.50,
    image: 'https://picsum.photos/id/1/400/300',
    category: Category.ENTRADAS,
    isAvailable: true,
    stock: null,
  },
  {
    id: '2',
    name: 'Provoleta a la Parrilla',
    description: '',
    price: 8.00,
    image: 'https://picsum.photos/id/2/400/300',
    category: Category.ENTRADAS,
    isAvailable: true,
    stock: null,
  },
  {
    id: '3',
    name: 'Bife de Chorizo',
    description: '',
    price: 18.50,
    image: 'https://picsum.photos/id/3/400/300',
    category: Category.PLATOS_PRINCIPALES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '4',
    name: 'Milanesa a la Napolitana',
    description: '',
    price: 15.00,
    image: 'https://picsum.photos/id/4/400/300',
    category: Category.PLATOS_PRINCIPALES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '5',
    name: 'Ravioles de Espinaca y Ricota',
    description: '',
    price: 14.00,
    image: 'https://picsum.photos/id/5/400/300',
    category: Category.PLATOS_PRINCIPALES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '6',
    name: 'Salmón Rosado con Vegetales',
    description: '',
    price: 22.00,
    image: 'https://picsum.photos/id/6/400/300',
    category: Category.PLATOS_PRINCIPALES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '7',
    name: 'Flan con Dulce de Leche',
    description: '',
    price: 6.50,
    image: 'https://picsum.photos/id/7/400/300',
    category: Category.POSTRES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '8',
    name: 'Tiramisú',
    description: '',
    price: 7.00,
    image: 'https://picsum.photos/id/8/400/300',
    category: Category.POSTRES,
    isAvailable: true,
    stock: null,
  },
  {
    id: '9',
    name: 'Agua Mineral',
    description: '',
    price: 2.50,
    image: 'https://picsum.photos/id/9/400/300',
    category: Category.BEBIDAS,
    isAvailable: true,
    stock: null,
  },
  {
    id: '10',
    name: 'Copa de Vino Malbec',
    description: '',
    price: 5.00,
    image: 'https://picsum.photos/id/10/400/300',
    category: Category.BEBIDAS,
    isAvailable: true,
    stock: null,
  },
];
