
import { Product, Promotion } from '../types';

export interface ParsedItem {
    name: string;
    quantity: number;
    priceCaught: number; // Total price for this line found in text
    unitPriceCaught: number; // Unit price derived from text
    options: string[];
    systemProduct?: Product; // The matching product from system
    systemPrice?: number; // The price according to system
    status: 'ok' | 'mismatch' | 'not_found';
}

export interface ParsedOrder {
    isValid: boolean;
    customerName: string;
    address: string;
    phone: string;
    items: ParsedItem[];
    deliveryCost: number;
    declaredTotal: number; // Total listed in text
    systemTotal: number; // Total calculated using SYSTEM prices
    textMathTotal: number; // Total calculated using TEXT prices (to check if they just did math wrong)
    discrepancy: boolean;
    discrepancyReason: string[];
    paymentMethod: 'cash' | 'transfer' | 'other';
    rawText: string;
    notes: string;
    deliveryMethod: 'delivery' | 'pickup';
}

// Helper to clean strings for comparison
export const normalizeString = (str: string): string => {
    return str
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Remove accents
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "") // Remove special chars
        .trim();
};

export const findBestMatch = (rawName: string, products: Product[]): Product | undefined => {
    const normalizedRaw = normalizeString(rawName);
    if (!normalizedRaw) return undefined;

    const rawTokens = normalizedRaw.split(/\s+/);
    let bestMatch: Product | undefined = undefined;
    let maxScore = 0;

    for (const product of products) {
        const normalizedProduct = normalizeString(product.name);
        
        // 1. Exact match or direct inclusion (Highest Priority)
        if (normalizedProduct === normalizedRaw) return product;
        
        // Calculate score
        let score = 0;
        
        // If one contains the other
        if (normalizedProduct.includes(normalizedRaw) || normalizedRaw.includes(normalizedProduct)) {
            score += 50; 
            // Penalize slightly for length difference to prefer exact matches
            const lengthDiff = Math.abs(normalizedProduct.length - normalizedRaw.length);
            score -= lengthDiff * 0.5;
        }

        // Token overlap scoring
        const productTokens = normalizedProduct.split(/\s+/);
        let matchedTokens = 0;
        for (const t of rawTokens) {
            // Check if token exists in product name
            if (productTokens.some(pt => pt.includes(t) || t.includes(pt))) {
                matchedTokens++;
            }
        }
        
        if (matchedTokens > 0) {
            // Boost score based on percentage of words matched
            score += (matchedTokens / Math.max(rawTokens.length, productTokens.length)) * 40;
        }

        if (score > maxScore && score > 20) { // Threshold
            maxScore = score;
            bestMatch = product;
        }
    }

    return bestMatch;
};

