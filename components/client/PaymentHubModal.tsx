
import React, { useState } from 'react';

interface PaymentHubModalProps {
    onClose: () => void;
    totalAmount: number;
    businessAlias: string;
}

type PaymentApp = {
    id: string;
    name: string;
    color: string;
    textColor: string;
    icon: string;
    scheme: string; // El protocolo para abrir la app (ej: mercadopago://)
};

const BANK_APPS: PaymentApp[] = [
    { id: 'mp', name: 'Mercado Pago', color: 'bg-[#009EE3]', textColor: 'text-white', icon: '🤝', scheme: 'mercadopago://home' },
    { id: 'uala', name: 'Ualá', color: 'bg-[#ff334b]', textColor: 'text-white', icon: '💳', scheme: 'uala://' },
    { id: 'modo', name: 'MODO', color: 'bg-[#24A868]', textColor: 'text-white', icon: '🏦', scheme: 'modo://pay' },
    { id: 'santander', name: 'Santander', color: 'bg-[#EC0000]', textColor: 'text-white', icon: 'S', scheme: 'santander://' },
    { id: 'galicia', name: 'Galicia', color: 'bg-[#FA6400]', textColor: 'text-white', icon: 'G', scheme: 'bancogalicia://' },
    { id: 'bbva', name: 'BBVA', color: 'bg-[#004481]', textColor: 'text-white', icon: 'B', scheme: 'bbva://' },
    { id: 'brubank', name: 'Brubank', color: 'bg-[#6F36FF]', textColor: 'text-white', icon: '🟣', scheme: 'brubank://' },
    { id: 'lemon', name: 'Lemon', color: 'bg-[#04D939]', textColor: 'text-black', icon: '🍋', scheme: 'lemoncash://' },
    { id: 'macro', name: 'Macro', color: 'bg-[#00315C]', textColor: 'text-white', icon: 'M', scheme: 'macro://' },
];

