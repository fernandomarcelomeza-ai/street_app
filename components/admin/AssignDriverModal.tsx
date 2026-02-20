
import React, { useState } from 'react';
import { SheetOrder, Driver } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface AssignDriverModalProps {
    order: SheetOrder;
    drivers: Driver[];
    onAssign: (order: SheetOrder, driverId: string) => void;
    onClose: () => void;
}

const AssignDriverModal: React.FC<AssignDriverModalProps> = ({ order, drivers, onAssign, onClose }) => {
    const [selectedDriverId, setSelectedDriverId] = useState<string>('');
    const [isAssigning, setIsAssigning] = useState(false);

    const handleConfirm = async () => {
        if (!selectedDriverId) {
            alert("Por favor, selecciona un repartidor.");
            return;
        }
        setIsAssigning(true);
        await onAssign(order, selectedDriverId);
        // El padre se encarga de cerrar
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
            <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white">Asignar Repartidor</h2>
                    <button onClick={onClose} disabled={isAssigning} className="text-gray-400 hover:text-white text-3xl">&times;</button>
                </div>

                <div className="bg-gray-800 p-3 rounded mb-4">
                    <p className="text-sm text-gray-400">Pedido para:</p>
                    <p className="font-semibold text-white">{order.customerName}</p>
                    <p className="text-xs text-cyan-300">{order.address}</p>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                    <h3 className="text-sm font-bold text-gray-300">Motos Online:</h3>
                    {drivers.length > 0 ? drivers.map(driver => (
                        <label key={driver.id} className={`flex items-center p-3 rounded-lg cursor-pointer border-2 transition-all ${selectedDriverId === driver.id ? 'bg-cyan-900/50 border-cyan-500' : 'bg-gray-800 border-transparent hover:bg-gray-700'}`}>
                            <input
                                type="radio"
                                name="driver"
                                value={driver.id}
                                checked={selectedDriverId === driver.id}
                                onChange={() => setSelectedDriverId(driver.id)}
                                className="h-4 w-4 text-cyan-600 focus:ring-cyan-500"
                            />
                            <span className="ml-3 text-white font-semibold">{driver.name}</span>
                        </label>
                    )) : (
                        <p className="text-center text-gray-500 text-sm py-4">No hay repartidores en línea.</p>
                    )}
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button onClick={onClose} disabled={isAssigning} className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg">
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!selectedDriverId || isAssigning}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2 rounded-lg disabled:bg-gray-700 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isAssigning ? <LoadingSpinner size="sm" /> : 'Confirmar'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AssignDriverModal;
