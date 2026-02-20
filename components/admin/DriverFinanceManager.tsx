
import React, { useState, useEffect } from 'react';
import { Driver, SheetOrder } from '../../types';
import { fetchDrivers, updateDriverSettings, fetchOrdersFromSheet } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

interface DriverFinanceManagerProps {
    scriptUrl: any; // Updated to accept object config
}

const DriverFinanceManager: React.FC<DriverFinanceManagerProps> = ({ scriptUrl }) => {
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [orders, setOrders] = useState<SheetOrder[]>([]);
    const [loading, setLoading] = useState(false);
    const [editingDriver, setEditingDriver] = useState<string | null>(null);
    const [editValues, setEditValues] = useState<{ type: 'fixed' | 'percent', value: number }>({ type: 'fixed', value: 0 });

    const fetchData = async () => {
        setLoading(true);
        const [resDrivers, resOrders] = await Promise.all([
            fetchDrivers(scriptUrl),
            fetchOrdersFromSheet(scriptUrl) // Necesitamos todos los pedidos para calcular
        ]);
        
        if (resDrivers.success) setDrivers(resDrivers.data);
        if (resOrders) setOrders(resOrders); // fetchOrdersFromSheet devuelve array directo
        setLoading(false);
    };

    useEffect(() => {
        if (scriptUrl) fetchData();
    }, [scriptUrl]);

    const handleEditStart = (driver: Driver) => {
        setEditingDriver(driver.id);
        setEditValues({
            type: driver.feeType || 'fixed',
            value: driver.feeValue || 0
        });
    };

    const handleSaveSettings = async (driverId: string) => {
        await updateDriverSettings(scriptUrl, driverId, { feeType: editValues.type, feeValue: editValues.value });
        setEditingDriver(null);
        fetchData(); // Refresh
    };

    const calculateBalance = (driver: Driver) => {
        // Filtrar pedidos de este chofer que estén entregados o archivados (asumimos archivados también cuentan)
        // Nota: Para simplificar, usamos solo pedidos activos + delivered en la hoja Orders.
        // En un sistema real, necesitaríamos un historial histórico completo.
        const driverOrders = orders.filter(o => o.assignedDriverId === driver.id && (o.status === 'delivered' || o.status === 'archived'));
        
        let totalCashCollected = 0;
        let totalEarnings = 0;

        driverOrders.forEach(order => {
            // Cash collected
            if (order.paymentMethod === 'cash') {
                totalCashCollected += order.total;
            }

            // Driver earnings
            if (driver.feeType === 'percent') {
                totalEarnings += (order.total * (driver.feeValue || 0) / 100);
            } else {
                totalEarnings += (driver.feeValue || 0);
            }
        });

        return {
            deliveredCount: driverOrders.length,
            totalCashCollected,
            totalEarnings,
            balance: totalCashCollected - totalEarnings // Positive: Driver owes Restaurant. Negative: Restaurant owes Driver.
        };
    };

    return (
        <div className="space-y-6 animate-fadeIn pb-20">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-white">💰 Finanzas de Flota</h2>
                <button onClick={fetchData} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm font-bold">↻ Actualizar</button>
            </div>

            {loading ? <LoadingSpinner /> : (
                <div className="grid gap-4">
                    {drivers.map(driver => {
                        const finance = calculateBalance(driver);
                        const isEditing = editingDriver === driver.id;

                        return (
                            <div key={driver.id} className="bg-gray-800 p-4 rounded-xl border border-gray-700 shadow-lg">
                                <div className="flex justify-between items-start mb-4 border-b border-gray-700 pb-2">
                                    <div>
                                        <h3 className="font-bold text-lg text-white">{driver.name}</h3>
                                        <p className="text-xs text-gray-400 font-mono">{driver.plate}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-gray-400 uppercase font-bold">Acuerdo de Pago</p>
                                        {isEditing ? (
                                            <div className="flex flex-col gap-2 bg-black/30 p-2 rounded mt-1">
                                                <div className="flex gap-1">
                                                    <button onClick={() => setEditValues({...editValues, type: 'fixed'})} className={`text-xs px-2 py-1 rounded ${editValues.type === 'fixed' ? 'bg-cyan-600 text-white' : 'bg-gray-700 text-gray-300'}`}>Fijo ($)</button>
                                                    <button onClick={() => setEditValues({...editValues, type: 'percent'})} className={`text-xs px-2 py-1 rounded ${editValues.type === 'percent' ? 'bg-cyan-600 text-white' : 'bg-gray-700 text-gray-300'}`}>%</button>
                                                </div>
                                                <input 
                                                    type="number" 
                                                    value={editValues.value} 
                                                    onChange={e => setEditValues({...editValues, value: parseFloat(e.target.value)})} 
                                                    className="w-full bg-gray-900 border border-gray-600 rounded p-1 text-white text-right font-mono" 
                                                />
                                                <button onClick={() => handleSaveSettings(driver.id)} className="bg-green-600 text-white text-xs font-bold py-1 rounded">Guardar</button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 justify-end mt-1">
                                                <span className="text-cyan-400 font-bold">
                                                    {driver.feeType === 'percent' ? `${driver.feeValue}%` : `$${driver.feeValue}`} / pedido
                                                </span>
                                                <button onClick={() => handleEditStart(driver)} className="text-gray-500 hover:text-white">✏️</button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="bg-gray-900/50 p-2 rounded">
                                        <p className="text-[10px] text-gray-400 uppercase">Envíos</p>
                                        <p className="text-xl font-bold text-white">{finance.deliveredCount}</p>
                                    </div>
                                    <div className="bg-gray-900/50 p-2 rounded">
                                        <p className="text-[10px] text-gray-400 uppercase">Efectivo Cobrado</p>
                                        <p className="text-xl font-bold text-green-400">${finance.totalCashCollected}</p>
                                    </div>
                                    <div className="bg-gray-900/50 p-2 rounded">
                                        <p className="text-[10px] text-gray-400 uppercase">Ganancia Moto</p>
                                        <p className="text-xl font-bold text-yellow-400">${finance.totalEarnings}</p>
                                    </div>
                                </div>

                                <div className={`mt-4 p-3 rounded-lg text-center font-bold text-lg border-2 ${finance.balance > 0 ? 'bg-red-900/20 border-red-500 text-red-400' : 'bg-green-900/20 border-green-500 text-green-400'}`}>
                                    {finance.balance > 0 ? (
                                        <>🔴 Debe Rendir: ${finance.balance.toFixed(2)}</>
                                    ) : (
                                        <>🟢 Le Debes: ${Math.abs(finance.balance).toFixed(2)}</>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                    {drivers.length === 0 && <p className="text-center text-gray-500">No hay choferes registrados.</p>}
                </div>
            )}
        </div>
    );
};

export default DriverFinanceManager;
