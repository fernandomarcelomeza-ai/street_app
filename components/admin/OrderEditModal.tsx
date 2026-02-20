
import React, { useState, useEffect } from 'react';
import { SheetOrder, Product } from '../../types';

interface OrderEditModalProps {
    order: SheetOrder;
    products: Product[];
    onClose: () => void;
    onSave: (orderId: string, newDetails: string, newTotal: number) => Promise<void>;
}

const OrderEditModal: React.FC<OrderEditModalProps> = ({ order, products, onClose, onSave }) => {
    const [details, setDetails] = useState(order.orderDetails);
    const [total, setTotal] = useState(order.total);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedQuickAdd, setSelectedQuickAdd] = useState('');

    // Función para agregar producto rápido
    const handleQuickAdd = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const productId = e.target.value;
        if (!productId) return;

        const product = products.find(p => p.id === productId);
        if (product) {
            // Agregamos al texto
            const newTextLine = `\n+ 1x ${product.name}`;
            setDetails(prev => prev + newTextLine);
            
            // Sumamos al total
            setTotal(prev => prev + product.price);
        }
        setSelectedQuickAdd(''); // Reset select
    };

    const handleSave = async () => {
        setIsSaving(true);
        await onSave(order.id, details, total);
        setIsSaving(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-[60] p-4 animate-fadeIn backdrop-blur-sm">
            <div className="bg-brand-card rounded-2xl w-full max-w-md border border-gray-600 shadow-2xl flex flex-col max-h-[90vh]">
                
                <div className="bg-gray-800 p-4 border-b border-gray-700 flex justify-between items-center rounded-t-2xl">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        ✏️ Editar Pedido
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto">
                    
                    {/* SELECCION RÁPIDA */}
                    <div className="bg-brand-primary/10 p-4 rounded-xl border border-brand-primary/30">
                        <label className="block text-xs font-black text-brand-primary uppercase mb-2">⚡ Agregar Rápido</label>
                        <select 
                            value={selectedQuickAdd} 
                            onChange={handleQuickAdd} 
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:border-brand-primary outline-none"
                        >
                            <option value="">-- Seleccionar Producto --</option>
                            {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                            ))}
                        </select>
                        <p className="text-[10px] text-gray-400 mt-2 text-center">Al seleccionar, se suma el precio y se agrega el texto automáticamente.</p>
                    </div>

                    {/* EDICION DE DETALLES */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Detalle del Pedido (Texto)</label>
                        <textarea 
                            value={details} 
                            onChange={(e) => setDetails(e.target.value)} 
                            className="w-full bg-gray-800 border border-gray-600 rounded-xl p-3 text-white text-sm font-mono h-32 focus:border-white outline-none resize-none"
                        />
                    </div>

                    {/* EDICION DE TOTAL */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Total a Cobrar ($)</label>
                        <input 
                            type="number" 
                            value={total} 
                            onChange={(e) => setTotal(parseFloat(e.target.value) || 0)} 
                            className="w-full bg-gray-800 border border-gray-600 rounded-xl p-4 text-white text-2xl font-black text-center focus:border-green-500 outline-none"
                        />
                    </div>

                </div>

                <div className="p-4 bg-gray-800 border-t border-gray-700 flex gap-3">
                    <button onClick={onClose} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl transition-colors">
                        Cancelar
                    </button>
                    <button 
                        onClick={handleSave} 
                        disabled={isSaving}
                        className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl shadow-lg active:scale-95 transition-all disabled:opacity-50"
                    >
                        {isSaving ? 'Guardando...' : '💾 Guardar Cambios'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderEditModal;
