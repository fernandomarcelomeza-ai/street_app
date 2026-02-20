
import React, { useEffect, useState } from 'react';
import { useTableRadar } from '../../hooks/useTableRadar';
import { useFinance } from '../../hooks/useFinance'; 
import { useAppState } from '../../hooks/useAppState'; // Import AppState to access products
import LoadingSpinner from '../common/LoadingSpinner';
import { updateTableInSheet } from '../../services/googleSheetsService';
import { SheetTableOrder, SheetOrder, Product } from '../../types';
import TicketPrinterModal from './TicketPrinterModal';

interface TableRadarProps {
  config?: any;
}

const TableRadar: React.FC<TableRadarProps> = ({ config }) => {
  const { tables, isPolling, startRadar, stopRadar, connectionError, closeTable } = useTableRadar(config);
  const { addSale } = useFinance(); 
  const { state } = useAppState(); // Get products from state
  const [closingTable, setClosingTable] = useState<string | null>(null);
  
  // STATES FOR ADDING TABLE
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // STATES FOR EDITING TABLE
  const [editingTable, setEditingTable] = useState<SheetTableOrder | null>(null);
  const [editText, setEditText] = useState('');
  const [editTotal, setEditTotal] = useState<number>(0);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // STATES FOR CHECKOUT SUMMARY
  const [checkingOutTable, setCheckingOutTable] = useState<SheetTableOrder | null>(null);
  const [printingOrder, setPrintingOrder] = useState<SheetOrder | null>(null);

  useEffect(() => {
      startRadar();
      return () => stopRadar();
  }, [config, startRadar, stopRadar]);

  // Función auxiliar para calcular costo y desglose por categoría
  const calculateTableMetrics = (itemsText: string, products: Product[]) => {
      if (!itemsText) return { cost: 0, breakdown: {} };
      
      let totalCost = 0;
      const breakdown: Record<string, number> = {};
      
      const lines = itemsText.split('\n');
      
      lines.forEach(line => {
          const match = line.match(/(?:^|\s|-)(\d+)\s*x\s+(.+)/i);
          if (match) {
              const qty = parseInt(match[1]);
              let productName = match[2].trim();
              
              productName = productName.replace(/\s*\(\$[\d.,]+\)$/, '').trim();
              productName = productName.replace(/\s*\[\$[\d.,]+\]$/, '').trim();

              const product = products.find(p => p.name.trim().toLowerCase() === productName.toLowerCase());
              
              if (product) {
                  if (product.cost) {
                      totalCost += product.cost * qty;
                  }
                  
                  // Category Breakdown
                  const category = product.category || 'General';
                  breakdown[category] = (breakdown[category] || 0) + (product.price * qty);
              } else {
                  // Fallback for unknown products
                  breakdown['Otros'] = (breakdown['Otros'] || 0) + 0; // Can't guess price easily without parsing line price
              }
          }
      });
      return { cost: totalCost, breakdown };
  };

  const handleFinalClose = async (tableNumber: string) => {
      // 1. GUARDAR VENTA EN FINANZAS AUTOMÁTICAMENTE
      const tableData = checkingOutTable || tables.find(t => t.tableNumber === tableNumber);
      
      if (tableData && tableData.total > 0) {
          // Calcular costo real y desglose basado en los productos
          const { cost, breakdown } = calculateTableMetrics(tableData.items, state.products);

          addSale({
              customerName: `Mesa ${tableData.tableNumber} (${tableData.customerName || 'Cliente'})`,
              total: tableData.total,
              cost: cost, 
              categoryBreakdown: breakdown,
              paymentMethod: 'cash',
              itemsSummary: tableData.items ? tableData.items.replace(/\n/g, ', ').substring(0, 100) + '...' : 'Consumo Mesa'
          });
      }

      setCheckingOutTable(null);
      setClosingTable(tableNumber);
      try {
          const result = await closeTable(tableNumber);
          if (!result.success) {
             alert(`❌ Error al cerrar: ${result.message || 'Desconocido'}`);
          }
      } catch (e) {
          console.error("Error closing table:", e);
          alert("Error de conexión al cerrar mesa.");
      } finally {
          setClosingTable(null);
      }
  };

  const handlePrintTicket = (table: SheetTableOrder) => {
      // Convert SheetTableOrder to SheetOrder format for the printer
      const dummyOrder: SheetOrder = {
          id: `MESA-${table.tableNumber}-${Date.now().toString().slice(-4)}`,
          timestamp: Date.now().toString(),
          date: new Date().toLocaleDateString(),
          customerName: `Mesa ${table.tableNumber} - ${table.customerName || 'Cliente'}`,
          address: `Mesa ${table.tableNumber}`,
          phone: '',
          orderDetails: table.items || '',
          total: table.total || 0,
          paymentMethod: 'Efectivo',
          notes: 'Cobro de Mesa',
          deliveryMethod: 'Local',
          status: 'delivered'
      };
      setPrintingOrder(dummyOrder);
  };

  const openWaiterPanel = () => {
      window.open(window.location.origin + window.location.pathname + '#/waiter', '_blank');
  };

  const navigateToTableMenu = (tableNumber: string, name: string) => {
      const path = `/client/table/${encodeURIComponent(tableNumber)}/${encodeURIComponent(name || 'Cliente')}`;
      window.location.hash = path;
  };

  const handleCreateTable = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newTableNumber) return;
      setIsCreating(true);
      try {
          const tableData = {
              tableNumber: newTableNumber,
              customerName: newCustomerName || 'Cliente',
              items: '',
              total: 0,
              status: 'open'
          };
          await updateTableInSheet(config, tableData);
          setIsAddModalOpen(false);
          navigateToTableMenu(newTableNumber, newCustomerName);
          setNewTableNumber('');
          setNewCustomerName('');
      } catch (e) {
          alert("Error al crear mesa.");
      } finally {
          setIsCreating(false);
      }
  };

  const handleEditClick = (table: SheetTableOrder) => {
      setEditingTable(table);
      setEditText(table.items || '');
      setEditTotal(table.total || 0);
  };

  const handleSaveEdit = async () => {
      if (!editingTable) return;
      setIsSavingEdit(true);
      try {
          await updateTableInSheet(config, {
              ...editingTable,
              items: editText,
              total: editTotal
          });
          setEditingTable(null);
      } catch(e) {
          alert("Error al guardar cambios.");
      } finally {
          setIsSavingEdit(false);
      }
  };

  if (connectionError) {
      return <div className="p-4 bg-red-900 text-red-200 rounded">Error de conexión con el Radar de Mesas. <button onClick={startRadar} className="underline ml-2">Reintentar</button></div>;
  }

  return (
    <div className="space-y-4 animate-fadeIn">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                Mesas Activas 
                {isPolling && <span className="text-green-500 text-sm animate-pulse flex items-center gap-1">● <span className="hidden sm:inline">En Vivo</span></span>}
            </h3>
            <div className="flex gap-2 w-full sm:w-auto">
                <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex-1 sm:flex-none bg-green-600 hover:bg-green-500 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95"
                >
                    ➕ Abrir Mesa
                </button>
                <button 
                    onClick={openWaiterPanel}
                    className="flex-1 sm:flex-none bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95"
                >
                    🖥️ Panel Camarero
                </button>
            </div>
        </div>

        {tables.length === 0 ? (
            <div className="text-center py-10 bg-gray-800/50 rounded-xl border border-dashed border-gray-600 flex flex-col items-center gap-3">
                <p className="text-gray-400 text-sm">No hay mesas abiertas en este momento.</p>
                <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className="text-brand-primary font-bold text-sm hover:underline"
                >
                    Abrir una mesa ahora
                </button>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tables.map(table => (
                    <div key={table.id} className="bg-gray-800 border border-gray-600 rounded-lg p-4 shadow-lg relative group transition-all hover:border-gray-500 flex flex-col">
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <h4 className="text-xl font-black text-brand-primary">Mesa {table.tableNumber}</h4>
                                <p className="text-xs text-white font-semibold">{table.customerName || 'Cliente'}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-lg font-bold text-green-400">${(table.total || 0).toFixed(2)}</p>
                                <p className="text-[10px] text-gray-500">Act: {new Date(table.lastUpdate).toLocaleTimeString()}</p>
                            </div>
                        </div>
                        
                        <div className="flex gap-2 mb-3">
                            <button 
                                onClick={() => navigateToTableMenu(table.tableNumber, table.customerName)}
                                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded text-xs font-bold shadow-md active:scale-95 transition-all flex items-center justify-center gap-1"
                            >
                                <span>➕</span> Agregar
                            </button>
                            <button 
                                onClick={() => handleEditClick(table)}
                                className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded text-xs font-bold shadow-md active:scale-95 transition-all"
                                title="Editar Items"
                            >
                                ✏️ Editar
                            </button>
                        </div>

                        <div className="bg-gray-900 p-2 rounded text-xs text-gray-300 h-32 overflow-y-auto whitespace-pre-wrap mb-3 font-mono border border-gray-700">
                            {table.items || '(Sin productos)'}
                        </div>
                        
                        <div className="mt-auto pt-2 border-t border-gray-700">
                            <button 
                                onClick={() => setCheckingOutTable(table)}
                                disabled={closingTable === table.tableNumber}
                                className="w-full bg-brand-primary hover:bg-brand-secondary text-brand-dark py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 shadow-lg active:scale-95"
                            >
                                {closingTable === table.tableNumber ? 'Cerrando...' : '💰 Cobrar y Cerrar Mesa'}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {/* MODAL NUEVA MESA */}
        {isAddModalOpen && (
            <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-[60] p-4 animate-fadeIn backdrop-blur-sm">
                <div className="bg-brand-card rounded-2xl w-full max-w-sm border border-gray-600 shadow-2xl p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-white">Abrir Nueva Mesa</h2>
                        <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                    </div>
                    
                    <form onSubmit={handleCreateTable} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Número de Mesa</label>
                            <input 
                                type="text" 
                                value={newTableNumber} 
                                onChange={(e) => setNewTableNumber(e.target.value)} 
                                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-4 text-white text-2xl font-black text-center focus:border-brand-primary outline-none"
                                placeholder="#"
                                autoFocus
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Nombre / Referencia (Opcional)</label>
                            <input 
                                type="text" 
                                value={newCustomerName} 
                                onChange={(e) => setNewCustomerName(e.target.value)} 
                                className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:border-brand-primary outline-none"
                                placeholder="Ej: Familia Perez"
                            />
                        </div>
                        
                        <div className="flex gap-3 pt-2">
                            <button 
                                type="button" 
                                onClick={() => setIsAddModalOpen(false)} 
                                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl transition-colors"
                            >
                                Cancelar
                            </button>
                            <button 
                                type="submit" 
                                disabled={isCreating}
                                className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl shadow-lg active:scale-95 transition-all flex justify-center items-center gap-2"
                            >
                                {isCreating ? <LoadingSpinner size="sm" /> : 'Abrir y Cargar Pedido 🚀'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}

        {/* MODAL RESUMEN DE COBRO Y CIERRE */}
        {checkingOutTable && (
            <div className="fixed inset-0 bg-black/95 flex justify-center items-center z-[80] p-4 animate-fadeIn backdrop-blur-sm">
                <div className="bg-brand-card rounded-2xl w-full max-w-md border border-gray-600 shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
                    <div className="bg-brand-primary p-4 text-center">
                        <h2 className="text-xl font-black text-brand-dark uppercase italic tracking-tighter">Resumen de Cobro</h2>
                        <p className="text-brand-dark/80 text-xs font-bold">Mesa {checkingOutTable.tableNumber} - {checkingOutTable.customerName}</p>
                    </div>
                    
                    <div className="p-6 overflow-y-auto space-y-6 flex-grow">
                        <div className="space-y-1">
                            <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Detalle del Pedido</p>
                            <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-700 font-mono text-sm text-gray-300 whitespace-pre-wrap min-h-[150px]">
                                {checkingOutTable.items || '(Sin productos registrados)'}
                            </div>
                        </div>

                        <div className="bg-gray-800 p-4 rounded-2xl border-2 border-gray-700 text-center">
                            <p className="text-xs text-gray-400 font-bold uppercase mb-1">Total a Cobrar</p>
                            <p className="text-5xl font-black text-white tracking-tighter">${(checkingOutTable.total || 0).toFixed(2)}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                onClick={() => handlePrintTicket(checkingOutTable)}
                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl flex flex-col items-center justify-center gap-1 shadow-lg active:scale-95 transition-all"
                            >
                                <span className="text-2xl">🖨️</span>
                                <span className="text-[10px] uppercase">Imprimir Ticket</span>
                            </button>
                            <div className="bg-gray-800 rounded-xl border border-gray-700 p-3 flex flex-col items-center justify-center">
                                <span className="text-2xl">💵</span>
                                <span className="text-[10px] text-gray-400 uppercase font-bold mt-1">Solo Efectivo/Pos</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-gray-900 border-t border-gray-800 flex flex-col gap-3">
                        <button 
                            onClick={() => handleFinalClose(checkingOutTable.tableNumber)}
                            className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-5 rounded-2xl shadow-[0_10px_20px_rgba(34,197,94,0.3)] text-lg uppercase tracking-tighter italic transform active:scale-95 transition-all"
                        >
                            🚀 FINALIZAR COBRO Y CERRAR
                        </button>
                        <button 
                            onClick={() => setCheckingOutTable(null)}
                            className="w-full text-gray-500 font-bold py-2 text-sm hover:text-white transition-colors"
                        >
                            Volver al Radar
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* MODAL EDITAR MESA */}
        {editingTable && (
            <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-[70] p-4 animate-fadeIn backdrop-blur-sm">
                <div className="bg-brand-card rounded-2xl w-full max-w-md border border-gray-600 shadow-2xl flex flex-col max-h-[90vh]">
                    <div className="bg-gray-800 p-4 border-b border-gray-700 flex justify-between items-center rounded-t-2xl">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            ✏️ Editar Mesa {editingTable.tableNumber}
                        </h2>
                        <button onClick={() => setEditingTable(null)} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                    </div>
                    <div className="p-6 overflow-y-auto space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Items del Pedido</label>
                            <textarea 
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono text-sm h-64 focus:border-brand-primary outline-none resize-none"
                                placeholder="Lista de items..."
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Total ($)</label>
                            <input 
                                type="number"
                                value={editTotal}
                                onChange={(e) => setEditTotal(parseFloat(e.target.value) || 0)}
                                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-4 text-white text-2xl font-black text-center focus:border-green-500 outline-none"
                            />
                        </div>
                    </div>
                    <div className="p-4 bg-gray-800 border-t border-gray-700 flex gap-3">
                        <button onClick={() => setEditingTable(null)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl">Cancelar</button>
                        <button 
                            onClick={handleSaveEdit}
                            disabled={isSavingEdit}
                            className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl shadow-lg flex justify-center items-center gap-2"
                        >
                            {isSavingEdit ? <LoadingSpinner size="sm"/> : '💾 Guardar Todo'}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* PRINTER MODAL COMPONENT INTEGRATION */}
        {printingOrder && (
            <TicketPrinterModal 
                onClose={() => setPrintingOrder(null)} 
                products={[]} 
                promotions={[]} 
                directOrderData={printingOrder} 
                autoPrint={true} 
            />
        )}
    </div>
  );
};

export default TableRadar;
