
import { GoogleGenAI } from "@google/genai";
import { Product } from '../types';

export const generateDescription = async (productName: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    // Array de plantillas de prompts para mayor variedad
    const promptTemplates = [
      `Crea una descripción breve (15-30 palabras) y muy apetitosa para '${productName}'. Enfócate en la textura y el sabor principal. No repitas el nombre del plato.`,
      `Imagina que eres un poeta gastronómico. Describe la experiencia de probar '${productName}' en una frase corta y evocadora (15-25 palabras). Usa adjetivos sensoriales.`,
      `Describe '${productName}' de forma directa y casual, como se lo contarías a un amigo. Menciona el ingrediente estrella. Debe tener entre 10 y 25 palabras.`,
      `Genera una descripción para '${productName}' que termine con una pregunta tentadora para el cliente, como '¿Te animas a probarlo?'. La descripción debe ser corta y sabrosa (15-30 palabras).`,
      `Escribe una descripción para '${productName}' que sugiera una historia o un origen especial (ej: 'Receta de la abuela...', 'Un clásico reinventado...'). Sé breve y atractivo (15-30 palabras).`
    ];

    // Seleccionar un prompt al azar
    const randomIndex = Math.floor(Math.random() * promptTemplates.length);
    const prompt = promptTemplates[randomIndex];
    
    // FIX: Updated model to gemini-3-flash-preview for basic text tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error generating description with Gemini:", error);
    if (String(error).includes('API key not valid')) {
        return "Error: La clave API no está configurada correctamente en el servidor.";
    }
    return `Una deliciosa opción de ${productName} que seguramente te encantará.`;
  }
};

export const generatePromotionCopy = async (
  type: '2x1' | '3x2' | 'combo' | 'category_discount' | 'second_product_discount' | 'none',
  details: { productName?: string; discount?: number; category?: string }
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
    
    let context = "";
    switch (type) {
      case '2x1':
        context = `una oferta irresistible de 2x1 en "${details.productName}"`;
        break;
      case '3x2':
        context = `una oferta increible de 3x2 en "${details.productName}" (Lleva 3, paga 2)`;
        break;
      case 'second_product_discount':
        context = `un descuento potente del ${details.discount}% en la segunda unidad de "${details.productName}"`;
        break;
      case 'category_discount':
        context = `un descuento directo de $${details.discount} en toda la categoría "${details.category}"`;
        break;
      case 'combo':
        context = `un Combo especial explosivo con descuento`;
        break;
      default:
        context = "una oferta especial limitada del restaurante";
    }

    const prompt = `
      ACTÚA COMO: Experto en Marketing Gastronómico y Copywriting para "Street Monkey" (Restaurante Urbano/Street Food).
      
      TAREA: Generar UN SOLO título de venta corto, agresivo y altamente persuasivo para: ${context}.
      
      REGLAS OBLIGATORIAS:
      1. LONGITUD: Máximo 6-7 palabras (sin contar emojis).
      2. ESTILO: Urbano, energético, urgente. Usa mayúsculas para palabras clave.
      3. EMOJIS: Usa 2 o 3 emojis relevantes e impactantes (🔥, 🍔, 🍺, 💣, 🚀, 🤯, 🤤).
      4. FORMATO: Texto plano. Sin comillas. Sin etiquetas markdown.
      5. OBJETIVO: Que el cliente sienta que pierde dinero si no compra YA.
      
      EJEMPLOS DE ESTILO:
      - "¡2x1 EXPLOSIVO! Burgers a mitad de precio 🍔💣"
      - "HOY: Tu segunda Cerveza GRATIS 🍺🔥"
      - "¡Descuento SALVAJE en Postres! 🍰🚀"
      - "¡Combo IMPERDIBLE! Come como rey 👑"
      
      GENERA SOLO EL TEXTO:
    `;

    // FIX: Updated model to gemini-3-flash-preview for basic text tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text.trim().replace(/^["']|["']$/g, ''); 
  } catch (error) {
    console.error("Error generating promotion copy:", error);
    return "¡Oferta Especial por Tiempo Limitado! 🔥";
  }
};

export const getMenuSuggestions = async (query: string, products: Product[]): Promise<string[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    const simplifiedProducts = products
      .filter(p => p.isAvailable && (p.stock === null || p.stock > 0))
      .map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        dietaryTags: p.dietaryTags || []
      }));

    if (simplifiedProducts.length === 0) return [];

    const prompt = `
      Eres un asistente experto de menús para un restaurante. Tu objetivo es ayudar a los clientes a encontrar el plato perfecto basado en sus preferencias.
      Analiza la petición del cliente: "${query}".
      Ahora, revisa este menú disponible: ${JSON.stringify(simplifiedProducts)}.
      Devuelve un array JSON con los 'id' de los productos que mejor coincidan con la petición. Si ningún producto coincide de forma clara, devuelve un array vacío [].
    `;

    // FIX: Updated model to gemini-3-flash-preview for text analysis tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const resultText = response.text.trim();
    if (resultText.startsWith('[') && resultText.endsWith(']')) {
      const productIds = JSON.parse(resultText);
      if (Array.isArray(productIds) && productIds.every(id => typeof id === 'string')) {
        return productIds;
      }
    }
    console.warn("Gemini response was not a valid JSON array of strings:", resultText);
    return [];
  } catch (error) {
    console.error("Error getting menu suggestions from Gemini:", error);
    return [];
  }
};
