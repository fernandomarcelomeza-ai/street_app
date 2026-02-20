
import React, { useState, useEffect } from 'react';

interface ProfitCalculatorModalProps {
    onClose: () => void;
}

const PLATFORMS = [
    { name: 'Mostrador', defaultFee: 0, color: 'bg-green-600' },
    { name: 'PedidosYa', defaultFee: 30, color: 'bg-red-600' },
    { name: 'Rappi', defaultFee: 25, color: 'bg-orange-500' },
    { name: 'Uber Eats', defaultFee: 28, color: 'bg-black' }
];

const ProfitCalculatorModal: React.FC<ProfitCalculatorModalProps> = ({ onClose }) => {
    // MODOS: price (fijar venta), unit (costo unitario por bulto)
    const [mode, setMode] = useState<'price' | 'unit'>('price');

    // ESTADOS MODO PRECIO (FORWARD)
    const [cost, setCost] = useState<string>('');
    const [margin, setMargin] = useState<number>(50);
    const [selectedPlatform, setSelectedPlatform] = useState(PLATFORMS[1]);
    const [fee, setFee] = useState<number>(30);

    // ESTADOS MODO COSTO UNITARIO (BULTO)
    const [packPrice, setPackPrice] = useState<string>('');
    const [packUnits, setPackUnits] = useState<string>('');

    // --- CÁLCULOS MODO PRECIO ---
    const handlePlatformChange = (p: typeof PLATFORMS[0]) => {
        setSelectedPlatform(p);
        setFee(p.defaultFee);
    };
    const numCost = parseFloat(cost) || 0;
    const targetProfit = numCost * (margin / 100);
    const targetNetEntry = numCost + targetProfit;
    let finalPrice = 0;
    if (fee < 100) {
        finalPrice = targetNetEntry / (1 - (fee / 100));
    }
    const feeAmount = finalPrice * (fee / 100);

    // --- CÁLCULOS MODO UNITARIO ---
    const numPackPrice = parseFloat(packPrice) || 0;
    const numPackUnits = parseFloat(packUnits) || 1;
    const unitCostExact = numPackPrice / numPackUnits;
    const unitCostRounded = Math.ceil(unitCostExact); // Redondeo hacia arriba para seguridad

    return (
        <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-[70] p-4 animate-fadeIn backdrop-blur-sm">
            <div className="bg-brand-card w-full max-w-2xl rounded-2xl border border-gray-600 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                
                {/* HEADER */}
                <div className="bg-gray-800 p-4 border-b border-gray-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        🖨️ Calculadora de Negocio
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                </div>

                {/* TABS SELECTOR - GRID LAYOUT PARA EVITAR CORTE */}
                <div className="grid grid-cols-2 border-b border-gray-700 bg-gray-900 w-full">
                    <button 
                        onClick={() => setMode('price')}
                        className={`py-4 px-2 text-xs md:text-sm font-bold uppercase transition-colors whitespace-nowrap text-center ${mode === 'price' ? 'bg-brand-primary text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                        Fijar Precio
                    </button>
                    <button 
                        onClick={() => setMode('unit')}
                        className={`py-4 px-2 text-xs md:text-sm font-bold uppercase transition-colors whitespace-nowrap text-center ${mode === 'unit' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                        Costo x Unidad
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-6 flex-grow">
                    
                    {/* --- MODO 1: FIJAR PRECIO (APPS) --- */}
                    {mode === 'price' && (
                        <div className="animate-fadeIn space-y-6">
                            {/* SECCIÓN 1: COSTOS Y MARGEN */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-black text-gray-400 uppercase mb-1">Costo del Plato ($)</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-3 text-gray-500">$</span>
                                            <input 
                                                type="number" 
                                                value={cost} 
                                                onChange={e => setCost(e.target.value)} 
                                                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 pl-8 text-white font-bold text-lg focus:border-brand-primary outline-none"
                                                placeholder="Ej: 4000"
                                                autoFocus
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between mb-1">
                                            <label className="text-xs font-black text-gray-400 uppercase">Tu Ganancia Deseada (%)</label>
                                            <span className="text-xs font-bold text-green-400">{margin}%</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="0" max="200" step="5"
                                            value={margin} 
                                            onChange={e => setMargin(parseFloat(e.target.value))} 
                                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
                                        />
                                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                                            <span>Solo costo (0%)</span>
                                            <span>Duplicar (100%)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* RESULTADO INTERMEDIO: MI OBJETIVO */}
                                <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700 flex flex-col justify-between h-full">
                                    <div className="mb-2">
                                        <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-1">Objetivo: Dinero en Mano</p>
                                        <p className="text-2xl font-black text-white border-b border-gray-700 pb-2">${targetNetEntry.toFixed(2)}</p>
                                    </div>
                                    
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-gray-900 p-2 rounded-lg border border-gray-600">
                                            <p className="text-[9px] text-gray-500 uppercase font-bold">Recuperas Costo</p>
                                            <p className="text-sm font-bold text-gray-300">${numCost.toFixed(2)}</p>
                                        </div>
                                        <div className="flex-1 bg-green-900/30 p-2 rounded-lg border border-green-600/50">
                                            <p className="text-[9px] text-green-400 uppercase font-black">Tu Ganancia Real</p>
                                            <p className="text-xl font-black text-green-400">+${targetProfit.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-gray-700" />

                            {/* SECCIÓN 2: PLATAFORMA */}
                            <div>
                                <label className="block text-xs font-black text-gray-400 uppercase mb-3">¿Dónde vas a venderlo?</label>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {PLATFORMS.map(p => (
                                        <button
                                            key={p.name}
                                            onClick={() => handlePlatformChange(p)}
                                            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all flex items-center gap-2 border-2 ${selectedPlatform.name === p.name ? `border-white ${p.color} text-white shadow-lg scale-105` : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-500'}`}
                                        >
                                            {p.name}
                                        </button>
                                    ))}
                                </div>
                                
                                <div className="flex items-center gap-3 bg-gray-900 p-3 rounded-lg border border-gray-700 w-fit">
                                    <label className="text-xs text-gray-400 whitespace-nowrap">Comisión que te cobran (%):</label>
                                    <input 
                                        type="number" 
                                        value={fee} 
                                        onChange={e => setFee(parseFloat(e.target.value))} 
                                        className="w-16 bg-black border border-gray-600 rounded p-1 text-center text-white font-bold text-sm"
                                    />
                                </div>
                            </div>

                            {/* SECCIÓN 3: RESULTADO FINAL (LA MAGIA) */}
                            <div className="bg-gray-800 p-6 rounded-2xl border-2 border-brand-primary shadow-[0_0_30px_rgba(234,0,41,0.1)] relative overflow-hidden">
                                <div className="absolute top-0 right-0 bg-brand-primary text-white text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                                    Precio a Publicar
                                </div>

                                <div className="text-center mb-6">
                                    <p className="text-sm text-gray-400 font-medium mb-1">Debes poner este precio en la App:</p>
                                    <div className="text-5xl md:text-6xl font-black text-white tracking-tighter">
                                        ${finalPrice.toFixed(0)}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">(${finalPrice.toFixed(2)} exacto)</p>
                                </div>

                                {/* DESGLOSE REAL (VERIFICACIÓN) */}
                                <div className="bg-black/30 p-4 rounded-xl border border-gray-600 font-mono text-sm space-y-2">
                                    <p className="text-[10px] text-gray-500 uppercase font-bold text-center mb-2">🔎 PRUEBA DE FUEGO (VERIFICACIÓN)</p>
                                    
                                    <div className="flex justify-between text-white">
                                        <span>Precio Venta App:</span>
                                        <span>${finalPrice.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-red-400">
                                        <span>- Comisión App ({fee}%):</span>
                                        <span>-${feeAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="border-t border-gray-600 my-1"></div>
                                    <div className="flex justify-between text-green-400 font-bold">
                                        <span>= Te entra al bolsillo:</span>
                                        <span>${targetNetEntry.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-400 text-xs">
                                        <span>- Tu Costo Original:</span>
                                        <span>-${numCost.toFixed(2)}</span>
                                    </div>
                                    <div className="border-t border-gray-600 my-1"></div>
                                    <div className="flex justify-between text-yellow-400 font-black text-base">
                                        <span>= TU GANANCIA REAL:</span>
                                        <span>${targetProfit.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- MODO 3: COSTO UNITARIO (NUEVO) --- */}
                    {mode === 'unit' && (
                        <div className="animate-fadeIn space-y-6">
                            <div className="bg-cyan-900/20 p-4 rounded-xl border border-cyan-500/30 text-center mb-4">
                                <p className="text-cyan-200 text-sm font-medium">
                                    Calcula cuánto te cuesta cada producto individual cuando compras por bulto o pack cerrado.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-black text-gray-400 uppercase mb-1">Costo Total del Pack ($)</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-3 text-gray-500">$</span>
                                            <input 
                                                type="number" 
                                                value={packPrice} 
                                                onChange={e => setPackPrice(e.target.value)} 
                                                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 pl-8 text-white font-bold text-lg focus:border-cyan-500 outline-none"
                                                placeholder="Ej: 24000"
                                                autoFocus
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-gray-400 uppercase mb-1">Cantidad de Unidades</label>
                                        <input 
                                            type="number" 
                                            value={packUnits} 
                                            onChange={e => setPackUnits(e.target.value)} 
                                            className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-bold text-lg focus:border-cyan-500 outline-none"
                                            placeholder="Ej: 24"
                                        />
                                    </div>
                                </div>

                                {/* RESULTADO UNITARIO */}
                                <div className="bg-gray-800 p-6 rounded-2xl border-2 border-cyan-500 shadow-[0_0_30px_rgba(6,182,212,0.15)] flex flex-col justify-center items-center h-full">
                                    <p className="text-xs text-cyan-400 uppercase font-black tracking-widest mb-2">Costo por Unidad</p>
                                    
                                    <div className="text-5xl font-black text-white tracking-tighter mb-1">
                                        ${unitCostExact > 0 ? unitCostRounded.toFixed(2) : '0.00'}
                                    </div>
                                    
                                    {unitCostExact > 0 && unitCostExact !== unitCostRounded && (
                                        <p className="text-xs text-gray-500 font-mono mt-1">Exacto: ${unitCostExact.toFixed(4)}</p>
                                    )}

                                    <div className="mt-6 w-full bg-cyan-900/20 p-3 rounded-lg border border-cyan-800 text-center">
                                        <p className="text-[10px] text-cyan-300 font-bold uppercase mb-1">Dato para tu Catálogo</p>
                                        <p className="text-xs text-gray-300">
                                            Ingresa este valor en el campo <span className="text-white font-bold border-b border-white">Costo</span> de tu producto.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                </div>

                <div className="p-4 bg-gray-900 border-t border-gray-700 flex justify-end gap-3">
                    <button onClick={onClose} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl w-full">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProfitCalculatorModal;
