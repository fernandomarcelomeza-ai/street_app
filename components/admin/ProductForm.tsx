
import React, { useState, useEffect } from 'react';
import { Product, DIETARY_TAGS, ProductOption, TieredPrice } from '../../types';
import { generateDescription } from '../../services/geminiService';
import { uploadToImgBB } from '../../services/imgbbService';
import LoadingSpinner from '../common/LoadingSpinner';

interface ProductFormProps {
  product?: Product;
  onSave: (product: Product) => Promise<void> | void;
  onCancel: () => void;
  categories: string[];
  googleSheetUrl?: string;
  allProducts: Product[];
}

const ProductForm: React.FC<ProductFormProps> = ({ product, onSave, onCancel, categories }) => {
  const [formData, setFormData] = useState<Product>({
    id: Date.now().toString(),
    name: '',
    description: '',
    price: 0,
    cost: 0, // DEFAULT COST
    category: categories[0] || '',
    image: '',
    isAvailable: true,
    stock: null,
    isFeatured: false,
    dietaryTags: [],
    options: [],
    tieredPricing: [],
    crossSellCategoryIds: [],
    imageBorder: false,
  });

  useEffect(() => {
    if (product) {
      setFormData({
        ...product,
        dietaryTags: product.dietaryTags || [],
        options: product.options || [],
        tieredPricing: product.tieredPricing || [],
        crossSellCategoryIds: product.crossSellCategoryIds || [],
        stock: product.stock === undefined ? null : product.stock,
        imageBorder: product.imageBorder || false,
        cost: product.cost || 0 // LOAD COST
      });
      if (product.options && product.options.length > 0) setShowOptions(true);
      if (product.tieredPricing && product.tieredPricing.length > 0) setShowTieredPricing(true);
    } else {
      setFormData({
        id: Date.now().toString(),
        name: '',
        description: '',
        price: 0,
        cost: 0,
        category: categories[0] || '',
        image: '',
        isAvailable: true,
        stock: null,
        isFeatured: false,
        dietaryTags: [],
        options: [],
        tieredPricing: [],
        crossSellCategoryIds: [],
        imageBorder: false,
      });
      setShowOptions(false);
      setShowTieredPricing(false);
    }
  }, [product, categories]);

  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTieredPricing, setShowTieredPricing] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      try {
        const url = await uploadToImgBB(file);
        setFormData(prev => ({ ...prev, image: url }));
      } catch (error) {
        alert("Error al subir imagen a ImgBB: " + error);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleGenerateDescription = async () => {
    if (!formData.name) return alert("Ingresa un nombre primero");
    setIsGeneratingAI(true);
    try {
        const desc = await generateDescription(formData.name);
        setFormData(prev => ({ ...prev, description: desc }));
    } catch (e) {
        console.error(e);
    } finally {
        setIsGeneratingAI(false);
    }
  };

  const handleSave = async () => {
      setIsSaving(true);
      try {
          const finalProduct = { ...formData };
          await onSave(finalProduct);
      } catch (e) {
          console.error(e);
      } finally {
          setIsSaving(false);
      }
  };

  const toggleTag = (tag: string) => {
      setFormData(prev => ({
          ...prev,
          dietaryTags: prev.dietaryTags?.includes(tag) 
            ? prev.dietaryTags.filter(t => t !== tag)
            : [...(prev.dietaryTags || []), tag]
      }));
  };

  const addOption = () => {
      const newOption: ProductOption = { id: Date.now().toString(), name: 'Nueva Opción', choices: [] };
      setFormData(prev => ({ ...prev, options: [...(prev.options || []), newOption] }));
  };

  const updateOption = (index: number, field: string, value: any) => {
      const newOptions = [...(formData.options || [])];
      (newOptions[index] as any)[field] = value;
      setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const removeOption = (index: number) => {
      const newOptions = [...(formData.options || [])];
      newOptions.splice(index, 1);
      setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const addChoice = (optionIndex: number) => {
      const newOptions = [...(formData.options || [])];
      newOptions[optionIndex].choices.push({ id: Date.now().toString(), name: '', priceModifier: 0 });
      setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const updateChoice = (optionIndex: number, choiceIndex: number, field: string, value: any) => {
      const newOptions = [...(formData.options || [])];
      (newOptions[optionIndex].choices[choiceIndex] as any)[field] = value;
      setFormData(prev => ({ ...prev, options: newOptions }));
  };
  
  const removeChoice = (optionIndex: number, choiceIndex: number) => {
      const newOptions = [...(formData.options || [])];
      newOptions[optionIndex].choices.splice(choiceIndex, 1);
      setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const addTieredPrice = () => {
      setFormData(prev => ({ ...prev, tieredPricing: [...(prev.tieredPricing || []), { quantity: 0, price: 0 }] }));
  };

  const updateTieredPrice = (index: number, field: string, value: number) => {
      const newTiers = [...(formData.tieredPricing || [])];
      (newTiers[index] as any)[field] = value;
      setFormData(prev => ({ ...prev, tieredPricing: newTiers }));
  };

  const removeTieredPrice = (index: number) => {
      const newTiers = [...(formData.tieredPricing || [])];
      newTiers.splice(index, 1);
      setFormData(prev => ({ ...prev, tieredPricing: newTiers }));
  };

  return (
    <div className="bg-brand-card p-6 rounded-xl shadow-xl mb-6 border border-gray-700 animate-fadeIn">
      <h3 className="text-xl font-bold mb-4 text-white flex items-center gap-2">
          {product ? '✏️ Editar Producto' : '➕ Nuevo Producto'}
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
            <label className="block text-gray-400 text-xs font-bold uppercase mb-1">Nombre del Plato</label>
            <input name="name" value={formData.name} onChange={handleChange} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none transition-all" placeholder="Ej: Hamburguesa Doble" />
        </div>
        
        {/* PRECIO Y COSTO */}
        <div className="grid grid-cols-2 gap-2">
            <div>
                <label className="block text-gray-400 text-xs font-bold uppercase mb-1">Precio Venta ($)</label>
                <input type="number" name="price" value={formData.price} onChange={handleChange} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white font-mono text-lg focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none transition-all" />
            </div>
            <div>
                <label className="block text-gray-400 text-xs font-bold uppercase mb-1 text-red-400">Costo ($)</label>
                <input 
                    type="number" 
                    name="cost" 
                    value={formData.cost || 0} 
                    onChange={handleChange} 
                    className="w-full bg-gray-900 border border-red-900/50 rounded-lg p-3 text-red-200 font-mono text-lg focus:border-red-500 outline-none transition-all" 
                    placeholder="0"
                />
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
            <label className="block text-gray-400 text-xs font-bold uppercase mb-1">Categoría</label>
            <select name="category" value={formData.category} onChange={handleChange} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white">
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
        </div>
        <div>
            <label className="block text-gray-400 text-xs font-bold uppercase mb-1">Stock</label>
            <input 
                type="number" 
                value={formData.stock === null ? '' : formData.stock} 
                onChange={(e) => setFormData(prev => ({ ...prev, stock: e.target.value === '' ? null : parseInt(e.target.value) }))} 
                className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white" 
                placeholder="Vacío = Infinito"
            />
        </div>
      </div>

      <div className="mb-6 bg-gray-900/50 p-4 rounded-lg border border-gray-700">
          <label className="block text-brand-primary text-sm font-bold mb-2">📸 Imagen del Producto</label>
          <div className="flex flex-col gap-3">
              <div className="flex gap-2 items-center">
                  <input 
                    name="image" 
                    value={formData.image} 
                    onChange={handleChange} 
                    className="flex-grow bg-gray-800 border border-gray-600 rounded-lg p-3 text-white text-sm" 
                    placeholder="La URL aparecerá aquí automáticamente..." 
                    readOnly
                  />
                  {formData.image && (
                      <img 
                        src={formData.image} 
                        alt="Preview" 
                        className={`h-12 w-12 object-cover rounded ${formData.imageBorder ? 'border-2 border-white' : 'border border-gray-600'}`} 
                      />
                  )}
              </div>
              
              <div className="flex justify-between items-center gap-2">
                  <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors shadow-lg flex-grow">
                      {isUploading ? <LoadingSpinner size="sm"/> : '☁️ Subir Foto (Automático)'}
                      <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={isUploading} />
                  </label>
                  
                  <label className="flex items-center gap-2 cursor-pointer bg-gray-800 px-4 py-3 rounded-lg border border-gray-600 hover:bg-gray-700 transition-colors">
                      <input 
                        type="checkbox" 
                        name="imageBorder" 
                        checked={formData.imageBorder} 
                        onChange={handleCheckboxChange} 
                        className="w-4 h-4 rounded text-brand-primary"
                      />
                      <span className="text-white text-xs font-bold">Mostrar Borde</span>
                  </label>
              </div>
              
              <p className="text-[10px] text-gray-400 text-center">Usando tu API Key de ImgBB para subir y obtener el enlace directo.</p>
          </div>
      </div>

      <div className="mb-4">
          <label className="block text-gray-400 text-xs font-bold uppercase mb-1">Descripción</label>
          <div className="flex gap-2">
              <textarea name="description" value={formData.description} onChange={handleChange} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white h-24 resize-none" placeholder="Describe lo delicioso que es..." />
              <button onClick={handleGenerateDescription} disabled={isGeneratingAI} className="bg-gradient-to-br from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-4 rounded-lg flex flex-col items-center justify-center min-w-[60px]" title="Generar con IA">
                  {isGeneratingAI ? <LoadingSpinner size="sm" /> : <><span className="text-xl">✨</span><span className="text-[10px] font-bold">IA</span></>}
              </button>
          </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 bg-gray-800 p-3 rounded-lg border border-gray-700">
          <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-700 p-2 rounded transition-colors">
              <input type="checkbox" name="isAvailable" checked={formData.isAvailable} onChange={handleCheckboxChange} className="w-5 h-5 rounded text-brand-primary focus:ring-brand-primary" />
              <span className="text-white text-sm font-bold">Disponible</span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-700 p-2 rounded transition-colors">
              <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleCheckboxChange} className="w-5 h-5 rounded text-brand-primary focus:ring-brand-primary" />
              <span className="text-white text-sm font-bold">Destacado ⭐</span>
          </label>
      </div>
      
      <div className="mb-4">
          <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Etiquetas Dietéticas</label>
          <div className="flex gap-2 flex-wrap">
              {Object.entries(DIETARY_TAGS).map(([key, tag]) => (
                  <button 
                    key={key} 
                    type="button"
                    onClick={() => toggleTag(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${formData.dietaryTags?.includes(key) ? `${tag.color} text-white border-transparent shadow-lg scale-105` : 'bg-gray-800 text-gray-400 border-gray-600 hover:border-gray-400'}`}
                  >
                      {tag.icon} {tag.label}
                  </button>
              ))}
          </div>
      </div>

      <div className="mb-4">
          <button type="button" onClick={() => setShowOptions(!showOptions)} className="text-brand-primary text-sm font-bold underline mb-2 flex items-center gap-1">
              {showOptions ? '🔽 Ocultar Opciones' : '▶️ Gestionar Opciones (Salsas, Tamaños...)'}
          </button>
          
          {showOptions && (
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
                  {formData.options?.map((option, optIdx) => (
                      <div key={optIdx} className="mb-4 border-b border-gray-700 pb-4 last:border-0 last:pb-0">
                          <div className="flex gap-2 mb-2">
                              <input 
                                value={option.name} 
                                onChange={(e) => updateOption(optIdx, 'name', e.target.value)}
                                className="flex-grow bg-gray-900 text-white p-2 rounded border border-gray-600 text-sm font-bold" 
                                placeholder="Nombre Grupo (ej: Elige tu Salsa)"
                              />
                              <button onClick={() => removeOption(optIdx)} className="text-red-400 hover:text-red-300 p-2 bg-gray-900 rounded">🗑️</button>
                          </div>
                          <div className="pl-4 space-y-2 border-l-2 border-gray-700 ml-2">
                              {option.choices.map((choice, chIdx) => (
                                  <div key={chIdx} className="flex gap-2 items-center">
                                      <input 
                                        value={choice.name} 
                                        onChange={(e) => updateChoice(optIdx, chIdx, 'name', e.target.value)}
                                        className="flex-grow bg-gray-700 text-white p-2 rounded text-sm" 
                                        placeholder="Opción (ej: Picante)"
                                      />
                                      <input 
                                        type="number"
                                        value={choice.priceModifier} 
                                        onChange={(e) => updateChoice(optIdx, chIdx, 'priceModifier', parseFloat(e.target.value))}
                                        className="w-24 bg-gray-700 text-white p-2 rounded text-sm text-right" 
                                        placeholder="+Precio"
                                      />
                                      <button onClick={() => removeChoice(optIdx, chIdx)} className="text-gray-500 hover:text-white px-2">✕</button>
                                  </div>
                              ))}
                              <button type="button" onClick={() => addChoice(optIdx)} className="text-xs text-brand-primary font-bold hover:underline mt-1">+ Agregar Opción</button>
                          </div>
                      </div>
                  ))}
                  <button type="button" onClick={addOption} className="bg-gray-700 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors w-full">+ Crear Nuevo Grupo de Opciones</button>
              </div>
          )}
      </div>

      <div className="mb-6">
          <button type="button" onClick={() => setShowTieredPricing(!showTieredPricing)} className="text-brand-primary text-sm font-bold underline mb-2 flex items-center gap-1">
              {showTieredPricing ? '🔽 Ocultar Mayorista' : '▶️ Precios por Cantidad'}
          </button>
          {showTieredPricing && (
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
                  <div className="grid grid-cols-3 gap-2 mb-2 text-xs text-gray-400 font-bold uppercase">
                      <span>Cant. Mínima</span>
                      <span>Precio Unitario</span>
                      <span></span>
                  </div>
                  {formData.tieredPricing?.map((tier, index) => (
                      <div key={index} className="grid grid-cols-3 gap-2 mb-2">
                          <input 
                            type="number" 
                            value={tier.quantity} 
                            onChange={(e) => updateTieredPrice(index, 'quantity', parseFloat(e.target.value))}
                            className="bg-gray-700 text-white p-2 rounded"
                          />
                          <input 
                            type="number" 
                            value={tier.price} 
                            onChange={(e) => updateTieredPrice(index, 'price', parseFloat(e.target.value))}
                            className="bg-gray-700 text-white p-2 rounded"
                          />
                          <button onClick={() => removeTieredPrice(index)} className="text-red-400 hover:text-red-300">Eliminar</button>
                      </div>
                  ))}
                  <button type="button" onClick={addTieredPrice} className="text-xs text-green-400 font-bold hover:underline">+ Agregar Escala</button>
              </div>
          )}
      </div>
      
      <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
        <button onClick={onCancel} className="px-6 py-3 rounded-lg bg-gray-700 text-white font-bold hover:bg-gray-600 transition-colors">Cancelar</button>
        <button 
            onClick={handleSave} 
            disabled={isSaving}
            className="px-6 py-3 rounded-lg bg-brand-primary text-white font-bold hover:bg-brand-secondary disabled:bg-gray-600 disabled:cursor-wait flex items-center gap-2 shadow-lg shadow-brand-primary/20 transform hover:-translate-y-0.5 transition-all"
        >
            {isSaving ? <LoadingSpinner size="sm"/> : '💾'}
            {isSaving ? 'Guardando...' : 'Guardar Cambios'}
        </button>
      </div>
    </div>
  );
};

export default ProductForm;
