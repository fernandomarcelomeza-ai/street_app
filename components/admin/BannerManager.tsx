
import React, { useState } from 'react';
import { Banner, Promotion } from '../../types';
import { uploadToImgBB } from '../../services/imgbbService';
import LoadingSpinner from '../common/LoadingSpinner';

interface BannerManagerProps {
  banners: Banner[];
  promotions: Promotion[];
  onSaveBanner: (banner: Banner) => void;
  onDeleteBanner: (id: string) => void;
  googleSheetUrl?: string;
}

const DAYS_OF_WEEK = [
  { label: 'Dom', value: 0 },
  { label: 'Lun', value: 1 },
  { label: 'Mar', value: 2 },
  { label: 'Mie', value: 3 },
  { label: 'Jue', value: 4 },
  { label: 'Vie', value: 5 },
  { label: 'Sab', value: 6 },
];

const BannerManager: React.FC<BannerManagerProps> = ({ banners, promotions, onSaveBanner, onDeleteBanner }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newBanner, setNewBanner] = useState<Partial<Banner>>({
      imageUrl: '',
      isActive: true,
      title: '',
      subtitle: '',
      textColor: 'text-white',
      activeDays: [0, 1, 2, 3, 4, 5, 6]
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          setIsUploading(true);
          try {
              const url = await uploadToImgBB(file);
              setNewBanner(prev => ({ ...prev, imageUrl: url }));
          } catch (error) {
              alert("Error subiendo imagen: " + error);
          } finally {
              setIsUploading(false);
          }
      }
  };

  const toggleDay = (day: number) => {
      setNewBanner(prev => {
          const current = prev.activeDays || [];
          const updated = current.includes(day) 
            ? current.filter(d => d !== day) 
            : [...current, day];
          return { ...prev, activeDays: updated };
      });
  };

  const handleSave = async () => {
      if (!newBanner.imageUrl) return alert("La imagen es obligatoria");
      
      setIsSaving(true);
      await new Promise(resolve => setTimeout(resolve, 300));

      // 1. OBJETO BASE SEGURO (Campos obligatorios siempre presentes)
      const bannerToSave: any = {
          id: Date.now().toString(),
          imageUrl: newBanner.imageUrl || '',
          isActive: newBanner.isActive === undefined ? true : newBanner.isActive,
          title: newBanner.title || '',
          subtitle: newBanner.subtitle || '',
          textColor: newBanner.textColor || 'text-white',
          activeDays: newBanner.activeDays || [0, 1, 2, 3, 4, 5, 6]
      };

      // 2. AGREGAR OPCIONALES SOLO SI TIENEN VALOR REAL
      if (newBanner.linkUrl && newBanner.linkUrl.trim() !== '') {
          bannerToSave.linkUrl = newBanner.linkUrl;
      }
      
      if (newBanner.promotionId && newBanner.promotionId.trim() !== '') {
          bannerToSave.promotionId = newBanner.promotionId;
      }

      try {
          // Guardar
          onSaveBanner(bannerToSave as Banner);
          
          // Limpiar y cerrar
          setIsAdding(false);
          setNewBanner({ 
              imageUrl: '', 
              isActive: true, 
              title: '', 
              subtitle: '', 
              textColor: 'text-white', 
              activeDays: [0, 1, 2, 3, 4, 5, 6] 
          });
      } catch (error) {
          console.error("Error saving banner:", error);
          alert("Hubo un error al guardar. Intenta nuevamente.");
      } finally {
          setIsSaving(false);
      }
  };

  return (
    <div className="space-y-6">
      {!isAdding && (
        <button onClick={() => setIsAdding(true)} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded w-full md:w-auto shadow-lg transition-transform hover:scale-105">
          + Nuevo Banner Promocional
        </button>
      )}

      {isAdding && (
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-600 animate-fadeIn shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6">Configurar Banner</h3>
              
              <div className="mb-6 bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                  <label className="block text-xs text-brand-primary font-bold uppercase mb-2">Imagen del Banner</label>
                  <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                          <input 
                            type="text" 
                            value={newBanner.imageUrl} 
                            readOnly
                            className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white text-sm" 
                            placeholder="La URL aparecerá aquí..." 
                          />
                          <label className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 rounded-lg cursor-pointer flex items-center gap-2 transition-colors whitespace-nowrap">
                              {isUploading ? <LoadingSpinner size="sm"/> : '☁️ Subir'}
                              <input type="file" className="hidden" accept="image/*" onChange={handleUpload} disabled={isUploading} />
                          </label>
                      </div>
                  </div>
                  {newBanner.imageUrl && <img src={newBanner.imageUrl} alt="Preview" className="mt-4 h-32 w-full object-cover rounded-lg border border-gray-600" />}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                      <label className="block text-xs text-gray-400 mb-1 font-bold">Título (Opcional)</label>
                      <input type="text" value={newBanner.title} onChange={e => setNewBanner({...newBanner, title: e.target.value})} className="w-full bg-gray-700 border-transparent focus:border-brand-primary rounded p-2 text-white" />
                  </div>
                  <div>
                      <label className="block text-xs text-gray-400 mb-1 font-bold">Subtítulo (Opcional)</label>
                      <input type="text" value={newBanner.subtitle} onChange={e => setNewBanner({...newBanner, subtitle: e.target.value})} className="w-full bg-gray-700 border-transparent focus:border-brand-primary rounded p-2 text-white" />
                  </div>
              </div>

              <div className="mb-6">
                  <label className="block text-xs text-gray-400 mb-2 font-bold uppercase">Días que se mostrará (Verde = Activo)</label>
                  <div className="flex flex-wrap gap-2">
                      {DAYS_OF_WEEK.map(day => (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleDay(day.value)}
                            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border shadow-sm ${
                                newBanner.activeDays?.includes(day.value) 
                                ? 'bg-green-600 text-white border-green-500 hover:bg-green-500' 
                                : 'bg-gray-900 text-gray-500 border-gray-700 hover:border-gray-500'
                            }`}
                          >
                              {day.label}
                          </button>
                      ))}
                  </div>
              </div>

              <div className="mb-6">
                  <label className="block text-xs text-gray-400 mb-1 font-bold">Acción al hacer clic</label>
                  <div className="flex gap-2">
                      <select 
                        value={newBanner.promotionId || ''} 
                        onChange={e => setNewBanner({...newBanner, promotionId: e.target.value || undefined, linkUrl: undefined})} 
                        className="w-1/2 bg-gray-700 rounded p-2 text-white"
                      >
                          <option value="">-- Vincular a Promoción --</option>
                          {promotions.filter(p => p.isEnabled).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <input 
                        type="text" 
                        value={newBanner.linkUrl || ''} 
                        onChange={e => setNewBanner({...newBanner, linkUrl: e.target.value || undefined, promotionId: undefined})} 
                        className="w-1/2 bg-gray-700 rounded p-2 text-white" 
                        placeholder="O link externo (https://...)" 
                      />
                  </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                  <button onClick={() => setIsAdding(false)} className="bg-gray-700 hover:bg-gray-600 text-white font-bold px-4 py-2 rounded-lg transition-colors">Cancelar</button>
                  <button 
                    onClick={handleSave} 
                    disabled={isSaving}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-bold px-6 py-2 rounded-lg disabled:bg-gray-600 disabled:cursor-wait shadow-lg"
                  >
                      {isSaving ? 'Guardando...' : 'Guardar Banner'}
                  </button>
              </div>
          </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map(banner => (
              <div key={banner.id} className="relative group rounded-xl overflow-hidden border border-gray-700 shadow-md hover:shadow-xl transition-all">
                  <img src={banner.imageUrl || undefined} alt={banner.title} className="w-full h-40 object-cover" />
                  <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black via-black/70 to-transparent p-4">
                      <p className="font-bold text-white text-lg leading-tight">{banner.title || 'Sin Título'}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                          {DAYS_OF_WEEK.map(d => (
                              <span key={d.value} className={`text-[8px] px-1 rounded-sm font-bold ${banner.activeDays?.includes(d.value) ? 'bg-green-600 text-white' : 'bg-gray-900 text-gray-600'}`}>
                                  {d.label[0]}
                              </span>
                          ))}
                      </div>
                  </div>
                  <button onClick={() => onDeleteBanner(banner.id)} className="absolute top-2 right-2 bg-red-600 hover:bg-red-500 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all transform hover:scale-110">
                      🗑️
                  </button>
              </div>
          ))}
      </div>
    </div>
  );
};

export default BannerManager;
