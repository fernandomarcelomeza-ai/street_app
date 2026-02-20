
import { CartItem, Product, Promotion } from '../types';

/**
 * Adjusts cart item prices based on:
 * 1. Tiered Pricing (Mayorista)
 * 2. Promotions (Combos, 2x1, 3x2, Second Unit Discount)
 */
export const getAdjustedCartItems = (
    cartItems: CartItem[], 
    products: Product[], 
    promotions: Promotion[] = [] // Default to empty if not passed
): CartItem[] => {
    
    // --- 1. PREPARACIÓN: Copia profunda para no mutar estado original ---
    let processedItems = cartItems.map(item => ({...item}));

    // --- 2. PRECIOS MAYORISTAS (Tiered Pricing) ---
    // Agrupamos por ID base para contar totales
    const itemsByProduct: { [productId: string]: CartItem[] } = {};
    processedItems.forEach(item => {
        if (!itemsByProduct[item.id]) itemsByProduct[item.id] = [];
        itemsByProduct[item.id].push(item);
    });

    Object.values(itemsByProduct).forEach(groupItems => {
        if (groupItems.length === 0) return;
        const product = products.find(p => p.id === groupItems[0].id);
        
        if (product && product.tieredPricing && product.tieredPricing.length > 0) {
            const totalQuantity = groupItems.reduce((sum, item) => sum + item.quantity, 0);
            
            // Buscar el mejor precio por escala
            const sortedTiers = [...product.tieredPricing].sort((a, b) => b.quantity - a.quantity);
            let perUnitPrice = product.price;
            
            for (const tier of sortedTiers) {
                if (totalQuantity >= tier.quantity) {
                    perUnitPrice = tier.price;
                    break;
                }
            }

            // Aplicar precio mayorista
            if (perUnitPrice < product.price) {
                const discountPerUnit = product.price - perUnitPrice;
                groupItems.forEach(item => {
                    item.finalPrice = Math.max(0, item.finalPrice - discountPerUnit);
                });
            }
        }
    });

    // Aplanamos de nuevo para seguir procesando promociones
    // (Ya tienen el precio mayorista aplicado si correspondía)
    
    // --- 3. PROMOCIONES (Combos y 2x1) ---
    if (!promotions || promotions.length === 0) return processedItems;

    // ESTRATEGIA:
    // 1. Promos Simples (2x1, 2da unidad)
    // 2. Promos Complejas (3x2 Mix y Combos) -> requieren analizar grupos de items
    
    const productPromos = promotions.filter(p => p.isEnabled && (p.type === '2x1' || p.type === 'second_product_discount'));
    const complexPromos = promotions.filter(p => p.isEnabled && (p.type === '3x2' || p.type === 'combo'));
    
    // 1. PROMOS SIMPLES (Single Product ID)
    productPromos.forEach(promo => {
        if (!promo.productId) return;
        
        // Buscar items que coincidan con el producto de la promo
        const targetItems = processedItems.filter(item => item.id === promo.productId);
        const totalQty = targetItems.reduce((sum, i) => sum + i.quantity, 0);
        
        if (promo.type === '2x1') {
            if (totalQty < 2) return;
            const pairs = Math.floor(totalQty / 2);
            
            const product = products.find(p => p.id === promo.productId);
            if (product) {
                const totalDiscountAmount = pairs * product.price;
                const discountPerUnit = totalDiscountAmount / totalQty;
                
                targetItems.forEach(item => {
                    item.finalPrice = Math.max(0, item.finalPrice - discountPerUnit);
                });
            }
        } 
        else if (promo.type === 'second_product_discount' && promo.secondProductDiscountPercentage) {
            if (totalQty < 2) return;
            const pairs = Math.floor(totalQty / 2);
            const product = products.find(p => p.id === promo.productId);
            if (product) {
                const discountAmount = (product.price * (promo.secondProductDiscountPercentage / 100));
                const totalDiscountAmount = pairs * discountAmount; // Aplica a 1 de cada 2
                const discountPerUnit = totalDiscountAmount / totalQty;

                targetItems.forEach(item => {
                    item.finalPrice = Math.max(0, item.finalPrice - discountPerUnit);
                });
            }
        }
    });

    // 2. PROMOS COMPLEJAS (Mix & Match 3x2 y Combos)
    // Necesitamos un mapa de "cantidad disponible" para no usar el mismo item en dos combos
    const availableQtyMap = new Map<string, number>();
    processedItems.forEach(item => {
        const current = availableQtyMap.get(item.id) || 0;
        availableQtyMap.set(item.id, current + item.quantity);
    });

    complexPromos.forEach(promo => {
        // Validar configuración
        const requiredIds = promo.comboProductIds.filter(id => id) as string[];
        // Para 3x2, requerimos 3 productos (o 1 repetido 3 veces, pero la array debe tener longitud 3 si es mix)
        // Para Combo, mínimo 2
        const minItems = promo.type === '3x2' ? 3 : 2;
        if (requiredIds.length < minItems) {
            // FALLBACK LEGACY PARA 3x2 SIMPLE (mismo producto)
            if (promo.type === '3x2' && promo.productId) {
                 const targetItems = processedItems.filter(item => item.id === promo.productId);
                 const totalQty = targetItems.reduce((sum, i) => sum + i.quantity, 0);
                 if (totalQty >= 3) {
                    const triplets = Math.floor(totalQty / 3);
                    const product = products.find(p => p.id === promo.productId);
                    if (product) {
                        const totalDiscountAmount = triplets * product.price;
                        const discountPerUnit = totalDiscountAmount / totalQty;
                        targetItems.forEach(item => {
                            item.finalPrice = Math.max(0, item.finalPrice - discountPerUnit);
                        });
                    }
                 }
            }
            return; 
        }

        // --- LÓGICA DE DETECCIÓN DE SETS ---
        let possibleSets = Infinity;
        
        // Contar requerimientos por ID (ej: A:2, B:1)
        const requirements: {[id: string]: number} = {};
        requiredIds.forEach(id => requirements[id] = (requirements[id] || 0) + 1);

        // Verificar cuántos sets completos podemos formar con el stock disponible
        Object.entries(requirements).forEach(([id, reqQty]) => {
            const available = availableQtyMap.get(id) || 0;
            const setsWithThisItem = Math.floor(available / reqQty);
            if (setsWithThisItem < possibleSets) possibleSets = setsWithThisItem;
        });

        if (possibleSets > 0 && possibleSets !== Infinity) {
            // CALCULAR DESCUENTO
            let totalDiscount = 0;

            if (promo.type === '3x2') {
                // En 3x2, el descuento es el precio del 3er producto (índice 2)
                // Ojo: Si el array tiene [A, B, C], C es el gratis.
                const freeItemId = promo.comboProductIds[2];
                if (freeItemId) {
                    const freeProduct = products.find(p => p.id === freeItemId);
                    if (freeProduct) {
                        totalDiscount = possibleSets * freeProduct.price;
                    }
                }
            } else {
                // En Combo, el descuento es fijo
                totalDiscount = possibleSets * promo.comboDiscount;
            }
            
            // Distribuir descuento entre los items participantes
            const totalItemsInvolved = possibleSets * requiredIds.length;
            const discountPerItem = totalDiscount / totalItemsInvolved;

            // Aplicar y reducir disponibilidad
            Object.entries(requirements).forEach(([id, reqQty]) => {
                // Reducir stock virtual para que otras promos no usen estos items
                const usedQty = possibleSets * reqQty;
                const current = availableQtyMap.get(id) || 0;
                availableQtyMap.set(id, current - usedQty);

                // Aplicar precio en el carrito
                let qtyToDiscount = usedQty;
                processedItems.forEach(item => {
                    if (item.id === id && qtyToDiscount > 0) {
                        const amountFromThisItem = Math.min(item.quantity, qtyToDiscount);
                        
                        // Calculamos cuánto descontar a esta línea
                        const discountForLine = amountFromThisItem * discountPerItem;
                        
                        // Nuevo precio = (PrecioTotalLinea - DescuentoLinea) / Cantidad
                        const currentLineTotal = item.finalPrice * item.quantity;
                        const newLineTotal = currentLineTotal - discountForLine;
                        item.finalPrice = Math.max(0, newLineTotal / item.quantity);
                        
                        qtyToDiscount -= amountFromThisItem;
                    }
                });
            });
        }
    });

    return processedItems;
};
