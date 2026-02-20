
import React, { useState } from 'react';
import { BusinessInfo, AppState } from '../../types';
import { uploadToImgBB } from '../../services/imgbbService';
import LoadingSpinner from '../common/LoadingSpinner';
import { testFirebaseConnection, initializeFirestoreStructure } from '../../services/firebaseService';
import { INITIAL_STATE } from '../../data/initialState';

interface BusinessConfigProps {
    business: BusinessInfo;
    onUpdate: (data: Partial<BusinessInfo>) => void;
    onSaveToCloud: () => void;
    isSaving: boolean;
    onGoToCatalog?: () => void;
    fullState?: AppState; // NEW: Receives full application state for correct seeding
}

const BusinessConfig: React.FC<BusinessConfigProps> = ({ business, onUpdate, onSaveToCloud, isSaving, onGoToCatalog, fullState }) => {
    const [isUploading, setIsUploading] = useState(false);
    
    // Safely initialize firebaseJson state
    const [firebaseJson, setFirebaseJson] = useState(() => {
        try {
            return business.firebaseConfig ? JSON.stringify(business.firebaseConfig, null, 2) : '';
        } catch (e) {
            console.warn("Could not stringify firebaseConfig, it might be circular:", e);
            return '{}';
        }
    });
    
    const [testStatus, setTestStatus] = useState<string>('');
    const [seedingStatus, setSeedingStatus] = useState<string>('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        onUpdate({ [name]: type === 'number' ? parseFloat(value) : value });
    };

    const handleFirebaseConfigChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setFirebaseJson(e.target.value);
        try {
            const config = JSON.parse(e.target.value);
            onUpdate({ firebaseConfig: config });
        } catch (error) {
            // No actualizamos el estado global si el JSON es inválido aún
        }
    };

    const handleTestDb = async () => {
        if (!business.firebaseConfig) {
            setTestStatus('⚠️ Pega primero la configuración JSON.');
            return;
        }
        setTestStatus('⏳ Probando conexión con Firebase...');
        const result = await testFirebaseConnection(business.firebaseConfig);
        setTestStatus(result.message);
    };

    const handleSeedDb = async () => {
        if (!business.firebaseConfig) {
            setSeedingStatus('⚠️ Pega primero la configuración JSON.');
            return;
        }
        if (!confirm('⚠️ ¿Crear estructura de base de datos? Esto subirá TODOS tus productos, configuraciones y banners actuales a Firebase.')) return;
        
        setSeedingStatus('⏳ Creando colecciones y subiendo datos...');
        
        // Use fullState if available, otherwise fallback to INITIAL_STATE (factory reset)
        // This ensures user's local data is pushed to the cloud.
        const stateToSeed = fullState || INITIAL_STATE;
        
        const result = await initializeFirestoreStructure(business.firebaseConfig, stateToSeed);
        setSeedingStatus(result.message);
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIsUploading(true);
            try {
                const url = await uploadToImgBB(file);
                onUpdate({ logoUrl: url });
            } catch (error) {
                alert("Error al subir imagen: " + error);
            } finally {
                setIsUploading(false);
            }
        }
    };

    const handleResetLocalStorage = () => {
        if (confirm("⚠️ ADVERTENCIA: Esto borrará la sesión actual. ¿Continuar?")) {
            localStorage.clear();
            window.location.href = '/';
        }
    };

    const updateHours = (turn: 'hours1' | 'hours2', field: 'open' | 'close' | 'enabled', value: any) => {
        onUpdate({
            [turn]: { ...business[turn], [field]: value }
        });
    };

    return (
        <div className="space-y-6 pb-28 animate-fadeIn max-w-4xl mx-auto">
            
            {/* 🏢 SECCIÓN: IDENTIDAD VISUAL */}
            <section className="bg-gray-800 p-6 rounded-[2rem] border border-gray-700 shadow-xl">
                <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3 uppercase tracking-tighter italic">
                    <span className="bg-brand-primary p-2 rounded-xl text-white">🏪</span> 
                    Identidad del Negocio
                </h3>
                <div className="flex flex-col md:flex-row gap-8 items-center">
                    <div className="flex-shrink-0 flex flex-col items-center gap-4">
                        <div className="w-32 h-32 rounded-full bg-black border-4 border-gray-700 overflow-hidden relative shadow-2xl group">
                            {business.logoUrl ? (
                                <img src={business.logoUrl} alt="Logo" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-5xl">🍔</div>
                            )}
                            {isUploading && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                                    <LoadingSpinner size="sm"/>
                                </div>
                            )}
                        </div>
                        <label className="cursor-pointer bg-gray-700 hover:bg-gray-600 text-white text-[10px] font-black py-2.5 px-6 rounded-full transition-all uppercase tracking-widest shadow-lg">
                            Cambiar Logo
                            <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={isUploading} />
                        </label>
                    </div>
                    <div className="flex-grow w-full space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Nombre del Local</label>
                                <input name="name" value={business.name} onChange={handleChange} className="w-full bg-gray-900 border border-gray-700 rounded-2xl p-4 text-white font-bold focus:border-brand-primary outline-none transition-all shadow-inner" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">WhatsApp Oficial</label>
                                <input name="whatsapp" value={business.whatsapp} onChange={handleChange} className="w-full bg-gray-900 border border-gray-700 rounded-2xl p-4 text-white font-mono focus:border-brand-primary outline-none transition-all shadow-inner" placeholder="54911..." />
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">PIN Maestro (Acceso Admin)</label>
                            <input type="password" name="adminPin" value={business.adminPin} onChange={handleChange} className="w-full bg-gray-900 border border-gray-700 rounded-2xl p-4 text-white font-mono tracking-[0.5em] text-center focus:border-brand-primary outline-none shadow-inner" />
                        </div>
                    </div>
                </div>
            </section>

            {/* 🕒 SECCIÓN: OPERACIÓN Y HORARIOS */}
            <section className="bg-gray-800 p-6 rounded-[2rem] border border-gray-700 shadow-xl">
                <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3 uppercase tracking-tighter italic">
                    <span className="bg-orange-500 p-2 rounded-xl text-white">🕒</span> 
                    Operación y Horarios
                </h3>
                
                <div className="mb-8">
                    <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3">Estado Maestro del Local</label>
                    <div className="grid grid-cols-3 gap-2 bg-gray-900 p-1.5 rounded-2xl border border-gray-700">
                        <button 
                            onClick={() => onUpdate({ manualOverride: 'auto' })}
                            className={`py-3 rounded-xl text-xs font-black uppercase transition-all ${business.manualOverride === 'auto' ? 'bg-blue-600 text-white shadow-lg scale-105' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Horario Auto
                        </button>
                        <button 
                            onClick={() => onUpdate({ manualOverride: 'open' })}
                            className={`py-3 rounded-xl text-xs font-black uppercase transition-all ${business.manualOverride === 'open' ? 'bg-green-600 text-white shadow-lg scale-105' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Forzar Abierto
                        </button>
                        <button 
                            onClick={() => onUpdate({ manualOverride: 'closed' })}
                            className={`py-3 rounded-xl text-xs font-black uppercase transition-all ${business.manualOverride === 'closed' ? 'bg-red-600 text-white shadow-lg scale-105' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Forzar Cerrado
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={`p-5 rounded-3xl border ${business.hours1.enabled ? 'bg-gray-900 border-orange-500/30' : 'bg-gray-900/30 border-gray-800 opacity-40'}`}>
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-xs font-black text-white uppercase italic">Primer Turno</span>
                            <input type="checkbox" checked={business.hours1.enabled} onChange={e => updateHours('hours1', 'enabled', e.target.checked)} className="w-6 h-6 rounded-lg text-orange-500" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <input type="time" value={business.hours1.open} onChange={e => updateHours('hours1', 'open', e.target.value)} className="bg-gray-800 rounded-xl p-3 text-white border border-gray-700 font-bold" />
                            <input type="time" value={business.hours1.close} onChange={e => updateHours('hours1', 'close', e.target.value)} className="bg-gray-800 rounded-xl p-3 text-white border border-gray-700 font-bold" />
                        </div>
                    </div>
                    <div className={`p-5 rounded-3xl border ${business.hours2.enabled ? 'bg-gray-900 border-purple-500/30' : 'bg-gray-900/30 border-gray-800 opacity-40'}`}>
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-xs font-black text-white uppercase italic">Segundo Turno</span>
                            <input type="checkbox" checked={business.hours2.enabled} onChange={e => updateHours('hours2', 'enabled', e.target.checked)} className="w-6 h-6 rounded-lg text-purple-500" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <input type="time" value={business.hours2.open} onChange={e => updateHours('hours2', 'open', e.target.value)} className="bg-gray-800 rounded-xl p-3 text-white border border-gray-700 font-bold" />
                            <input type="time" value={business.hours2.close} onChange={e => updateHours('hours2', 'close', e.target.value)} className="bg-gray-800 rounded-xl p-3 text-white border border-gray-700 font-bold" />
                        </div>
                    </div>
                </div>
            </section>

            {/* 🛵 SECCIÓN: LOGÍSTICA Y COBROS */}
            <section className="bg-gray-800 p-6 rounded-[2rem] border border-gray-700 shadow-xl">
                <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3 uppercase tracking-tighter italic">
                    <span className="bg-green-600 p-2 rounded-xl text-white">🛵</span> 
                    Envíos y Cobranzas
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-gray-900 p-6 rounded-3xl border border-gray-700">
                        <div className="flex justify-between items-center mb-5">
                            <label className="text-sm font-black text-white uppercase italic">Habilitar Delivery</label>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={business.deliveryEnabled} onChange={e => onUpdate({ deliveryEnabled: e.target.checked })} />
                                <div className="w-12 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                            </label>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[9px] font-black text-gray-600 uppercase mb-1">Costo de Envío</label>
                                <input type="number" name="deliveryFee" value={business.deliveryFee} onChange={handleChange} className="w-full bg-gray-800 rounded-2xl p-4 text-white font-black text-lg border border-gray-700" />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-gray-600 uppercase mb-1">Envío Gratis desde</label>
                                <input type="number" name="freeShippingThreshold" value={business.freeShippingThreshold} onChange={handleChange} className="w-full bg-gray-800 rounded-2xl p-4 text-white font-black text-lg border border-gray-700" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-900 p-6 rounded-3xl border border-gray-700 space-y-4">
                        <label className="text-sm font-black text-white uppercase italic block border-b border-gray-800 pb-2">Información para Transferencias</label>
                        <input name="bankAlias" value={business.bankAlias || ''} onChange={handleChange} className="w-full bg-gray-800 rounded-xl p-4 text-white text-xs font-bold border border-gray-700" placeholder="Alias de Billetera (Ej: mi.negocio.mp)" />
                        <input name="bankCbu" value={business.bankCbu || ''} onChange={handleChange} className="w-full bg-gray-800 rounded-xl p-4 text-white text-[10px] font-mono border border-gray-700" placeholder="CBU / CVU (22 dígitos)" />
                        <input name="bankName" value={business.bankName || ''} onChange={handleChange} className="w-full bg-gray-800 rounded-xl p-4 text-white text-xs border border-gray-700" placeholder="Nombre de la Entidad" />
                    </div>
                </div>
            </section>

            {/* 🔌 SECCIÓN: CONEXIÓN FIREBASE */}
            <section className="bg-gray-800 p-6 rounded-[2rem] border border-orange-600/30 shadow-xl overflow-hidden relative">
                <h3 className="text-xl font-black text-orange-500 mb-6 flex items-center gap-3 uppercase tracking-tighter italic">
                    🔥 Motor de Base de Datos (Firebase)
                </h3>
                <div className="space-y-4 relative z-10">
                    <div className="bg-black/40 p-5 rounded-3xl border border-orange-900/50">
                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Configuración JSON</label>
                        <p className="text-[10px] text-gray-400 mb-2">Pega aquí el objeto de configuración que te da la consola de Firebase.</p>
                        <textarea 
                            value={firebaseJson} 
                            onChange={handleFirebaseConfigChange} 
                            className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-orange-400 font-mono text-[10px] h-40 focus:ring-0 focus:border-orange-500 outline-none" 
                            placeholder='{"apiKey": "AIza...", "authDomain": "..."}' 
                        />
                    </div>
                    
                    {/* BOTONES DE CONFIGURACIÓN */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <button 
                            onClick={handleTestDb} 
                            className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl text-xs uppercase tracking-widest shadow-lg border border-gray-500 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <span>🧪</span> PROBAR CONEXIÓN
                        </button>
                        <button 
                            onClick={handleSeedDb} 
                            className="bg-blue-700 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-xl text-xs uppercase tracking-widest shadow-lg border border-blue-500 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <span>🏗️</span> MIGRAR DATOS A BD
                        </button>
                    </div>
                    
                    {testStatus && <p className="text-[10px] font-mono font-bold text-center animate-pulse text-yellow-300 bg-black/50 p-2 rounded-lg border border-yellow-900">{testStatus}</p>}
                    {seedingStatus && <p className="text-[10px] font-mono font-bold text-center animate-pulse text-cyan-300 bg-black/50 p-2 rounded-lg border border-cyan-900">{seedingStatus}</p>}

                    {onGoToCatalog && (
                        <div className="flex justify-end mt-2">
                            <button onClick={onGoToCatalog} className="text-[10px] font-black uppercase tracking-widest bg-gray-700 px-4 py-2 rounded-xl text-white hover:bg-gray-600 transition-all">
                                🍕 Ir al Catálogo de Productos
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {/* 🛠️ SECCIÓN: MANTENIMIENTO TÉCNICO DE DESARROLLO */}
            <section className="bg-gray-800 p-6 rounded-[2rem] border border-red-900/30 shadow-xl">
                <h3 className="text-xl font-black text-red-500 mb-6 flex items-center gap-3 uppercase tracking-tighter italic">
                    🛠️ Mantenimiento y Auditoría
                </h3>
                <div className="p-6 bg-gray-900/50 rounded-3xl border border-gray-700 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="text-center md:text-left">
                        <p className="text-white font-black text-sm uppercase">Purgar Memoria Local (Cache)</p>
                        <p className="text-[10px] text-gray-500 uppercase font-black mt-1 leading-relaxed">Úsalo si la app no actualiza correctamente.</p>
                    </div>
                    <button 
                        onClick={handleResetLocalStorage} 
                        className="w-full md:w-auto bg-red-900/20 hover:bg-red-600 border border-red-600 text-red-500 hover:text-white text-[10px] font-black py-4 px-10 rounded-2xl shadow-xl transition-all uppercase tracking-widest whitespace-nowrap active:scale-95 flex items-center justify-center gap-2"
                    >
                        <span>🧨</span> REINICIAR APP COMPLETA
                    </button>
                </div>
            </section>

            {/* BOTÓN FLOTANTE DE GUARDADO GLOBAL */}
            <div className="fixed bottom-6 left-0 w-full px-4 z-40">
                <button 
                    onClick={onSaveToCloud} 
                    disabled={isSaving} 
                    className="max-w-4xl mx-auto w-full bg-green-600 hover:bg-green-500 text-white font-black py-5 rounded-[2rem] shadow-[0_15px_40px_rgba(34,197,94,0.4)] flex items-center justify-center gap-3 transform transition-all active:scale-95 text-xl uppercase tracking-tighter italic border-b-4 border-green-800 active:border-b-0"
                >
                    {isSaving ? <LoadingSpinner size="sm"/> : '💾'}
                    {isSaving ? 'GUARDANDO EN FIREBASE...' : 'ACTUALIZAR CONFIGURACIÓN GLOBAL'}
                </button>
            </div>
        </div>
    );
};

export default BusinessConfig;
