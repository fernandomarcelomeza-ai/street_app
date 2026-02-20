
import React, { useState } from 'react';

interface PaymentModalProps {
    onClose: () => void;
    alias: string;
    cbu?: string;
    bankName?: string;
    total: number;
    whatsappNumber: string;
    onSendProof: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ onClose, alias, cbu, bankName, total, onSendProof }) => {
    const [copied, setCopied] = useState<'alias' | 'cbu' | null>(null);

    const handleCopy = (text: string, type: 'alias' | 'cbu') => {
        navigator.clipboard.writeText(text);
        setCopied(type);
        if (navigator.vibrate) navigator.vibrate(50);
        setTimeout(() => setCopied(null), 2000);
    };

    return (
        <div className="fixed inset-0 bg-brand-dark/95 flex justify-center items-center z-50 p-4 animate-fadeIn backdrop-blur-sm">
            <div className="bg-brand-card rounded-2xl p-6 w-full max-w-sm border-2 border-brand-primary shadow-[0_0_50px_rgba(234,0,41,0.2)] relative">
                
                <div className="text-center mb-6">
                    <div className="bg-brand-primary/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 border border-brand-primary">
                        <span className="text-3xl">🏦</span>
                    </div>
                    <h2 className="text-xl font-black text-white uppercase tracking-tighter">Pasos para el Pago</h2>
                    <p className="text-xs text-gray-400 mt-1">Realiza la transferencia y luego envía el mensaje.</p>
                    <p className="text-3xl font-black text-brand-primary mt-2">${total.toFixed(2)}</p>
                </div>

                <div className="space-y-3 mb-6">
                    <div className="bg-gray-900 p-4 rounded-xl border border-gray-700 relative group overflow-hidden">
                        <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Alias del Local</p>
                        <div className="flex items-center justify-between">
                            <p className="text-lg text-white font-mono font-bold select-all truncate mr-2">{alias}</p>
                            <button onClick={() => handleCopy(alias, 'alias')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${copied === 'alias' ? 'bg-green-600 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}`}>
                                {copied === 'alias' ? 'COPIADO' : 'COPIAR'}
                            </button>
                        </div>
                    </div>

                    {cbu && (
                        <div className="bg-gray-900 p-4 rounded-xl border border-gray-700 relative group overflow-hidden">
                            <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">CBU / CVU</p>
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-gray-300 font-mono select-all truncate mr-2">{cbu}</p>
                                <button onClick={() => handleCopy(cbu, 'cbu')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${copied === 'cbu' ? 'bg-green-600 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}`}>
                                    {copied === 'cbu' ? 'COPIADO' : 'COPIAR'}
                                </button>
                            </div>
                        </div>
                    )}
                    
                    {bankName && <p className="text-[10px] text-gray-500 text-right font-bold italic">{bankName}</p>}
                </div>

                <div className="space-y-3">
                    <button 
                        onClick={onSendProof}
                        className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 transition-all transform active:scale-95 animate-pulse"
                    >
                        <span className="text-xl">📲</span> ABRIR WHATSAPP Y PEDIR
                    </button>
                    
                    <p className="text-[10px] text-gray-500 text-center px-4">
                        Toca el botón verde después de copiar los datos para que recibamos tu pedido y el comprobante.
                    </p>
                </div>

                <button onClick={onClose} className="w-full mt-4 bg-transparent text-gray-600 font-bold py-2 text-xs uppercase tracking-widest hover:text-gray-400">
                    Cerrar (Volver al Menú)
                </button>
            </div>
        </div>
    );
};

export default PaymentModal;
