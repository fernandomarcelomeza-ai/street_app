import { AppState, Product } from '../types';

export const validateAppState = (data: any): { isValid: boolean; error?: string } => {
  if (typeof data !== 'object' || data === null) {
    return { isValid: false, error: 'El archivo no contiene un objeto JSON válido.' };
  }

  // Check for main keys
  if (!('business' in data) || !('categories' in data) || !('products' in data)) {
    return { isValid: false, error: 'El JSON no tiene la estructura requerida (faltan business, categories o products).' };
  }

  // Validate business
  if (typeof data.business !== 'object' || data.business === null) {
    return { isValid: false, error: 'La sección "business" no es un objeto válido.' };
  }

  // Validate categories
  if (!Array.isArray(data.categories) || !data.categories.every((c: any) => typeof c === 'string')) {
    return { isValid: false, error: 'La sección "categories" no es un array de strings válido.' };
  }

  // Validate products
  if (!Array.isArray(data.products)) {
    return { isValid: false, error: 'La sección "products" no es un array válido.' };
  }

  for (let i = 0; i < data.products.length; i++) {
    const product = data.products[i];
    if (typeof product !== 'object' || product === null) {
      return { isValid: false, error: `El producto en la posición ${i} no es un objeto válido.` };
    }
    const requiredKeys: (keyof Product)[] = ['id', 'name', 'price', 'category', 'isAvailable'];
    for (const key of requiredKeys) {
      if (!(key in product)) {
        return { isValid: false, error: `Al producto "${product.name || `en posición ${i}`}" le falta la propiedad requerida: "${key}".` };
      }
    }
    if (typeof product.id !== 'string') return { isValid: false, error: `El producto "${product.name}" tiene un 'id' que no es texto.` };
    if (typeof product.name !== 'string') return { isValid: false, error: `Un producto tiene un 'name' que no es texto.` };
    if (typeof product.price !== 'number') return { isValid: false, error: `El producto "${product.name}" tiene un 'price' que no es un número.` };
    if (typeof product.category !== 'string') return { isValid: false, error: `El producto "${product.name}" tiene una 'category' que no es texto.` };
  }

  return { isValid: true };
};
