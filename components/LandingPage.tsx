
import React, { useState, useEffect } from 'react';
import { useAppState } from '../hooks/useAppState';
import { fetchActiveTables } from '../services/googleSheetsService';
import { SheetTableOrder } from '../types';
import LoadingSpinner from './common/LoadingSpinner';

interface LandingPageProps {
    autoOpenRegister?: boolean;
}

const LandingPage: React.FC<LandingPageProps> = ({ autoOpenRegister = false }) => {
  const { state } = useAppState();
  const [activeTables, setActiveTables] = useState<SheetTableOrder[]>([]);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(autoOpenRegister);
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');

  // CONFIGURACIÓN UNIFICADA
  const config = state.business.firebaseConfig || state.business.googleSheetUrl;

  useEffect(() => {
      if (autoOpenRegister) {
          setIsRegisterModalOpen(true);
      }
  }, [autoOpenRegister]);

  const handleNavigate = (path: string) => {
    try {
        window.location.hash = path;
    } catch(e) {
        console.warn("Navigation blocked by sandbox");
    }
  };
  
  const openTableModal = async () => {
    setIsTableModalOpen(true);
    if (config) {
      setIsLoadingTables(true);
      try {
        const tablesFromSheet = await fetchActiveTables(config);
        setActiveTables(tablesFromSheet);
      } catch (error) {
        console.error("Failed to fetch active tables for modal:", error);
        setActiveTables([]); 
      } finally {
        setIsLoadingTables(false);
      }
    }
  };

  const handleTableOrderStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (tableNumber.trim()) {
        let path = `/client/table/${encodeURIComponent(tableNumber.trim())}`;
        if (customerName.trim()) {
            path += `/${encodeURIComponent(customerName.trim())}`;
        }
        handleNavigate(path);
    }
  };

  const handleSelectExistingTable = (tableId: string) => {
    if (tableId === '') {
        setTableNumber('');
        setCustomerName('');
        return;
    }
    const selected = activeTables.find(t => t.id === tableId);
    if (selected) {
        setTableNumber(selected.tableNumber);
        setCustomerName(selected.customerName);
    }
  };

  // Función segura para navegar sin bloqueo
  const safeNavigateToRegister = (type: 'client' | 'driver') => {
      setIsRegisterModalOpen(false);
      if (type === 'client') {
          handleNavigate('/client?mode=login'); 
      } else {
          handleNavigate('/driver?mode=register');
      }
  };


  return (
    <div className="min-h-screen bg-brand-dark flex flex-col justify-center items-center text-center p-4">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
        {state.business.logoUrl && (
          <img 
            src={state.business.logoUrl} 
            alt="Logo del negocio" 
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover border-2 border-gray-700"
          />
        )}
        <h1 className="text-4xl sm:text-5xl font-bold text-brand-primary">
          {state.business.name}
        </h1>
      </div>

      <p className="text-gray-300 mb-8 max-w-xl">
        Tu herramienta de gestión. Configura tu menú o mira la vista pública.
      </p>
      
      <div className="grid gap-6 w-full max-w-sm">
        <button 
          onClick={() => handleNavigate('/client')}
          className="bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-4 px-6 rounded-lg transition-all duration-300 text-xl shadow-lg transform hover:scale-105 flex flex-col items-center justify-center w-full"
        >
          <span>Abrir Cliente</span>
          <span className="text-xs font-normal opacity-80 mt-1">Vista para el público</span>
        </button>
        
        <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => setIsRegisterModalOpen(true)}
              className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-4 rounded-lg transition-all duration-300 shadow-lg transform hover:scale-105 flex flex-col items-center justify-center"
            >
              <span>Registrarse</span>
              <span className="text-[10px] font-normal opacity-80 mt-1">Cliente/Moto</span>
            </button>
            <button 
              onClick={() => handleNavigate('/admin')}
              className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-4 px-4 rounded-lg transition-all duration-300 shadow-lg transform hover:scale-105 flex flex-col items-center justify-center"
            >
              <span>Admin</span>
              <span className="text-[10px] font-normal opacity-80 mt-1">Configuración</span>
            </button>
        </div>
      </div>
      
      {/* SECCIÓN ACCESO STAFF */}
      <div className="mt-12 w-full max-w-sm border-t border-gray-700 pt-6">
          <p className="text-gray-500 text-xs font-bold uppercase mb-3 tracking-widest">Acceso Personal / Staff</p>
          <div className="flex gap-3 justify-center">
              <button 
                  onClick={() => handleNavigate('/waiter')}
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 px-2 rounded-lg border border-gray-600 flex flex-col items-center gap-1 transition-all active:scale-95"
              >
                  <span className="text-2xl">🍽️</span>
                  <span className="text-xs">Camarero</span>
              </button>
              <button 
                  onClick={() => handleNavigate('/driver')}
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 px-2 rounded-lg border border-gray-600 flex flex-col items-center gap-1 transition-all active:scale-95"
              >
                  <span className="text-2xl">🛵</span>
                  <span className="text-xs">Repartidor</span>
              </button>
              <button 
                  onClick={(e) => { e.preventDefault(); openTableModal(); }}
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 px-2 rounded-lg border border-gray-600 flex flex-col items-center gap-1 transition-all active:scale-95"
              >
                  <span className="text-2xl">📱</span>
                  <span className="text-xs">QR Mesa</span>
              </button>
          </div>
      </div>

      <p className="text-xs text-gray-400 mt-16 max-w-sm">
          Consejo: Instala esta página como una aplicación desde el menú de tu navegador para acceder sin conexión.
      </p>
      
      {/* MODAL DE REGISTRO */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4 animate-fadeIn">
            <div className="bg-brand-dark rounded-lg p-6 sm:p-8 w-full max-w-sm relative">
                <button onClick={() => { setIsRegisterModalOpen(false); if(autoOpenRegister) try { window.location.hash=''; } catch(e){} }} className="absolute top-2 right-2 text-gray-400 text-3xl">&times;</button>
                <h2 className="text-xl font-bold text-white mb-6 text-center">¿Cómo quieres registrarte?</h2>
                <div className="flex flex-col gap-4">
                    <button 
                        onClick={() => safeNavigateToRegister('client')} 
                        className="bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-4 px-6 rounded-lg text-center shadow-lg transform active:scale-95 transition-all"
                    >
                        Soy un Cliente (Guerrero)
                    </button>
                    <button 
                        onClick={() => safeNavigateToRegister('driver')} 
                        className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-4 px-6 rounded-lg text-center shadow-lg transform active:scale-95 transition-all"
                    >
                        Soy un Repartidor (Moto)
                    </button>
                </div>
            </div>
        </div>
      )}

      {isTableModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4 animate-fadeIn">
            <div className="bg-brand-dark rounded-lg p-6 sm:p-8 w-full max-w-sm">
                <h2 className="text-xl font-bold text-white mb-4">Iniciar Pedido en Mesa</h2>
                <form onSubmit={handleTableOrderStart} className="space-y-4">
                    {isLoadingTables ? (
                        <div className="flex justify-center p-4"><LoadingSpinner /></div>
                    ) : (
                      activeTables.length > 0 && (
                          <div>
                               <label htmlFor="existingTable" className="block text-sm font-medium text-gray-300">Agregar a una Mesa Abierta</label>
                               <select id="existingTable" onChange={(e) => handleSelectExistingTable(e.target.value)} className="w-full bg-brand-card rounded border border-gray-600 p-2 mt-1 text-white">
                                  <option value="">-- O Abrir una Mesa Nueva --</option>
                                  {activeTables.map(table => (
                                      <option key={table.id} value={table.id}>
                                          Mesa: {table.tableNumber} {table.customerName ? `(${table.customerName})` : ''}
                                      </option>
                                  ))}
                               </select>
                          </div>
                      )
                    )}
                    <div>
                        <label htmlFor="tableNumber" className="block text-sm font-medium text-gray-300">Número de Mesa Nueva</label>
                        <input type="text" id="tableNumber" value={tableNumber} onChange={e => setTableNumber(e.target.value)} className="w-full bg-brand-card rounded border border-gray-600 p-2 mt-1 text-white" required />
                    </div>
                    <div>
                        <label htmlFor="customerName" className="block text-sm font-medium text-gray-300">Tu Nombre (Opcional)</label>
                        <input type="text" id="customerName" value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full bg-brand-card rounded border border-gray-600 p-2 mt-1 text-white" />
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setIsTableModalOpen(false)} className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg">Cancelar</button>
                        <button type="submit" className="bg-brand-primary text-brand-dark hover:bg-brand-secondary font-bold px-4 py-2 rounded-lg">Empezar</button>
                    </div>
                </form>
            </div>
        </div>
    )}
    </div>
  );
};

export default LandingPage;
