
import React, { useState } from 'react';
import { Promotion, Product } from '../../types';
import { generatePromotionCopy } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';

interface PromotionManagerProps {
  promotions: Promotion[];
  products: Product[];
  categories: string[];
  onAddPromotion: (promo: Promotion) => void;
  onTogglePromotion: (id: string) => void;
  onDeletePromotion: (id: string) => void;
}

const PromotionManager: React.FC<PromotionManagerProps> = ({ promotions, products, categories, onAddPromotion, onTogglePromotion, onDeletePromotion }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // NEW
  const [newPromo, setNewPromo] = useState<Partial<Promotion>>({
    type: '2x1',
    isEnabled: true,
    name: '',
    displayText: '',
    comboProductIds: [null, null, null],
    comboDiscount: 0,
    categoryDiscount: 0,
    secondProductDiscountPercentage: 50
  });

  const handleSave = async () => {
    if (!newPromo.name || !newPromo.type) return alert("Completa los datos básicos");
    
    setIsSaving(true);
    
    // Simulating async if parent is sync, but useful for UX if parent becomes async
    await new Promise(resolve => setTimeout(resolve, 300)); 

    const promo: Promotion = {
        id: Date.now().toString(),
        name: newPromo.name,
        isEnabled: true,
        type: newPromo.type as any,
        displayText: newPromo.displayText || newPromo.name,
        productId: newPromo.productId || null,
        comboProductIds: newPromo.comboProductIds as [string|null, string|null, string|null],
        comboDiscount: newPromo.comboDiscount || 0,
        categoryId: newPromo.categoryId || null,
        categoryDiscount: newPromo.categoryDiscount || 0,
        secondProductDiscountPercentage: newPromo.secondProductDiscountPercentage
    };
    onAddPromotion(promo);
    setIsAdding(false);
    setIsSaving(false);
    setNewPromo({ type: '2x1', isEnabled: true, name: '', displayText: '', comboProductIds: [null, null, null], comboDiscount: 0, categoryDiscount: 0, secondProductDiscountPercentage: 50 });
  };

  const handleGenerateAICopy = async () => {
      // Validation to ensure we have enough info for the AI
      if ((newPromo.type === '2x1' || newPromo.type === 'second_product_discount') && !newPromo.productId) return alert("Selecciona un producto primero.");
      if ((newPromo.type === '3x2' || newPromo.type === 'combo') && (!newPromo.comboProductIds || !newPromo.comboProductIds[0])) return alert("Selecciona los productos primero.");
      if (newPromo.type === 'category_discount' && !newPromo.categoryId) return alert("Selecciona una categoría primero.");

      setIsGeneratingAI(true);

      let productName = '';
      if (newPromo.productId) {
          const p = products.find(prod => prod.id === newPromo.productId);
          if (p) productName = p.name;
      } else if (newPromo.comboProductIds && newPromo.comboProductIds[0]) {
           const p = products.find(prod => prod.id === newPromo.comboProductIds![0]);
           if (p) productName = p.name + " y amigos";
      }

      try {
          const generatedText = await generatePromotionCopy(newPromo.type as any, {
              productName,
              discount: newPromo.type === 'category_discount' ? newPromo.categoryDiscount : newPromo.secondProductDiscountPercentage,
              category: newPromo.categoryId || ''
          });
          
          if (generatedText) {
              setNewPromo(prev => ({ ...prev, displayText: generatedText }));
          }
      } catch (e) {
          console.error(e);
      } finally {
          setIsGeneratingAI(false);
      }
  };

  return (
    <div className="space-y-6">
      {!isAdding && (
        <button onClick={() => setIsAdding(true)} className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-4 rounded w-full md:w-auto">
          + Nueva Promoción
        </button>
      )}

      {isAdding && (
        <div className="bg-gray-800 p-4 rounded border border-gray-600 animate-fadeIn">
            <h3 className="text-lg font-bold text-white mb-4">Crear Promoción</h3>
          
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                  <label className="block text-xs text-gray-400 mb-1">Nombre Interno (Admin)</label>
                  <input type="text" value={newPromo.name} onChange={e => setNewPromo({...newPromo, name: e.target.value})} className="w-full bg-gray-700 rounded p-2 text-white" placeholder="Ej: Promo Lunes" />
              </div>
              <div>
                  <label className="block text-xs text-gray-400 mb-1">Texto Visible (App)</label>
                  <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={newPromo.displayText} 
                        onChange={e => setNewPromo({...newPromo, displayText: e.target.value})} 
                        className="w-full bg-gray-700 rounded p-2 text-white" 
                        placeholder="Ej: ¡2x1 en Empanadas!" 
                      />
                      <button 
                        onClick={handleGenerateAICopy} 
                        disabled={isGeneratingAI}
                        className="bg-purple-600 hover:bg-purple-500 text-white px-3 rounded flex items-center justify-center min-w-[60px]"
                        title="Generar Texto con IA"
                      >
                          {isGeneratingAI ? <LoadingSpinner size="sm"/> : '✨ IA'}
                      </button>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">💡 Selecciona el tipo y producto abajo antes de usar la IA.</p>
              </div>
            </div>
  
            <div className="mb-4">
                <label className="block text-xs text-gray-400 mb-1">Tipo de Oferta</label>
                <select value={newPromo.type} onChange={e => setNewPromo({...newPromo, type: e.target.value as any})} className="w-full bg-gray-700 rounded p-2 text-white">
                    <option value="2x1">2x1 (Mismo Producto)</option>
                    <option value="3x2">3x2 (Combinado: Elige 3, Paga 2)</option>
                    <option value="second_product_discount">Descuento en 2da Unidad</option>
                    <option value="combo">Combo (Precio Fijo de Descuento)</option>
                    <option value="category_discount">Descuento por Categoría</option>
                </select>
            </div>
  
            {/* 1. SINGLE PRODUCT SELECTOR (2x1, 2nd Unit) */}
            {(newPromo.type === '2x1' || newPromo.type === 'second_product_discount') && (
                <div className="mb-4 p-3 bg-gray-900 rounded">
                    <label className="block text-xs text-gray-400 mb-1">Producto Aplicable</label>
                    <select value={newPromo.productId || ''} onChange={e => setNewPromo({...newPromo, productId: e.target.value})} className="w-full bg-gray-700 rounded p-2 text-white mb-2">
                        <option value="">Seleccionar Producto...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.price})</option>)}
                    </select>
                    {newPromo.type === 'second_product_discount' && (
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">% Descuento en la 2da unidad</label>
                            <input type="number" value={newPromo.secondProductDiscountPercentage} onChange={e => setNewPromo({...newPromo, secondProductDiscountPercentage: parseFloat(e.target.value)})} className="w-20 bg-gray-700 rounded p-2 text-white" />
                        </div>
                    )}
                </div>
            )}
  
            {/* 2. CATEGORY SELECTOR */}
            {newPromo.type === 'category_discount' && (
                <div className="mb-4 p-3 bg-gray-900 rounded">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Categoría</label>
                            <select value={newPromo.categoryId || ''} onChange={e => setNewPromo({...newPromo, categoryId: e.target.value})} className="w-full bg-gray-700 rounded p-2 text-white">
                                <option value="">Seleccionar...</option>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Descuento ($ por unidad)</label>
                            <input type="number" value={newPromo.categoryDiscount} onChange={e => setNewPromo({...newPromo, categoryDiscount: parseFloat(e.target.value)})} className="w-full bg-gray-700 rounded p-2 text-white" />
                        </div>
                    </div>
                </div>
            )}
  
            {/* 3. MULTI PRODUCT SELECTOR (3x2 Mix & Combo) */}
            {(newPromo.type === 'combo' || newPromo.type === '3x2') && (
                <div className="mb-4 p-3 bg-gray-900 rounded">
                    <p className="text-xs text-gray-400 mb-2">
                        {newPromo.type === '3x2' 
                            ? 'Selecciona los 3 productos. El 3ro será GRATIS.' 
                            : 'Selecciona los productos del combo.'}
                    </p>
                    {[0, 1, 2].map(idx => (
                        <div key={idx} className="mb-2">
                            <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">
                                {newPromo.type === '3x2' && idx === 2 ? '🎁 PRODUCTO GRATIS (3ro)' : `Producto ${idx + 1}`}
                            </label>
                            <select 
                                value={newPromo.comboProductIds?.[idx] || ''} 
                                onChange={e => {
                                    const newIds = [...(newPromo.comboProductIds || [null, null, null])];
                                    newIds[idx] = e.target.value || null;
                                    setNewPromo({...newPromo, comboProductIds: newIds as any});
                                }} 
                                className={`w-full rounded p-2 text-white border ${newPromo.type === '3x2' && idx === 2 ? 'bg-green-900 border-green-600' : 'bg-gray-700 border-gray-600'}`}
                            >
                                <option value="">Seleccionar...</option>
                                {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.price})</option>)}
                            </select>
                        </div>
                    ))}
                    
                    {newPromo.type === 'combo' && (
                        <div className="mt-2">
                            <label className="block text-xs text-gray-400 mb-1">Descuento Total del Combo ($)</label>
                            <input type="number" value={newPromo.comboDiscount} onChange={e => setNewPromo({...newPromo, comboDiscount: parseFloat(e.target.value)})} className="w-full bg-gray-700 rounded p-2 text-white" />
                        </div>
                    )}
                </div>
            )}

          <div className="flex justify-end gap-3">
              <button onClick={() => setIsAdding(false)} className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded">Cancelar</button>
              <button 
                onClick={handleSave} 
                disabled={isSaving}
                className="bg-brand-primary text-brand-dark font-bold hover:bg-brand-secondary px-4 py-2 rounded disabled:bg-gray-600 disabled:cursor-wait"
              >
                  {isSaving ? 'Guardando...' : 'Guardar'}
              </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map(promo => (
            <div key={promo.id} className={`p-4 rounded border ${promo.isEnabled ? 'bg-gray-800 border-green-600' : 'bg-gray-900 border-red-900 opacity-60'}`}>
                <div className="flex justify-between items-start">
                    <div>
                        <h4 className="font-bold text-white">{promo.displayText}</h4>
                        <p className="text-xs text-gray-400">{promo.name} ({promo.type})</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => onTogglePromotion(promo.id)} className={`px-2 py-1 rounded text-xs font-bold ${promo.isEnabled ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'}`}>
                            {promo.isEnabled ? 'ACTIVA' : 'INACTIVA'}
                        </button>
                        <button onClick={() => onDeletePromotion(promo.id)} className="text-red-500 hover:text-red-400">🗑️</button>
                    </div>
                </div>
            </div>
        ))}
      </div>
    </div>
  );
};

export default PromotionManager;
