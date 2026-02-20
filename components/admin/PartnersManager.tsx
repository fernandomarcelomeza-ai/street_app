
import React, { useEffect, useState } from 'react';
import { Driver } from '../../types';
import { fetchPendingRegistrations, fetchDrivers, managePartner, deletePartnerFromSheet } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

interface PartnersManagerProps {
    scriptUrl: any; // Updated from string to any to support object config
}

const PartnersManager: React.FC<PartnersManagerProps> = ({ scriptUrl }) => {
    const [pendingDrivers, setPendingDrivers] = useState<Driver[]>([]);
    const [activeDrivers, setActiveDrivers] = useState<Driver[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<string>('');
    const [connectionStatus, setConnectionStatus] = useState<'ok' | 'error' | 'unknown'>('unknown');

    const scriptIdDisplay = typeof scriptUrl === 'string' 
        ? (scriptUrl.length > 10 ? scriptUrl.slice(-6) : scriptUrl) 
        : (scriptUrl ? 'FIREBASE' : 'SIN CONFIG');

    const fetchData = async (isBackground = false) => {
        if (!scriptUrl) {
            setConnectionStatus('error');
            return;
        }
        if (!isBackground) setIsLoading(true);
        
        try {
            const [resPending, resDrivers] = await Promise.all([
                fetchPendingRegistrations(scriptUrl),
                fetchDrivers(scriptUrl)
            ]);
            
            if (resPending.success) {
                setPendingDrivers(resPending.data.drivers || []);
                setConnectionStatus('ok');
            } else {
                setConnectionStatus('error');
                if (!isBackground) {
                    console.warn("Error loading pending:", resPending.message);
                    if (resPending.message?.includes('Acción desconocida')) {
                        alert("⚠️ ERROR: Tu Script de Google es antiguo. Ve a Configuración -> Copiar Código Script -> Actualizar en Google.");
                    }
                }
            }

            if (resDrivers.success) setActiveDrivers(resDrivers.data || []);
            
            setLastUpdate(new Date().toLocaleTimeString());

        } catch (e) {
            console.error("PartnersManager fetch error:", e);
            setConnectionStatus('error');
        } finally {
            if (!isBackground) setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => fetchData(true), 15000);
        return () => clearInterval(interval);
    }, [scriptUrl]);

    const handleAction = async (action: 'approve_registration' | 'reject_registration', id: string) => {
        setIsLoading(true);
        try {
            const data = await managePartner(scriptUrl, action, 'Choferes', id);
            if (data.success) {
                await fetchData();
            } else {
                alert('Error: ' + (data.message || 'Error desconocido'));
            }
        } catch (e) {
            alert('Error de conexión');
        } finally {
            setIsLoading(false);
        }
    };

    const deleteDriver = async (id: string) => {
        if(!confirm('¿Seguro que quieres eliminar a este repartidor?')) return;
        setIsLoading(true);
        try {
             const result = await deletePartnerFromSheet(scriptUrl, 'delete_driver', 'driverId', id);
             if (result.success) {
                 await fetchData();
             } else {
                 alert("No se pudo eliminar. Asegúrate de haber actualizado el Script de Google: " + (result.message || 'Error desconocido'));
             }
        } catch(e) { alert("Error de conexión al eliminar"); }
        setIsLoading(false);
    };

    if (isLoading && pendingDrivers.length === 0 && activeDrivers.length === 0) {
        return <div className="flex justify-center p-10 flex-col items-center gap-2"><LoadingSpinner /><p className="text-gray-400 text-sm">Conectando... ({scriptIdDisplay})</p></div>;
    }

    return (
        <div className="space-y-8 animate-fadeIn pb-20">
            <section>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                    <h3 className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                        🔔 Solicitudes de Repartidores
                        {pendingDrivers.length > 0 && <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full animate-pulse">{pendingDrivers.length}</span>}
                    </h3>
                    <div className="text-right flex gap-2 items-center w-full sm:w-auto justify-between sm:justify-end">
                        <div className="flex flex-col text-right mr-2">
                            {connectionStatus === 'error' && <span className="text-xs text-red-400 font-bold animate-pulse">⚠️ Error Red</span>}
                            {connectionStatus === 'ok' && <span className="text-xs text-green-400 font-bold">● Conectado</span>}
                            <span className={`text-[10px] font-mono ${!scriptUrl ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                                ID: {scriptIdDisplay}
                            </span>
                        </div>
                        <button 
                            onClick={() => fetchData(false)} 
                            disabled={isLoading}
                            className="text-sm text-white hover:text-gray-200 border border-blue-500 bg-blue-600 px-3 py-2 rounded font-bold shadow flex items-center gap-2 disabled:opacity-50 active:scale-95"
                        >
                            {isLoading ? <LoadingSpinner size="sm"/> : '↻ Actualizar'}
                        </button>
                    </div>
                </div>
                
                {pendingDrivers.length > 0 ? (
                    <div className="grid gap-4">
                        {pendingDrivers.map(d => (
                            <div key={d.id} className="bg-gray-800 p-4 rounded-lg border border-yellow-600/50 flex flex-col gap-3">
                                <div>
                                    <p className="font-bold text-white text-lg">{d.name}</p>
                                    <div className="text-sm text-gray-300 flex flex-wrap gap-3">
                                        <span className="bg-black/30 px-2 py-1 rounded">🆔 <span className="font-mono text-yellow-200">{d.plate}</span></span>
                                        <span className="bg-black/30 px-2 py-1 rounded">📱 {d.phone}</span>
                                        <span className="bg-black/30 px-2 py-1 rounded">🔐 PIN: {d.pin}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 w-full">
                                    <button onClick={() => handleAction('approve_registration', d.id)} className="flex-1 bg-green-600 hover:bg-green-500 text-white py-3 rounded text-sm font-bold shadow-lg transition-transform active:scale-95">Aceptar</button>
                                    <button onClick={() => handleAction('reject_registration', d.id)} className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 rounded text-sm font-bold shadow-lg transition-transform active:scale-95">Rechazar</button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-500 italic bg-gray-900/50 p-6 rounded text-center border border-gray-800 text-sm">
                        {connectionStatus === 'error' ? 'Error al cargar solicitudes. Revisa la configuración o tu conexión.' : 'No hay solicitudes nuevas.'}
                    </p>
                )}
            </section>

            <hr className="border-gray-700" />

            <section>
                <h3 className="text-xl font-bold text-white mb-4">Equipo Activo</h3>
                
                <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                    <h4 className="font-bold text-cyan-400 mb-3 flex items-center gap-2">
                        🛵 Motos ({activeDrivers.length})
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {activeDrivers.map(d => (
                            <div key={d.id} className="flex justify-between items-center bg-gray-900 p-2 rounded border border-gray-700">
                                <div>
                                    <p className="text-sm font-bold text-white">{d.name}</p>
                                    <p className="text-[10px] text-gray-400">
                                        {d.plate} • <span className={d.isOnline ? 'text-green-400' : 'text-red-400'}>{d.isOnline ? '🟢 Online' : '🔴 Offline'}</span>
                                    </p>
                                </div>
                                <button onClick={() => deleteDriver(d.id)} className="text-red-500 hover:text-red-400 text-xs bg-black/30 px-2 py-1 rounded">Eliminar</button>
                            </div>
                        ))}
                        {activeDrivers.length === 0 && <p className="text-xs text-gray-500 text-center py-4">Sin motos activas.</p>}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default PartnersManager;
