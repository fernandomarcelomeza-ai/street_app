
import React, { useState, useEffect } from 'react';
import { SheetOrder } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface OrderDetailsModalProps {
    onClose: () => void;
    directOrderData: SheetOrder;
    onArchive: (orderId: string) => void; // Solo archivar (Eliminar)
    onFinishOrder?: (order: SheetOrder) => void; // Finalizar con Venta (Cobrar)
    onPrint?: (order: SheetOrder) => void;
    adminPin?: string;
}

const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ onClose, directOrderData, onArchive, onFinishOrder, onPrint, adminPin }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPinInput, setShowPinInput] = useState(false);
    const [pinInput, setPinInput] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    // LÓGICA PARA TRANSFERENCIAS
    const isTransfer = (directOrderData.paymentMethod || '').toLowerCase().includes('transfer');
    const [isTransferVerified, setIsTransferVerified] = useState(false);

    // LÓGICA DE COMISIONES (NUEVO)
    const [feePercentage, setFeePercentage] = useState(0);
    const [finalNetTotal, setFinalNetTotal] = useState(directOrderData.total);
    const [discountAmount, setDiscountAmount] = useState(0);

    useEffect(() => {
        const discount = directOrderData.total * (feePercentage / 100);
        setDiscountAmount(discount);
        setFinalNetTotal(directOrderData.total - discount);
    }, [feePercentage, directOrderData.total]);

    // ACCIÓN: FINALIZAR (Cobrar y Archivar)
    const handleFinish = async () => {
        if (!onFinishOrder) {
            alert("Error: Función de finalizar no conectada.");
            return;
        }
        
        setIsProcessing(true);
        try {
            // Ejecutamos la acción de cobro con el TOTAL NETO (descontando comisión)
            // Creamos una copia del pedido con el nuevo total ajustado para la caja
            const adjustedOrder = {
                ...directOrderData,
                total: finalNetTotal, // Guardamos el neto en la venta
                notes: feePercentage > 0 
                    ? `${directOrderData.notes || ''} [Descuento -${feePercentage}% ($${discountAmount.toFixed(0)}) aplicado. Orig: $${directOrderData.total}]`
                    : directOrderData.notes
            };

            await onFinishOrder(adjustedOrder);
            // El cierre del modal se maneja en el padre, pero por seguridad cerramos aquí tras un leve delay visual
            setTimeout(() => {
                onClose();
            }, 500); 
        } catch (e) {
            console.error("Failed to finish:", e);
            alert("Hubo un error al guardar la venta.");
            setIsProcessing(false);
        }
    };

    // ACCIÓN: ELIMINAR (Solo Archivar, requiere PIN)
    const handleDelete = async () => {
        setIsProcessing(true);
        try {
            await onArchive(directOrderData.id);
            onClose(); 
        } catch (e) {
            console.error("Failed to delete:", e);
            alert("Error al eliminar.");
            setIsProcessing(false);
        }
    };
    
    const handleVerifyPinAndDelete = () => {
        const requiredPin = adminPin || '1234'; 
        
        if (pinInput.trim() === requiredPin) {
            handleDelete();
        } else {
            setErrorMsg("PIN Incorrecto");
            setPinInput('');
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        }
    };
    
    const handleDispatchDemo = () => {
        const demoPayload = { ...directOrderData, dispatchTime: Date.now() };
        localStorage.setItem('sm_demo_order', JSON.stringify(demoPayload));
        alert("¡Pedido despachado a la Moto Demo!");
        handleDelete(); 
    };

    const handleCopyTrackingLink = () => {
        if (!directOrderData.phone) return alert("El pedido no tiene teléfono asociado.");
        const trackingLink = `${window.location.origin}${window.location.pathname}#/client?track=${directOrderData.phone}`;
        navigator.clipboard.writeText(trackingLink);
        const btn = document.getElementById('copy-btn');
        if(btn) {
            const original = btn.innerText;
            btn.innerText = "¡Copiado!";
            setTimeout(() => btn.innerText = original, 2000);
        }
    };

    const isDemoOrder = String(directOrderData.id).startsWith('demo-');

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 animate-fadeIn backdrop-blur-sm">
            <div className="bg-brand-card rounded-2xl p-0 w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl border border-gray-600 overflow-hidden">
                
                {/* HEADER */}
                <div className="bg-gray-800 p-4 flex justify-between items-center border-b border-gray-700">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        📄 Detalle #{directOrderData.id.slice(-4)}
                    </h2>
                    <button onClick={onClose} className="bg-gray-700 hover:bg-gray-600 text-white rounded-full p-2 w-10 h-10 flex items-center justify-center transition-colors">
                        &times;
                    </button>
                </div>
                
                {/* CONTENT */}
                <div className="overflow-y-auto flex-grow bg-gray-900 p-5 space-y-4">
                    {/* ALERTA DE TRANSFERENCIA */}
                    {isTransfer && !isTransferVerified && (
                        <div className="bg-blue-900/40 border border-blue-500 p-4 rounded-xl animate-pulse">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">🏦</span>
                                <div>
                                    <p className="text-blue-300 font-black text-sm uppercase">Pago por Transferencia</p>
                                    <p className="text-gray-300 text-xs leading-tight">Por favor, verifica el comprobante antes de finalizar.</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* INFO DEL CLIENTE */}
                    <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg text-white">{directOrderData.customerName}</h3>
                            <span className="bg-brand-primary/20 text-brand-primary px-2 py-1 rounded text-xs font-bold border border-brand-primary/50">
                                ${ (directOrderData.total || 0).toFixed(2) }
                            </span>
                        </div>
                        <div className="space-y-1 text-sm text-gray-300">
                            <p className="flex items-center gap-2"><span className="text-gray-500">📍</span> {directOrderData.address || 'Retiro en Local'}</p>
                            <p className="flex items-center gap-2"><span className="text-gray-500">📱</span> {directOrderData.phone || 'Sin teléfono'}</p>
                            <p className="flex items-center gap-2">
                                <span className="text-gray-500">💳</span> 
                                <span className={isTransfer ? 'text-blue-400 font-bold' : 'text-white'}>
                                    {isTransfer ? 'Transferencia' : 'Efectivo'}
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* DETALLE PEDIDO */}
                    <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                        <p className="text-xs font-bold text-gray-500 uppercase mb-2">Items del Pedido</p>
                        <p className="text-white whitespace-pre-wrap font-mono text-sm leading-relaxed">
                            {directOrderData.orderDetails}
                        </p>
                        {directOrderData.notes && (
                            <div className="mt-3 pt-3 border-t border-gray-700">
                                <p className="text-xs font-bold text-yellow-500 uppercase mb-1">Notas:</p>
                                <p className="text-white text-sm italic">"{directOrderData.notes}"</p>
                            </div>
                        )}
                    </div>

                    {/* CALCULADORA DE COMISIÓN (NUEVO) */}
                    {!showPinInput && !isDemoOrder && (
                        <div className={`bg-gray-800 p-4 rounded-xl border-2 transition-colors duration-300 ${feePercentage > 0 ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'border-gray-700'}`}>
                            <div className="flex justify-between items-center mb-2">
                                <p className="text-xs font-bold text-gray-400 uppercase">Aplicar Descuento / Comisión</p>
                                {feePercentage > 0 && <span className="text-red-400 text-xs font-bold bg-red-900/30 px-2 py-1 rounded">-{feePercentage}%</span>}
                            </div>
                            
                            <div className="flex gap-2 mb-3">
                                {[0, 10, 15, 20, 30].map(pct => (
                                    <button 
                                        key={pct}
                                        onClick={() => setFeePercentage(pct)}
                                        className={`flex-1 py-2 rounded text-xs font-bold transition-all ${feePercentage === pct ? 'bg-red-600 text-white shadow-lg' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                                    >
                                        {pct === 0 ? '0%' : `-${pct}%`}
                                    </button>
                                ))}
                            </div>

                            {/* VISUALIZACIÓN DEL IMPACTO EN CAJA */}
                            <div className="flex justify-between items-center pt-2 border-t border-gray-700">
                                <div>
                                    <p className="text-[10px] text-gray-500 uppercase">Total Original</p>
                                    <p className={`text-sm font-bold ${feePercentage > 0 ? 'text-gray-500 line-through' : 'text-white'}`}>${directOrderData.total.toFixed(2)}</p>
                                    
                                    {feePercentage > 0 && (
                                        <div className="mt-1 animate-fadeIn">
                                            <p className="text-[10px] text-red-400 font-bold uppercase">Dinero Perdido</p>
                                            <p className="text-xs text-red-400 font-bold">-${discountAmount.toFixed(2)}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-green-500 uppercase font-black">Neto a Caja</p>
                                    <p className="text-3xl font-black text-white">${finalNetTotal.toFixed(2)}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CONFIRMACIÓN DE ELIMINACIÓN CON PIN */}
                    {showPinInput && (
                        <div className="bg-red-900/20 border-2 border-red-500 p-4 rounded-xl animate-fadeIn">
                            <p className="text-red-400 font-bold text-center mb-3 uppercase text-sm">🔒 Ingresa PIN para Eliminar</p>
                            <div className="flex gap-2">
                                <input 
                                    type="password" 
                                    value={pinInput} 
                                    onChange={(e) => setPinInput(e.target.value)} 
                                    className="flex-grow bg-black/50 border border-red-500/50 rounded-lg p-3 text-white text-center font-bold tracking-widest text-xl focus:outline-none focus:border-red-500"
                                    placeholder="****"
                                    autoFocus
                                />
                                <button 
                                    onClick={handleVerifyPinAndDelete}
                                    className="bg-red-600 hover:bg-red-500 text-white font-bold px-4 rounded-lg shadow-lg active:scale-95 transition-all"
                                >
                                    OK
                                </button>
                            </div>
                            {errorMsg && <p className="text-red-500 text-center font-bold text-xs mt-2 animate-pulse">{errorMsg}</p>}
                            <button 
                                onClick={() => { setShowPinInput(false); setPinInput(''); setErrorMsg(''); }}
                                className="w-full mt-3 text-gray-400 text-xs hover:text-white underline"
                            >
                                Cancelar
                            </button>
                        </div>
                    )}
                </div>

                {/* ACTIONS FOOTER */}
                <div className="p-4 bg-gray-800 border-t border-gray-700 space-y-3">
                     {!showPinInput && (
                         <>
                            <div className="grid grid-cols-2 gap-3">
                                {onPrint && (
                                    <button
                                        onClick={() => onPrint(directOrderData)}
                                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-2 rounded-xl flex justify-center items-center gap-2 text-sm shadow-lg active:scale-95 transition-all"
                                    >
                                        🖨️ Ticket
                                    </button>
                                )}
                                <button
                                    id="copy-btn"
                                    onClick={handleCopyTrackingLink}
                                    className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-2 rounded-xl flex justify-center items-center gap-2 text-sm shadow-lg active:scale-95 transition-all"
                                >
                                    🔗 Link
                                </button>
                            </div>

                            {isDemoOrder ? (
                                <button
                                    onClick={handleDispatchDemo}
                                    className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 text-sm shadow-lg active:scale-95 transition-all mt-3"
                                >
                                    🚀 Despachar a Moto Demo
                                </button>
                            ) : (
                                <>
                                    {onFinishOrder && (
                                        <button
                                            onClick={handleFinish}
                                            disabled={isProcessing}
                                            className={`w-full text-white font-black py-4 rounded-xl text-lg shadow-lg active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 border-b-4 active:border-b-0 ${feePercentage > 0 ? 'bg-orange-600 hover:bg-orange-500 border-orange-800' : 'bg-green-600 hover:bg-green-500 border-green-800'}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {isProcessing ? <LoadingSpinner size="sm" /> : '💰 FINALIZAR VENTA'}
                                            </span>
                                            {feePercentage > 0 && <span className="text-[10px] font-normal opacity-90 uppercase tracking-wider">Con descuento aplicado</span>}
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => setShowPinInput(true)} 
                                        className="w-full text-red-500 text-xs font-bold hover:text-red-400 mt-2"
                                    >
                                        Eliminar Pedido
                                    </button>
                                </>
                            )}
                         </>
                     )}
                </div>
            </div>
        </div>
    );
};

export default OrderDetailsModal;
