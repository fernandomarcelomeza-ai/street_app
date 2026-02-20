
import React, { useState } from 'react';
import { Vendor } from '../../types';
import { uploadToImgBB } from '../../services/imgbbService';
import LoadingSpinner from '../common/LoadingSpinner';

interface VendorManagerProps {
    vendors: Vendor[];
    onSaveVendor: (vendor: Vendor) => void;
    onDeleteVendor: (id: string) => void;
    googleDriveFolderId?: string;
    googleSheetUrl?: string;
}

const VendorManager: React.FC<VendorManagerProps> = ({ vendors, onSaveVendor, onDeleteVendor }) => {
    const [isAdding, setIsAdding] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [formData, setFormData] = useState<Partial<Vendor>>({
        name: '', image: '', distance: '', isOpen: true, description: ''
    });
    const [isUploading, setIsUploading] = useState(false);

    const handleEdit = (vendor: Vendor) => {
        if (vendor.isMain) {
            alert("Los datos del local principal se editan en la pestaña Configuración.");
            return;
        }
        setEditingVendor(vendor);
        setFormData(vendor);
        setIsAdding(true);
    };

    const handleNew = () => {
        setEditingVendor(null);
        setFormData({ name: '', image: '', distance: '', isOpen: true, description: '' });
        setIsAdding(true);
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIsUploading(true);
            try {
                // USAMOS IMGBB DIRECTAMENTE (Igual que en Productos)
                const url = await uploadToImgBB(file);
                setFormData(prev => ({ ...prev, image: url }));
            } catch (error) {
                alert("Error al subir imagen a ImgBB: " + error);
            } finally {
                setIsUploading(false);
            }
        }
    };

    const handleSave = () => {
        if (!formData.name) return alert("Nombre requerido");
        
        const vendorToSave: Vendor = {
            id: editingVendor ? editingVendor.id : `vendor-${Date.now()}`,
            name: formData.name!,
            image: formData.image || '',
            distance: formData.distance || '',
            isOpen: formData.isOpen === undefined ? true : formData.isOpen,
            description: formData.description || '',
            isActive: true, // Default active
            isMain: false // Kiosks are never main via this manager
        };
        onSaveVendor(vendorToSave);
        setIsAdding(false);
    };

    return (
        <div className="space-y-6 animate-fadeIn pb-20">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Aliados Comerciales</h2>
                {!isAdding && <button onClick={handleNew} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg shadow-lg transition-transform hover:scale-105">+ Nuevo Kiosco</button>}
            </div>

            {isAdding && (
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-600 shadow-xl">
                    <h3 className="text-lg font-bold text-white mb-6">{editingVendor ? 'Editar Kiosco' : 'Nuevo Kiosco'}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 mb-1">Nombre del Kiosco</label>
                            <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-700 p-3 rounded-lg text-white border-transparent focus:border-brand-primary border" placeholder="Ej: Kiosco Pepe" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 mb-1">Distancia Aproximada</label>
                            <input value={formData.distance} onChange={e => setFormData({...formData, distance: e.target.value})} className="w-full bg-gray-700 p-3 rounded-lg text-white" placeholder="Ej: 800m" />
                        </div>
                        <div className="col-span-1 md:col-span-2">
                            <label className="block text-xs font-bold text-brand-primary mb-2">Logo / Imagen</label>
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                    <input 
                                        value={formData.image} 
                                        onChange={e => setFormData({...formData, image: e.target.value})} 
                                        className="flex-grow bg-gray-700 p-3 rounded-lg text-white text-sm" 
                                        placeholder="URL de imagen..." 
                                        readOnly
                                    />
                                    {formData.image && <img src={formData.image} alt="Preview" className="h-12 w-12 object-cover rounded border border-gray-500" />}
                                </div>
                                <label className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 rounded-lg cursor-pointer flex items-center justify-center gap-2 transition-colors shadow-lg">
                                    {isUploading ? <LoadingSpinner size="sm"/> : '☁️ Subir Imagen (ImgBB)'}
                                    <input type="file" className="hidden" accept="image/*" onChange={handleUpload} disabled={isUploading} />
                                </label>
                            </div>
                        </div>
                        <div className="flex items-center mt-2">
                            <label className="flex items-center gap-2 cursor-pointer bg-gray-900/50 p-3 rounded-lg w-full border border-gray-700">
                                <input type="checkbox" checked={formData.isOpen} onChange={e => setFormData({...formData, isOpen: e.target.checked})} className="w-5 h-5 text-brand-primary rounded" />
                                <span className={formData.isOpen ? 'text-green-400 font-bold' : 'text-red-400 font-bold'}>Estado: {formData.isOpen ? 'ABIERTO' : 'CERRADO'}</span>
                            </label>
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-700">
                        <button onClick={() => setIsAdding(false)} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-bold">Cancelar</button>
                        <button onClick={handleSave} className="bg-brand-primary text-white font-bold px-6 py-2 rounded-lg hover:bg-brand-secondary shadow-lg">Guardar</button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vendors.map(vendor => (
                    <div key={vendor.id} className={`relative p-4 rounded-xl border flex flex-col gap-3 shadow-md transition-all hover:shadow-lg ${vendor.isMain ? 'bg-purple-900/20 border-purple-500' : 'bg-gray-800 border-gray-700'}`}>
                        {vendor.isMain && <span className="absolute top-2 right-2 text-[10px] bg-purple-600 text-white px-2 py-1 rounded-full font-bold uppercase tracking-wider">Tu Local</span>}
                        
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-full bg-black overflow-hidden flex-shrink-0 border-2 border-gray-600">
                                {vendor.image ? <img src={vendor.image} className="w-full h-full object-cover" alt={vendor.name} /> : <div className="w-full h-full flex items-center justify-center text-2xl">🏪</div>}
                            </div>
                            <div>
                                <h4 className="font-bold text-lg text-white leading-tight">{vendor.name}</h4>
                                <p className="text-xs text-gray-400 mt-1">{vendor.distance || 'Distancia N/A'}</p>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded mt-1 inline-block ${vendor.isOpen ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                                    {vendor.isOpen ? '● ABIERTO' : '● CERRADO'}
                                </span>
                            </div>
                        </div>

                        {!vendor.isMain && (
                            <div className="flex gap-2 mt-auto pt-3 border-t border-gray-700/50">
                                <button onClick={() => handleEdit(vendor)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold py-2 rounded-lg transition-colors">Editar</button>
                                <button onClick={() => onDeleteVendor(vendor.id)} className="flex-1 bg-red-900/50 hover:bg-red-900 text-red-200 text-xs font-bold py-2 rounded-lg transition-colors">Borrar</button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default VendorManager;