export const parseOrderFromText = (text: string, products: Product[], promotions: Promotion[], businessDeliveryFee: number): ParsedOrder => {
    const result: ParsedOrder = {
        isValid: false,
        customerName: 'Desconocido',
        address: 'Retiro en Local',
        phone: '',
        items: [],
        deliveryCost: 0,
        declaredTotal: 0,
        systemTotal: 0,
        textMathTotal: 0,
        discrepancy: false,
        discrepancyReason: [],
        paymentMethod: 'other',
        rawText: text,
        notes: '',
        deliveryMethod: 'pickup' // Default
    };

    try {
        // --- 1. METADATA EXTRACTION ---
        const nameMatch = text.match(/\*Cliente:\* (.*)/);
        if (nameMatch) result.customerName = nameMatch[1].trim();

        const addressMatch = text.match(/\*Dirección:\* (.*)/);
        if (addressMatch) result.address = addressMatch[1].trim();

        const phoneMatch = text.match(/\*Teléfono:\* (.*)/);
        if (phoneMatch) result.phone = phoneMatch[1].trim();
        
        const paymentMatch = text.match(/\*Pago:\* (.*)/);
        if (paymentMatch) {
            const paymentStr = paymentMatch[1].toLowerCase();
            if (paymentStr.includes('efectivo')) result.paymentMethod = 'cash';
            else if (paymentStr.includes('transferencia')) result.paymentMethod = 'transfer';
        }

        const notesMatch = text.match(/\*Notas del Cliente:\* (.*)/);
        if (notesMatch) result.notes = notesMatch[1].trim();
        
        const deliveryMethodMatch = text.match(/\*Entrega:\* (.*)/);
        if (deliveryMethodMatch) {
            const dmStr = deliveryMethodMatch[1].toLowerCase();
            if (dmStr.includes('domicilio')) result.deliveryMethod = 'delivery';
            else if (dmStr.includes('retiro')) result.deliveryMethod = 'pickup';
        }

        // --- 2. DELIVERY COST ---
        // Flexible detection for delivery cost including "GRATIS" case insensitive
        const deliveryMatch = text.match(/\*Costo de Envío:\* \$([\d.]+)/i);
        const deliveryFreeMatch = text.match(/\*Costo de Envío:\*.*(?:GRATIS|Gratis|gratis)/i);
        
        if (deliveryMatch) {
            result.deliveryCost = parseFloat(deliveryMatch[1]);
        } else if (deliveryFreeMatch) {
            result.deliveryCost = 0;
        }

        // --- 3. TOTAL DECLARED ---
        // Flexible detection for TOTAL line
        const totalMatch = text.match(/TOTAL A PAGAR:? \$?([\d.]+)/i);
        if (totalMatch) {
            result.declaredTotal = parseFloat(totalMatch[1]);
            result.isValid = true;
        }

        // --- 4. ITEMS EXTRACTION & SYSTEM COMPARISON ---
        const lines = text.split('\n');
        let isInsideSummary = false;
        let currentItemIndex = -1;
        let discountsFound = 0;

        for (const line of lines) {
            // Robust section detection
            if (line.includes('Resumen del Pedido')) {
                isInsideSummary = true;
                continue;
            }
            if (line.includes('Subtotal:') || line.includes('-----')) {
                isInsideSummary = false;
            }

            if (isInsideSummary) {
                // Flexible Regex:
                // Captures: Quantity | Name | Price
                // Examples: 
                // - 1x Empanadas ($3.50)
                // - 1x Empanadas $3.50
                // - 1 x Empanadas
                const itemMatch = line.match(/\s*-\s*(\d+)\s*x\s+(.+?)(?:\s+[\(\$]?\$?([\d.]+)[\)]?)?$/);
                
                if (itemMatch) {
                    const qty = parseInt(itemMatch[1], 10);
                    let nameRaw = itemMatch[2].trim();
                    
                    // Cleanup price from name if regex failed to split perfectly
                    // e.g. "Empanadas ($3.50)" -> "Empanadas"
                    if (nameRaw.endsWith(')')) {
                        nameRaw = nameRaw.replace(/\s*\(\$[\d.]+\)$/, '');
                    }

                    let caughtPriceTotal = 0;
                    if (itemMatch[3]) {
                        caughtPriceTotal = parseFloat(itemMatch[3]);
                    }

                    const unitPriceCaught = qty > 0 ? caughtPriceTotal / qty : 0;

                    // Use the new Scoring Matcher
                    const systemProduct = findBestMatch(nameRaw, products);
                    
                    let status: 'ok' | 'mismatch' | 'not_found' = 'not_found';
                    let systemPrice = 0;

                    if (systemProduct) {
                        systemPrice = systemProduct.price;
                        
                        // Price Check
                        // If unitPriceCaught is 0 (maybe not parsed from text), we can't verify price, but we found product.
                        if (unitPriceCaught > 0) {
                            if (Math.abs(systemPrice - unitPriceCaught) < 0.15) {
                                status = 'ok';
                            } else {
                                status = 'mismatch';
                            }
                        } else {
                            // If text didn't have price, we assume OK if we found the product
                            status = 'ok'; 
                            caughtPriceTotal = systemPrice * qty; // Fill in the blank
                        }
                    }

                    result.items.push({
                        name: nameRaw,
                        quantity: qty,
                        priceCaught: caughtPriceTotal,
                        unitPriceCaught: unitPriceCaught > 0 ? unitPriceCaught : systemPrice,
                        options: [],
                        systemProduct: systemProduct,
                        systemPrice: systemPrice,
                        status: status
                    });
                    currentItemIndex++;
                } else if (line.trim().startsWith('•') && currentItemIndex > -1) {
                    const optionText = line.replace('•', '').trim();
                    if (result.items[currentItemIndex]) {
                        result.items[currentItemIndex].options.push(optionText);
                    }
                }
            }
            
            // Check for discounts in text
            const discountMatch = line.match(/\*Descuento .*:\* -\$([\d.]+)/);
            if (discountMatch) discountsFound += parseFloat(discountMatch[1]);
            
            const rewardMatch = line.match(/\*Reto Canjeado:\* -\$([\d.]+)/);
            if (rewardMatch) discountsFound += parseFloat(rewardMatch[1]);
        }

        // --- 5. FINAL CALCULATIONS ---
        
        const sumOfTextItems = result.items.reduce((sum, item) => sum + item.priceCaught, 0);
        result.textMathTotal = sumOfTextItems - discountsFound + result.deliveryCost;

        const sumOfSystemItems = result.items.reduce((sum, item) => {
            if (item.systemProduct) {
                return sum + (item.systemProduct.price * item.quantity);
            } else {
                return sum + item.priceCaught; 
            }
        }, 0);
        
        result.systemTotal = sumOfSystemItems - discountsFound + (result.deliveryMethod === 'delivery' ? businessDeliveryFee : 0);

        // --- 6. DETERMINE DISCREPANCY ---
        
        if (Math.abs(result.textMathTotal - result.declaredTotal) > 0.5) {
            result.discrepancy = true;
            result.discrepancyReason.push("Error Matemático: El total escrito no coincide con la suma.");
        }

        if (result.items.some(i => i.status === 'mismatch')) {
            result.discrepancy = true;
            result.discrepancyReason.push("Precios Diferentes: Hay productos con precios distintos al sistema.");
        }
        
        if (result.items.some(i => i.status === 'not_found')) {
             // We don't flag discrepancy for not_found, just visually warn
        }

        if (result.deliveryMethod === 'delivery') {
            // Optional: Strict delivery check
        }

    } catch (e) {
        console.error("Error parsing order", e);
        result.isValid = false;
    }

    return result;
};
