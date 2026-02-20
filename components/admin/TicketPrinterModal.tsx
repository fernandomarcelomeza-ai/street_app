
import React, { useState, useEffect } from 'react';
import { parseOrderFromText, ParsedOrder, ParsedItem } from '../../utils/orderParser';
import { Product, Promotion, SheetOrder } from '../../types';
import { useFinance } from '../../hooks/useFinance';
import { useAppState } from '../../hooks/useAppState';
import LoadingSpinner from '../common/LoadingSpinner';

interface TicketPrinterModalProps {
    onClose: () => void;
    products: Product[];
    promotions: Promotion[];
    directOrderData?: SheetOrder;
    onArchive?: (orderId: string) => void;
    autoPrint?: boolean; 
}

// Tipo extendido para incluir A5
type PaperFormat = '80mm' | 'a4' | 'a5';

const TicketPrinterModal: React.FC<TicketPrinterModalProps> = ({ onClose, products, promotions, directOrderData, onArchive, autoPrint }) => {
    const [inputText, setInputText] = useState('');
    const [parsedOrder, setParsedOrder] = useState<ParsedOrder | null>(null);
    const { addSale } = useFinance();
    const { state } = useAppState();
    const [isProcessing, setIsProcessing] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState('');
    const [hasAutoPrinted, setHasAutoPrinted] = useState(false);
    
    // Configuración de Impresión
    const [paperFormat, setPaperFormat] = useState<PaperFormat>(() => {
        const saved = localStorage.getItem('sm_ticket_format');
        if (saved === '80mm' || saved === 'a4' || saved === 'a5') return saved;
        return '80mm';
    });

    const handleFormatChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newFormat = e.target.value as PaperFormat;
        setPaperFormat(newFormat);
        localStorage.setItem('sm_ticket_format', newFormat);
    };

    const convertDirectOrder = (order: SheetOrder): ParsedOrder => {
        const lines = (order.orderDetails || '').split('\n').filter(line => line.trim() !== '');
        const items: ParsedItem[] = lines.map(line => ({
            name: line,
            quantity: 0, priceCaught: 0, unitPriceCaught: 0, options: [],
            status: 'ok', systemProduct: undefined, systemPrice: 0
        }));

        const dmLower = (order.deliveryMethod || '').toLowerCase();
        const isDelivery = dmLower.includes('domicilio') || dmLower.includes('delivery') || (order.address && order.address.length > 5);

        return {
            isValid: true,
            customerName: order.customerName || 'Cliente',
            address: order.address || '', phone: order.phone || '',
            items: items, deliveryCost: 0, declaredTotal: order.total,
            systemTotal: order.total, textMathTotal: order.total,
            discrepancy: false, discrepancyReason: [],
            paymentMethod: (order.paymentMethod || '').toLowerCase().includes('transferencia') ? 'transfer' : 'cash',
            rawText: '', notes: order.notes || '',
            deliveryMethod: isDelivery ? 'delivery' : 'pickup'
        };
    };

    useEffect(() => {
        if (directOrderData) {
            setParsedOrder(convertDirectOrder(directOrderData));
        } else if (inputText.trim().length > 10) {
            const result = parseOrderFromText(inputText, products, promotions, state.business.deliveryFee);
            setParsedOrder(result);
        } else {
            setParsedOrder(null);
        }
    }, [inputText, directOrderData, products, promotions, state.business.deliveryFee]);

    // AUTO PRINT EFFECT
    useEffect(() => {
        if (autoPrint && parsedOrder && !hasAutoPrinted) {
            setHasAutoPrinted(true);
            setTimeout(() => {
                handlePrintOnly();
            }, 500);
        }
    }, [autoPrint, parsedOrder, hasAutoPrinted]);
    
    const processSaleAndArchive = (order: ParsedOrder) => {
        const itemsSummary = order.items.map(i => i.name).join(', ');
        
        // Calculate Category Breakdown
        const breakdown: Record<string, number> = {};
        let totalCost = 0;

        order.items.forEach(item => {
            // Try to find product to get category and cost
            let product = item.systemProduct;
            
            if (!product) {
                // Fallback lookup by name
                const cleanName = item.name.replace(/^\d+\s*x\s+/, '').trim();
                product = products.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
            }

            if (product) {
                const category = product.category || 'General';
                // Use item price if available (caught from text), otherwise product price
                const price = item.priceCaught > 0 ? item.priceCaught : (product.price * item.quantity);
                
                breakdown[category] = (breakdown[category] || 0) + price;
                
                if (product.cost) {
                    totalCost += product.cost * item.quantity;
                }
            } else {
                breakdown['Otros'] = (breakdown['Otros'] || 0) + (item.priceCaught || 0);
            }
        });

        addSale({
            customerName: order.customerName,
            total: order.declaredTotal,
            cost: totalCost,
            categoryBreakdown: breakdown,
            paymentMethod: order.paymentMethod,
            itemsSummary: itemsSummary
        });

        if (directOrderData && onArchive) {
            onArchive(directOrderData.id);
        }
    };
    
    const handleSaveOnly = () => {
        if (!parsedOrder || isProcessing) return;
        setIsProcessing(true);
        setFeedbackMessage('✅ Venta Registrada');
        processSaleAndArchive(parsedOrder);
        setTimeout(() => {
            onClose();
        }, 1000);
    };

    // --- NUEVO MÉTODO DE IMPRESIÓN (VENTANA EMERGENTE) ---
    const handlePrintOnly = () => {
        if (!parsedOrder) return;
        
        // 1. Obtener el HTML del ticket visualizado
        const content = document.getElementById('printable-ticket-content');
        if (!content) return;

        setFeedbackMessage('🖨️ Generando ticket...');

        // 2. Abrir una nueva ventana (Popup)
        // Esto aísla completamente la impresión de la app principal
        const printWindow = window.open('', '_blank', 'width=400,height=600');
        
        if (!printWindow) {
            setFeedbackMessage('❌ Bloqueo de Pop-up');
            alert("El navegador bloqueó la ventana de impresión. Por favor permite ventanas emergentes.");
            return;
        }

        // 3. Definir estilos CSS específicos para la impresión
        const cssStyles = `
            @page { 
                size: ${paperFormat === '80mm' ? '80mm auto' : paperFormat === 'a5' ? 'A5 portrait' : 'A4 portrait'}; 
                margin: 0; 
            }
            body { 
                margin: 0; 
                padding: ${paperFormat === '80mm' ? '2mm' : '15mm'}; 
                font-family: monospace;
                background: white;
                color: black;
            }
            /* Utilidades básicas imitando Tailwind para asegurar que se vea igual */
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .font-black { font-weight: 900; }
            .uppercase { text-transform: uppercase; }
            .mb-2 { margin-bottom: 0.5rem; }
            .mb-4 { margin-bottom: 1rem; }
            .mt-4 { margin-top: 1rem; }
            .pb-2 { padding-bottom: 0.5rem; }
            .pt-2 { padding-top: 0.5rem; }
            .border-b { border-bottom: 1px solid black; }
            .border-t { border-top: 1px solid black; }
            .border-y-2 { border-top: 2px solid black; border-bottom: 2px solid black; }
            .border-2 { border: 2px solid black; }
            .border-dashed { border-style: dashed; }
            .text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
            .text-2xl { font-size: 1.5rem; line-height: 2rem; }
            .text-xl { font-size: 1.25rem; line-height: 1.75rem; }
            .text-lg { font-size: 1.125rem; line-height: 1.75rem; }
            .text-sm { font-size: 0.875rem; line-height: 1.25rem; }
            .text-xs { font-size: 0.75rem; line-height: 1rem; }
            .leading-none { line-height: 1; }
            .leading-tight { line-height: 1.25; }
            .inline-block { display: inline-block; }
            .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
            .flex { display: flex; }
            .gap-2 { gap: 0.5rem; }
            .items-start { align-items: flex-start; }
            .justify-between { justify-content: space-between; }
            .flex-grow { flex-grow: 1; }
            .bg-gray-100 { background-color: #f3f4f6; }
            .p-2 { padding: 0.5rem; }
        `;

        // 4. Escribir el documento en la nueva ventana
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Imprimir Ticket - ${state.business.name}</title>
                <style>${cssStyles}</style>
            </head>
            <body>
                ${content.innerHTML}
                <script>
                    // Esperar un momento para asegurar renderizado y luego imprimir
                    setTimeout(() => {
                        window.print();
                        // Opcional: Cerrar ventana después de imprimir (algunos navegadores lo bloquean si no hubo interacción)
                        // window.close(); 
                    }, 500);
                </script>
            </body>
            </html>
        `);
        
        printWindow.document.close();
        setFeedbackMessage('🖨️ Diálogo abierto');
    };

    const handlePrintAndSave = () => {
        if (!parsedOrder || isProcessing) return;
        setIsProcessing(true);
        setFeedbackMessage('✅ Guardando...');
        processSaleAndArchive(parsedOrder);
        
        setTimeout(() => {
            handlePrintOnly();
            setIsProcessing(false);
        }, 200);
    };

    // Renderizado del contenido específico para el ticket (Visible en pantalla y copiado a la ventana de impresión)
    const renderPrintableContent = () => {
        if (!parsedOrder) return null;
        
        let orderIdDisplay = "0000";
        if (directOrderData && directOrderData.id) {
            const idStr = String(directOrderData.id);
            orderIdDisplay = idStr.length > 4 ? idStr.slice(-4) : idStr;
        } else {
            orderIdDisplay = Date.now().toString().slice(-4);
        }

        const fontSizeClass = paperFormat === 'a5' ? 'text-xs' : paperFormat === '80mm' ? 'text-sm' : 'text-base';
        const titleSize = paperFormat === 'a5' ? 'text-lg' : 'text-xl';

        return (
            <div id="printable-ticket-content" className={`font-mono text-black ${fontSizeClass} w-full`}>
                <div className="text-center mb-2">
                    <h1 className={`${titleSize} font-bold uppercase leading-none`}>{state.business.name}</h1>
                    <p className="text-[10px] text-gray-600 mt-1">{new Date().toLocaleString()}</p>
                    <div className="text-2xl font-black border-2 border-black inline-block px-3 my-1">#{orderIdDisplay}</div>
                </div>

                <div className="mb-2 border-b border-dashed border-black pb-2">
                    <p className="leading-tight"><strong>CTE:</strong> {parsedOrder.customerName}</p>
                    <p className="leading-tight"><strong>TEL:</strong> {parsedOrder.phone}</p>
                    <p className="leading-tight">
                        <strong>ENTREGA:</strong> {parsedOrder.deliveryMethod === 'delivery' ? `ENVÍO (${parsedOrder.address})` : 'RETIRO EN LOCAL'}
                    </p>
                    <p className="leading-tight"><strong>PAGO:</strong> {parsedOrder.paymentMethod === 'cash' ? 'EFECTIVO' : 'TRANSFERENCIA'}</p>
                </div>

                <div className="text-center font-bold border-y-2 border-black py-1 mb-2 uppercase">
                    *** {parsedOrder.deliveryMethod === 'delivery' ? 'PARA ENVIAR' : 'PARA RETIRAR'} ***
                </div>
                
                <div className="space-y-2 mb-4 border-b-2 border-black pb-4">
                    {parsedOrder.items.map((item, i) => {
                        // Limpiar precio del nombre
                        let textDisplay = item.name.replace(/\[\$[\d\.\-]+\]/g, '').trim();
                        
                        // Detectar y eliminar duplicación si el texto ya dice "1x " o "2 x " al principio
                        const embeddedQtyMatch = textDisplay.match(/^(\d+)\s*x\s+/i);
                        
                        if (embeddedQtyMatch) {
                            // Quitamos "Nx " del nombre para que no se imprima doble
                            textDisplay = textDisplay.replace(/^(\d+)\s*x\s+/i, '').trim();
                        }

                        // Determinar la cantidad real a mostrar
                        let quantityDisplay = item.quantity;
                        
                        // Si la cantidad parseada es 0 (ej: pedido directo sin procesar cantidad), 
                        // pero el texto decía "2x", usamos el 2.
                        if (quantityDisplay === 0 && embeddedQtyMatch) {
                            quantityDisplay = parseInt(embeddedQtyMatch[1], 10);
                        }
                        
                        // Fallback por seguridad
                        if (quantityDisplay <= 0) quantityDisplay = 1;

                        return (
                            <div key={i} className="flex gap-2 items-start">
                                <span className="font-black text-lg">{quantityDisplay}x</span>
                                <span className="font-bold text-lg leading-tight flex-grow">{textDisplay}</span>
                            </div>
                        );
                    })}
                </div>

                {parsedOrder.notes && (
                    <div className="bg-gray-100 border border-black p-2 font-bold mb-4 text-center text-sm uppercase">
                        NOTA: {parsedOrder.notes}
                    </div>
                )}

                <div className="flex justify-between items-end mt-4">
                    <div className="text-xs">
                        {parsedOrder.items.length} Items
                    </div>
                    <div className="text-right">
                        <p className="text-sm">Total a Pagar:</p>
                        <p className="text-3xl font-black">${parsedOrder.declaredTotal.toFixed(2)}</p>
                    </div>
                </div>

                <div className="text-center text-[10px] mt-6 pt-2 border-t border-dashed border-gray-400">
                    Gracias por su compra
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-start z-50 overflow-y-auto pt-4 sm:pt-10">
            {/* UI DE LA PANTALLA */}
            <div className="bg-brand-card rounded-lg w-full max-w-6xl p-4 sm:p-6 text-white shadow-2xl mb-10 flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        🖨️ {autoPrint ? 'Imprimiendo...' : (directOrderData ? 'Imprimir Pedido' : 'Auditor e Impresora')}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-grow overflow-hidden">
                    <div className={`flex flex-col h-full overflow-hidden ${directOrderData ? 'col-span-2' : ''}`}>
                        {parsedOrder ? (
                            <div className="h-full flex flex-col bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
                                {/* VISTA PREVIA VISUAL (Sirve de fuente para la impresión) */}
                                <div className="flex-grow p-4 overflow-y-auto font-mono text-sm bg-white text-black m-4 rounded shadow relative">
                                    <div className="absolute top-0 right-0 bg-yellow-200 text-black px-2 py-1 text-xs font-bold border-l border-b border-black">
                                        Vista: {paperFormat.toUpperCase()}
                                    </div>
                                    {renderPrintableContent()}
                                </div>

                                {/* CONTROLES */}
                                <div className="p-4 border-t border-gray-700 bg-gray-800">
                                    <div className="flex justify-between items-center mb-4 bg-black/30 p-2 rounded">
                                        <label className="text-sm font-bold text-gray-300 mr-2">Formato de Papel:</label>
                                        <select 
                                            value={paperFormat} 
                                            onChange={handleFormatChange}
                                            className="bg-gray-700 text-white rounded p-1 text-sm border border-gray-500 cursor-pointer"
                                        >
                                            <option value="80mm">Ticket Térmico (80mm)</option>
                                            <option value="a5">Media Hoja (A5)</option>
                                            <option value="a4">Hoja Completa (A4)</option>
                                        </select>
                                    </div>

                                    <div className="flex justify-between items-center mb-3">
                                        <div>
                                            <p className="text-gray-400 text-xs">Estado</p>
                                            {feedbackMessage ? (
                                                <p className="text-green-400 font-bold animate-pulse">{feedbackMessage}</p>
                                            ) : (
                                                <p className="text-white font-bold">Listo para imprimir</p>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <p className="text-xs text-yellow-500 mb-2 text-center">
                                        ℹ️ Se abrirá una nueva ventana. Si no abre, revisa si tienes bloqueadas las ventanas emergentes.
                                    </p>

                                    <div className="flex gap-3 flex-wrap">
                                        <button onClick={onClose} className="px-4 py-3 rounded-lg font-bold bg-gray-700 hover:bg-gray-600 text-white">Cerrar</button>
                                        
                                        <button 
                                            onClick={handlePrintOnly} 
                                            className="px-6 py-3 rounded-lg font-bold bg-yellow-600 hover:bg-yellow-500 text-black shadow-lg flex items-center gap-2 transform active:scale-95 transition-all"
                                        >
                                            <span className="text-xl">🖨️</span> Imprimir
                                        </button>

                                        {directOrderData && !autoPrint && (
                                            <>
                                                <button 
                                                    onClick={handleSaveOnly} 
                                                    disabled={isProcessing}
                                                    className="px-4 py-3 rounded-lg font-bold bg-cyan-600 hover:bg-cyan-500 text-white disabled:bg-gray-500 disabled:cursor-wait"
                                                >
                                                    {isProcessing ? '...' : '💾 Guardar'}
                                                </button>
                                                <button 
                                                    onClick={handlePrintAndSave} 
                                                    disabled={isProcessing}
                                                    className="flex-grow py-3 rounded-lg font-bold text-lg bg-brand-primary text-brand-dark hover:bg-brand-secondary shadow-lg transition-colors disabled:bg-gray-500 disabled:cursor-wait"
                                                >
                                                    {isProcessing ? '...' : '🚀 Imprimir y Guardar'}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-500 border-2 border-dashed border-gray-700 rounded-lg">
                                <LoadingSpinner />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TicketPrinterModal;
