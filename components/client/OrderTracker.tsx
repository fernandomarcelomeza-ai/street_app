
import React, { useState } from 'react';
import { SheetOrder } from '../../types';

interface OrderTrackerProps {
    order: SheetOrder;
    onRefresh: () => void;
    onClose: () => void;
    whatsappNumber?: string;
    onOpenChat?: () => void; // NUEVO PROP para abrir el chat
}

const OrderTracker: React.FC<OrderTrackerProps> = ({ order, onRefresh, onClose, whatsappNumber, onOpenChat }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await onRefresh();
        setTimeout(() => setIsRefreshing(false), 1000);
    };

    const getStatusInfo = (status: string | undefined, deliveryMethod: string | undefined) => {
        const s = (status || 'pending').toLowerCase();
        const isDelivery = deliveryMethod === 'delivery';
        
        if (s === 'pending') return { 
            step: 1, 
            label: 'Pedido Recibido', 
            icon: '📨', 
            color: 'bg-yellow-500', 
            desc: 'El local ha recibido tu pedido y está pendiente de confirmación.' 
        };
        if (s === 'kitchen') return { 
            step: 2, 
            label: 'En Cocina', 
            icon: '👨‍🍳', 
            color: 'bg-orange-500', 
            desc: '¡Tus alimentos se están preparando en este momento!' 
        };
        if (['ready', 'assigned', 'picked_up'].includes(s)) {
            return { 
                step: 3, 
                label: isDelivery ? 'En Reparto' : 'Listo para Retirar', 
                icon: isDelivery ? '🛵' : '🛍️', 
                color: 'bg-blue-500', 
                desc: isDelivery ? 'El repartidor está en camino a tu domicilio.' : 'Tu pedido te espera en el mostrador para ser retirado.' 
            };
        }
        if (['delivered', 'archived'].includes(s)) return { 
            step: 4, 
            label: 'Pedido Terminado', 
            icon: '✅', 
            color: 'bg-green-500', 
            desc: 'Gracias por elegirnos. ¡Que lo disfrutes!' 
        };
        
        return { step: 0, label: 'Procesando', icon: '⏳', color: 'bg-gray-500', desc: 'Actualizando estado...' };
    };

    const info = getStatusInfo(order.status, order.deliveryMethod);
    const progress = (info.step / 4) * 100;

    return (
        <div className="fixed bottom-0 left-0 w-full z-50 animate-slideUp shadow-[0_-5px_20px_rgba(0,0,0,0.8)]">
            {/* MINI BAR (Always Visible) */}
            <div 
                className="bg-gray-900 border-t-2 border-brand-primary p-3 cursor-pointer relative overflow-hidden"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                {/* Progress Background */}
                <div className="absolute top-0 left-0 h-full bg-brand-primary/10 transition-all duration-1000" style={{ width: `${progress}%`, zIndex: 0 }}></div>

                <div className="container mx-auto max-w-lg flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl shadow-lg border-2 border-gray-800 ${info.color} animate-pulse`}>
                            {info.icon}
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5">Seguimiento en Vivo</p>
                            <p className="text-white font-black text-base leading-none">{info.label}</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleRefresh(); }} 
                            className={`px-3 py-1.5 rounded-full bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 text-xs font-bold flex items-center gap-1 transition-all active:scale-95 ${isRefreshing ? 'opacity-70' : ''}`}
                        >
                            <span className={isRefreshing ? 'animate-spin' : ''}>↻</span>
                        </button>
                        <div className="text-gray-500 bg-gray-800 rounded-full w-6 h-6 flex items-center justify-center text-xs border border-gray-700">
                            {isExpanded ? '▼' : '▲'}
                        </div>
                    </div>
                </div>
                
                {/* Slim Progress Line Top */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gray-800">
                    <div className={`h-full transition-all duration-1000 ${info.color}`} style={{ width: `${progress}%` }}></div>
                </div>
            </div>

            {/* EXPANDED DETAILS */}
            {isExpanded && (
                <div className="bg-gray-900 p-6 border-t border-gray-800 pb-safe">
                    <div className="container mx-auto max-w-lg">
                        <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 mb-6 text-center shadow-inner">
                            <p className="text-gray-300 text-sm font-medium">{info.desc}</p>
                        </div>
                        
                        <div className="flex justify-between relative mb-8 px-4">
                            {/* Line Background */}
                            <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-700 -z-0 transform -translate-y-1/2"></div>
                            <div className={`absolute top-1/2 left-0 h-1 ${info.color} -z-0 transform -translate-y-1/2 transition-all duration-1000`} style={{ width: `${Math.max(0, (info.step - 1) / 3 * 100)}%` }}></div>
                            
                            {/* Steps */}
                            {[1, 2, 3, 4].map((step) => {
                                const active = step <= info.step;
                                const current = step === info.step;
                                return (
                                    <div key={step} className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-500 ${active ? `${info.color} border-white text-white scale-110 shadow-lg` : 'bg-gray-800 border-gray-600 text-gray-500'}`}>
                                        {step}
                                        {current && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping"></span>}
                                    </div>
                                )
                            })}
                        </div>
                        
                        <div className="flex justify-between text-[9px] text-gray-500 uppercase font-bold px-1 tracking-widest">
                            <span>Recibido</span>
                            <span>Cocina</span>
                            <span>{order.deliveryMethod === 'delivery' ? 'Camino' : 'Listo'}</span>
                            <span>Fin</span>
                        </div>

                        {/* BOTÓN ASISTENTE / CHAT */}
                        {onOpenChat && (
                            <button
                                onClick={onOpenChat}
                                className="w-full mt-6 bg-brand-primary hover:bg-brand-secondary text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2 transform active:scale-95 transition-all"
                            >
                                <span className="text-xl">🤖</span>
                                {info.step === 3 && order.deliveryMethod === 'pickup' ? 'AVISAR QUE PASO A RETIRAR' : 
                                 info.step === 3 && order.deliveryMethod === 'delivery' ? 'CONSULTAR POR ENVÍO' :
                                 'HABLAR CON ASISTENTE'}
                            </button>
                        )}

                        {info.step === 4 && (
                            <button 
                                onClick={onClose} 
                                className="w-full mt-6 bg-gray-800 hover:bg-gray-700 text-white font-bold py-4 rounded-xl border border-gray-600 active:scale-95 transition-all"
                            >
                                Cerrar Seguimiento
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderTracker;
