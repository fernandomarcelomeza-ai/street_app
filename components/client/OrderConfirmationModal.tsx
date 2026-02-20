
import React, { useState } from 'react';
import { LoyaltyReward, BusinessInfo } from '../../types';

interface OrderConfirmationModalProps {
  onClose: () => void;
  isTableMode?: boolean;
  businessInfo: BusinessInfo;
  total: number;
  onSendWhatsApp: () => void;
  lastPointsEarned?: number;
  unlockedReward?: LoyaltyReward | null;
}

const OrderConfirmationModal: React.FC<OrderConfirmationModalProps> = ({ 
  onClose, 
  isTableMode, 
  businessInfo, 
  total, 
  onSendWhatsApp,
  lastPointsEarned,
  unlockedReward
}) => {
  const [copiedField, setCopiedField] = useState<'alias' | 'cbu' | null>(null);

  const handleCopy = (text: string, field: 'alias' | 'cbu') => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    if (navigator.vibrate) navigator.vibrate(50);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const hasBankData = businessInfo.bankAlias || businessInfo.bankCbu;

  const handleGoToRadar = () => {
      // Close modal first
      onClose();
      // Navigate to waiter dashboard
      window.location.hash = '/waiter';
  };

  return (
    <div className="fixed inset-0 bg-black/95 flex justify-center items-center z-[100] p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-brand-card rounded-2xl w-full max-w-md overflow-hidden border border-gray-700 shadow-2xl flex flex-col max-h-[95vh]">
        
        {/* Header de Éxito */}
        <div className="bg-green-600 p-6 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 animate-bounce">
                <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                {isTableMode ? '¡Marchando a Cocina!' : '¡Casi Listo!'}
            </h2>
            <p className="text-green-100 text-sm font-medium">
                {isTableMode ? 'Los productos se han agregado a la mesa.' : 'Confirma tu pedido ahora'}
            </p>
        </div>

        <div className="p-6 overflow-y-auto space-y-8 no-scrollbar">
            
            {/* 1. BOTON WHATSAPP (PRIMERO) */}
            <div className="space-y-3">
                {!isTableMode && (
                    <div className="flex items-center gap-2 mb-1">
                        <span className="bg-brand-primary text-white text-[10px] font-black px-2 py-0.5 rounded">PASO 1</span>
                        <h3 className="text-white font-bold uppercase text-sm tracking-tight">Enviar Pedido</h3>
                    </div>
                )}
                
                <button
                    onClick={onSendWhatsApp}
                    className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-black py-4 px-6 rounded-xl shadow-[0_0_20px_rgba(37,211,102,0.4)] flex items-center justify-center gap-3 transform active:scale-95 transition-all text-lg animate-pulse"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01s-.521.074-.792.372c-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                    </svg>
                    {isTableMode ? 'AVISAR A MESERO (Opcional)' : 'ENVIAR POR WHATSAPP'}
                </button>
                {!isTableMode && (
                    <p className="text-[10px] text-gray-500 text-center uppercase font-black tracking-widest leading-tight">
                        * Es obligatorio enviar el mensaje para que cocinemos tu pedido
                    </p>
                )}
            </div>

            {/* 2. DATOS DE PAGO (SEGUNDO) */}
            {!isTableMode && hasBankData && (
                <div className="space-y-3 pt-2 border-t border-gray-800">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="bg-gray-700 text-white text-[10px] font-black px-2 py-0.5 rounded">PASO 2</span>
                        <h3 className="text-gray-300 font-bold uppercase text-sm tracking-tight">Pagar (Si es con transferencia)</h3>
                    </div>
                    
                    <div className="bg-gray-900 rounded-xl border border-gray-700 p-4 space-y-4">
                        <div className="flex justify-between items-end border-b border-gray-800 pb-2">
                            <p className="text-[10px] text-gray-500 font-bold uppercase">Total a pagar</p>
                            <p className="text-xl font-black text-white">${total.toFixed(2)}</p>
                        </div>

                        {businessInfo.bankAlias && (
                            <div className="space-y-1">
                                <p className="text-[10px] text-gray-500 font-bold uppercase">Alias</p>
                                <div className="flex gap-2">
                                    <input readOnly value={businessInfo.bankAlias} className="flex-grow bg-black/40 border border-gray-800 rounded p-2 text-white font-mono text-sm outline-none" />
                                    <button 
                                        onClick={() => handleCopy(businessInfo.bankAlias!, 'alias')}
                                        className={`px-4 rounded font-bold text-[10px] transition-all ${copiedField === 'alias' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                                    >
                                        {copiedField === 'alias' ? 'COPIADO' : 'COPIAR'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {businessInfo.bankCbu && (
                            <div className="space-y-1">
                                <p className="text-[10px] text-gray-500 font-bold uppercase">CBU / CVU</p>
                                <div className="flex gap-2">
                                    <input readOnly value={businessInfo.bankCbu} className="flex-grow bg-black/40 border border-gray-800 rounded p-2 text-white font-mono text-[10px] outline-none" />
                                    <button 
                                        onClick={() => handleCopy(businessInfo.bankCbu!, 'cbu')}
                                        className={`px-4 rounded font-bold text-[10px] transition-all ${copiedField === 'cbu' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                                    >
                                        {copiedField === 'cbu' ? 'COPIADO' : 'COPIAR'}
                                    </button>
                                </div>
                            </div>
                        )}
                        
                        {businessInfo.bankName && (
                            <p className="text-[9px] text-center text-gray-500 font-bold uppercase mt-2">
                                Titular: {businessInfo.bankName}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* PUNTOS Y PREMIOS */}
            {(lastPointsEarned || unlockedReward) && !isTableMode && (
                <div className="bg-purple-900/20 border border-purple-500/30 p-4 rounded-xl space-y-2 animate-fadeIn">
                    {lastPointsEarned && (
                        <p className="text-sm font-bold text-purple-300 flex items-center gap-2">
                            <span>✨</span> ¡Sumaste {lastPointsEarned} puntos!
                        </p>
                    )}
                    {unlockedReward && (
                        <p className="text-sm font-black text-green-400 flex items-center gap-2">
                            <span>🎁</span> ¡Premio: {unlockedReward.description}!
                        </p>
                    )}
                </div>
            )}
        </div>

        {/* Footer con el botón de seguimiento */}
        <div className="p-4 bg-gray-900 border-t border-gray-800 flex flex-col gap-3">
            <button
                onClick={onClose}
                className="w-full bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold py-3 rounded-xl transition-all text-sm uppercase tracking-widest border border-brand-primary/50 flex items-center justify-center gap-2"
            >
                <span>🛍️</span> ¿Te olvidaste algo? Seguir Comprando
            </button>

            {isTableMode ? (
                <button
                    onClick={handleGoToRadar}
                    className="w-full bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 rounded-xl transition-all text-sm uppercase tracking-widest shadow-inner border border-gray-600"
                >
                    🤵 Volver al Radar
                </button>
            ) : (
                <button
                    onClick={onClose}
                    className="w-full text-gray-500 font-bold py-2 text-xs uppercase tracking-widest hover:text-white"
                >
                    Ver seguimiento en vivo
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationModal;