const PaymentHubModal: React.FC<PaymentHubModalProps> = ({ onClose, totalAmount, businessAlias }) => {
    // FASES: selector (elegir banco) -> action (copiar alias y abrir) -> confirmation (ya pagué)
    const [step, setStep] = useState<'selector' | 'action' | 'confirmation'>('selector');
    const [selectedApp, setSelectedApp] = useState<PaymentApp | null>(null);
    const [savePreference, setSavePreference] = useState(true);
    const [isCopied, setIsCopied] = useState(false);

    const handleSelectApp = (app: PaymentApp) => {
        setSelectedApp(app);
        setStep('action');
    };

    const handleCopyAlias = () => {
        navigator.clipboard.writeText(businessAlias);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleOpenApp = () => {
        if (selectedApp) {
            // 1. Abrimos la app externa
            window.location.href = selectedApp.scheme;
            
            // 2. Inmediatamente cambiamos la pantalla a "Confirmación"
            // Para que cuando el usuario vuelva, vea la pregunta "¿Ya pagaste?"
            setStep('confirmation');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col justify-end sm:justify-center animate-fadeIn">
            
            {/* AREA DE CONTENIDO */}
            <div className="bg-gray-900 w-full sm:max-w-md sm:mx-auto sm:rounded-xl border-t sm:border border-gray-700 shadow-2xl h-[90vh] sm:h-auto flex flex-col transition-all duration-300">
                
                {/* HEADER */}
                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                    <div>
                        <h2 className="text-white font-bold text-lg leading-none">
                            {step === 'selector' ? '¿Cómo vas a pagar?' : step === 'confirmation' ? 'Confirmando Pago' : 'Completar Pago'}
                        </h2>
                        {step !== 'confirmation' && (
                            <p className="text-xs text-gray-400 mt-1">Total a transferir: <span className="text-green-400 font-bold text-base">${totalAmount.toFixed(2)}</span></p>
                        )}
                    </div>
                    <button onClick={onClose} className="bg-gray-800 p-2 rounded-full text-gray-400 hover:text-white">
                        ✕
                    </button>
                </div>

                {/* CONTENIDO DINÁMICO */}
                <div className="flex-grow overflow-y-auto p-4 relative">
                    
                    {/* PASO 1: SELECTOR DE BANCO */}
                    {step === 'selector' && (
                        <div className="space-y-4 animate-fadeIn">
                            <input 
                                type="text" 
                                placeholder="🔍 Buscar banco o billetera..." 
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:border-brand-primary outline-none"
                            />

                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Más Usados</p>
                            
                            <div className="grid grid-cols-3 gap-3">
                                {BANK_APPS.map(app => (
                                    <button 
                                        key={app.id}
                                        onClick={() => handleSelectApp(app)}
                                        className="flex flex-col items-center gap-2 p-3 bg-gray-800 rounded-xl hover:bg-gray-700 transition-all border border-transparent hover:border-gray-600 active:scale-95"
                                    >
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-lg ${app.color} ${app.textColor}`}>
                                            {app.icon}
                                        </div>
                                        <span className="text-xs text-gray-300 font-medium">{app.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* PASO 2: ACCIÓN (COPIAR Y ABRIR) */}
                    {step === 'action' && selectedApp && (
                        <div className="flex flex-col items-center justify-center h-full space-y-6 animate-fadeIn">
                            
                            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(0,0,0,0.5)] ${selectedApp.color} ${selectedApp.textColor}`}>
                                {selectedApp.icon}
                            </div>
                            
                            <div className="text-center w-full">
                                <h3 className="text-xl font-bold text-white mb-1">Pagar con {selectedApp.name}</h3>
                                <div className="flex items-center justify-center gap-2 mb-4">
                                    <input 
                                        type="checkbox" 
                                        checked={savePreference} 
                                        onChange={(e) => setSavePreference(e.target.checked)} 
                                        className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-brand-primary"
                                    />
                                    <span className="text-xs text-gray-400">Recordar esta app para la próxima</span>
                                </div>

                                {/* TARJETA DE DATOS (ALIAS) */}
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 w-full mb-6 relative overflow-hidden group">
                                    <p className="text-[10px] text-gray-500 uppercase font-bold text-left mb-1">Alias a transferir</p>
                                    <div className="flex justify-between items-center">
                                        <p className="text-xl font-mono text-white tracking-wider font-bold">{businessAlias}</p>
                                        <button 
                                            onClick={handleCopyAlias}
                                            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${isCopied ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-300'}`}
                                        >
                                            {isCopied ? 'COPIADO' : 'COPIAR'}
                                        </button>
                                    </div>
                                    {isCopied && <div className="absolute bottom-0 left-0 h-1 bg-green-500 transition-all duration-1000 w-full animate-slideRight"></div>}
                                </div>

                                {/* BOTÓN DE ACCIÓN PRINCIPAL (DEEP LINK) */}
                                <button 
                                    onClick={handleOpenApp}
                                    className={`w-full py-4 rounded-xl font-black text-lg shadow-xl mb-3 flex items-center justify-center gap-2 transform active:scale-95 transition-all ${selectedApp.color} ${selectedApp.textColor}`}
                                >
                                    <span>ABRIR {selectedApp.name.toUpperCase()} ↗️</span>
                                </button>

                                <button 
                                    onClick={() => setStep('selector')}
                                    className="text-sm text-gray-500 hover:text-white underline"
                                >
                                    Elegir otra app
                                </button>
                            </div>
                        </div>
                    )}

                    {/* PASO 3: CONFIRMACIÓN (EL REGRESO) */}
                    {step === 'confirmation' && selectedApp && (
                        <div className="flex flex-col items-center justify-center h-full space-y-6 animate-fadeIn">
                            <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center text-5xl mb-2 animate-bounce">
                                🧾
                            </div>
                            
                            <div className="text-center w-full">
                                <h3 className="text-2xl font-black text-white mb-2 uppercase">¿Ya realizaste el envío?</h3>
                                <p className="text-gray-400 text-sm mb-8 px-6">
                                    Si ya completaste la transferencia en <b>{selectedApp.name}</b>, confirma aquí para avisar al local.
                                </p>

                                <button 
                                    onClick={onClose}
                                    className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-5 rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.4)] transform active:scale-95 transition-all text-lg flex flex-col items-center leading-tight mb-4"
                                >
                                    <span>SÍ, CONFIRMAR PEDIDO</span>
                                </button>

                                <button 
                                    onClick={() => setStep('action')}
                                    className="text-gray-500 text-sm font-bold hover:text-white py-2 px-4"
                                >
                                    No pude pagar / Volver atrás
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* FOOTER (Solo visible en pasos previos a confirmación, para dar salida alternativa) */}
                {step === 'selector' && (
                    <div className="p-4 border-t border-gray-800 bg-gray-900 safe-area-pb">
                        <button 
                            onClick={onClose}
                            className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold py-3 rounded-lg border border-gray-600"
                        >
                            Pagar en Efectivo / Otro
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PaymentHubModal;
