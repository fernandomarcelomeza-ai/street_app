
import React, { useState } from 'react';
import { useAppState } from '../../hooks/useAppState';
import TableRadar from '../admin/TableRadar';
import WarriorPOS from '../admin/WarriorPOS';
import { fetchActiveTables } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

const WaiterDashboard: React.FC = () => {
    const { state } = useAppState();
    const [activeTab, setActiveTab] = useState<'tables' | 'pos'>('tables');
    
    // Estados para "Abrir Mesa" (lógica traída de LandingPage)
    const [isTableModalOpen, setIsTableModalOpen] = useState(false);
    const [tableNumber, setTableNumber] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [activeTablesList, setActiveTablesList] = useState<any[]>([]);
    const [isLoadingTables, setIsLoadingTables] = useState(false);

    // CONFIGURACIÓN UNIFICADA
    const config = state.business.firebaseConfig || state.business.googleSheetUrl;

    const handleOpenTableModal = async () => {
        setIsTableModalOpen(true);
        // Reseteamos campos
        setTableNumber('');
        setCustomerName('');
        
        if (config) {
            setIsLoadingTables(true);
            try {
                const tablesFromSheet = await fetchActiveTables(config);
                setActiveTablesList(tablesFromSheet);
            } catch (error) {
                console.error("Failed to fetch active tables:", error);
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
            window.location.hash = path;
        }
    };

    const handleSelectExistingTable = (tableId: string) => {
        if (tableId === '') {
            setTableNumber('');
            setCustomerName('');
            return;
        }
        const selected = activeTablesList.find(t => t.id === tableId);
        if (selected) {
            setTableNumber(selected.tableNumber);
            setCustomerName(selected.customerName);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 pb-20 flex flex-col relative">
            {/* HEADER */}
            <header className="bg-gray-800 p-4 border-b border-gray-700 shadow-md sticky top-0 z-20 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="bg-gray-700 p-2 rounded-full">
                        <span className="text-2xl">🤵</span>
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-white leading-tight">Panel Camarero</h1>
                        <p className="text-xs text-gray-400">{state.business.name}</p>
                    </div>
                </div>
                <button 
                    onClick={() => window.location.hash = ''} 
                    className="text-gray-400 hover:text-white text-xs bg-gray-700 px-3 py-1 rounded"
                >
                    Salir
                </button>
            </header>

            {/* CONTENT */}
            <main className="flex-grow p-4 overflow-y-auto pb-32">
                {activeTab === 'tables' && (
                    <div className="space-y-6 animate-fadeIn">
                        {/* Pasamos config en lugar de scriptUrl */}
                        <TableRadar config={config} />
                        
                        <div className="text-center text-gray-500 text-xs mt-4">
                            Usa el botón flotante rojo para abrir una nueva mesa ↘️
                        </div>
                    </div>
                )}

                {activeTab === 'pos' && (
                    <div className="animate-fadeIn flex justify-center">
                        <div className="w-full max-w-md">
                            <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 mb-6 text-center">
                                <h2 className="text-xl font-bold text-white">Caja Rápida</h2>
                                <p className="text-xs text-gray-400">Venta de mostrador y canje de puntos.</p>
                            </div>
                            <WarriorPOS 
                                scriptUrl={config} 
                                rewards={state.business.loyaltyProgram.rewards}
                                tiers={state.business.loyaltyProgram.tiers}
                            />
                        </div>
                    </div>
                )}
            </main>

            {/* BOTÓN FLOTANTE "ABRIR MESA" (Solo visible en tab Mesas) */}
            {activeTab === 'tables' && (
                <div className="fixed bottom-24 right-4 z-40">
                    <button 
                        onClick={handleOpenTableModal}
                        className="bg-brand-primary hover:bg-brand-secondary text-white font-black py-4 px-6 rounded-full shadow-[0_10px_30px_rgba(234,0,41,0.5)] flex items-center gap-3 transform active:scale-95 transition-all border-4 border-gray-900 animate-bounce-slow"
                    >
                        <span className="text-3xl leading-none">+</span> 
                        <span className="text-lg uppercase tracking-wider">Mesa</span>
                    </button>
                </div>
            )}

            {/* BOTTOM NAVIGATION */}
            <nav className="fixed bottom-0 left-0 w-full bg-gray-800 border-t border-gray-700 z-30 pb-safe shadow-2xl">
                <div className="flex justify-around items-center h-20">
                    <button 
                        onClick={() => setActiveTab('tables')}
                        className={`flex flex-col items-center justify-center w-full h-full transition-colors ${activeTab === 'tables' ? 'text-brand-primary bg-gray-700/50 border-t-4 border-brand-primary' : 'text-gray-400 hover:text-white border-t-4 border-transparent'}`}
                    >
                        <span className="text-3xl mb-1">🍽️</span>
                        <span className="text-[10px] font-bold uppercase tracking-widest">Mesas</span>
                    </button>
                    
                    <div className="w-px h-8 bg-gray-600"></div>

                    <button 
                        onClick={() => setActiveTab('pos')}
                        className={`flex flex-col items-center justify-center w-full h-full transition-colors ${activeTab === 'pos' ? 'text-brand-primary bg-gray-700/50 border-t-4 border-brand-primary' : 'text-gray-400 hover:text-white border-t-4 border-transparent'}`}
                    >
                        <span className="text-3xl mb-1">🏪</span>
                        <span className="text-[10px] font-bold uppercase tracking-widest">Caja Rápida</span>
                    </button>
                </div>
            </nav>

            {/* MODAL ABRIR MESA */}
            {isTableModalOpen && (
                <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-50 p-4 animate-fadeIn backdrop-blur-sm">
                    <div className="bg-brand-card rounded-2xl p-6 w-full max-w-sm border border-gray-600 shadow-2xl relative">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Nueva Mesa</h2>
                            <button onClick={() => setIsTableModalOpen(false)} className="bg-gray-700 hover:bg-gray-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold transition-colors">&times;</button>
                        </div>
                        
                        <form onSubmit={handleTableOrderStart} className="space-y-5">
                            {isLoadingTables ? (
                                <div className="flex justify-center p-4 bg-gray-800 rounded-lg"><LoadingSpinner /></div>
                            ) : (
                                activeTablesList.length > 0 && (
                                    <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                                        <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">Sumar a Mesa Existente</label>
                                        <select onChange={(e) => handleSelectExistingTable(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white font-bold focus:border-brand-primary outline-none">
                                            <option value="">-- Seleccionar --</option>
                                            {activeTablesList.map(t => (
                                                <option key={t.id} value={t.id}>Mesa {t.tableNumber} ({t.customerName})</option>
                                            ))}
                                        </select>
                                    </div>
                                )
                            )}

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">Número de Mesa</label>
                                <input 
                                    type="number" 
                                    value={tableNumber} 
                                    onChange={e => setTableNumber(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-600 rounded-xl p-4 text-white text-3xl font-black text-center focus:border-brand-primary outline-none shadow-inner" 
                                    placeholder="Ej: 5"
                                    required 
                                    autoFocus
                                />
                            </div>
                            
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">Cliente / Referencia</label>
                                <input 
                                    type="text" 
                                    value={customerName} 
                                    onChange={e => setCustomerName(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white focus:border-brand-primary outline-none" 
                                    placeholder="Nombre o Nota"
                                />
                            </div>

                            <button type="submit" className="w-full bg-brand-primary hover:bg-brand-secondary text-white font-black py-4 rounded-xl shadow-lg mt-2 text-lg transform active:scale-95 transition-all">
                                ABRIR AHORA 🚀
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WaiterDashboard;
