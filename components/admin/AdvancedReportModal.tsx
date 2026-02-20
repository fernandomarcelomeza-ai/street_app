
import React, { useState, useMemo } from 'react';
import { SaleRecord, ExpenseRecord, ExpenseType, Product } from '../../types';

interface AdvancedReportModalProps {
    onClose: () => void;
    sales: SaleRecord[];
    expenses: ExpenseRecord[];
    categoryMetadata?: Record<string, { type: ExpenseType }>;
    products?: Product[];
}

const AdvancedReportModal: React.FC<AdvancedReportModalProps> = ({ onClose, sales, expenses, categoryMetadata, products = [] }) => {
    // Fechas por defecto: Principio de mes hasta hoy
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(firstDay);
    const [endDate, setEndDate] = useState(today);
    const [selectedPlatform, setSelectedPlatform] = useState('all');
    const [isAnalyzed, setIsAnalyzed] = useState(false);

    // Obtener lista única de plataformas/clientes para el filtro
    const uniquePlatforms = useMemo(() => {
        const names = new Set(sales.map(s => s.customerName));
        return Array.from(names).sort();
    }, [sales]);

    // Estados para los resultados del análisis
    const [results, setResults] = useState({
        totalSales: 0,
        totalCost: 0,
        totalExpenses: 0,
        operationalExpenses: 0,
        stockPurchases: 0,
        variableExpenses: 0, // NUEVO
        fixedExpenses: 0,    // NUEVO
        contributionMargin: 0, // NUEVO
        netProfit: 0,
        orderCount: 0,
        salesByPlatform: [] as { name: string, total: number, count: number, percent: number, details?: { name: string, total: number, count: number, percent: number }[] }[],
        salesByProductCategory: [] as { name: string, total: number, percent: number }[],
        expensesByCategory: [] as { name: string, total: number, percent: number }[],
        productBreakdown: [] as { category: string, totalQuantity: number, totalAmount: number, items: { name: string, quantity: number, total: number }[] }[]
    });

    const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

    const handleAnalyze = () => {
        // Convertir strings de fecha a timestamps para comparar
        // Start: 00:00:00 del día seleccionado
        const startTs = new Date(startDate + 'T00:00:00').getTime();
        // End: 23:59:59 del día seleccionado
        const endTs = new Date(endDate + 'T23:59:59').getTime();

        // 1. FILTRAR VENTAS
        const filteredSales = sales.filter(s => {
            const ts = typeof s.timestamp === 'string' ? Number(s.timestamp) : s.timestamp;
            const matchesDate = ts >= startTs && ts <= endTs;
            const matchesPlatform = selectedPlatform === 'all' || s.customerName === selectedPlatform;
            return matchesDate && matchesPlatform;
        });

        // 2. FILTRAR GASTOS (Los gastos son globales, pero filtramos por fecha)
        // Nota: Si seleccionas una plataforma específica, los gastos globales siguen restando al beneficio neto general,
        // pero visualmente separaremos ingresos de esa plataforma vs gastos totales del periodo.
        const filteredExpenses = expenses.filter(e => {
            const ts = typeof e.timestamp === 'string' ? Number(e.timestamp) : e.timestamp;
            return ts >= startTs && ts <= endTs;
        });

        // 3. CALCULAR TOTALES
        const totalSales = filteredSales.reduce((sum, s) => sum + s.total, 0);
        const totalCost = filteredSales.reduce((sum, s) => sum + (s.cost || 0), 0);
        
        // CLASIFICACIÓN DE GASTOS (FIJOS vs VARIABLES)
        let variableExpenses = 0;
        let fixedExpenses = 0;
        let stockPurchases = 0;

        // 1. Sumar gastos reales registrados
        filteredExpenses.forEach(e => {
            const metadata = categoryMetadata?.[e.category];
            const type = metadata?.type || 'fixed'; 
            
            if (e.category === 'Mercadería') {
                stockPurchases += e.amount;
            } else {
                if (type === 'variable') {
                    variableExpenses += e.amount;
                } else {
                    fixedExpenses += e.amount;
                }
            }
        });

        // 2. Sumar gastos fijos mensuales proyectados (prorrateados o totales según lógica)
        // Por ahora, sumamos el monto mensual completo si no hay gastos registrados de esa categoría en este mes,
        // O podríamos simplemente mostrarlo como referencia.
        // DECISIÓN: Para el reporte de "Resultado Neto", usamos SOLO lo que realmente se pagó (flujo de caja).
        // Pero para el "Punto de Equilibrio", usamos la estructura de costos teórica (Monthly Amounts).
        
        let theoreticalFixedExpenses = 0;
        if (categoryMetadata) {
            Object.values(categoryMetadata).forEach(meta => {
                if (meta.type === 'fixed' && meta.monthlyAmount) {
                    theoreticalFixedExpenses += meta.monthlyAmount;
                }
            });
        }
        
        // Si no hay estructura teórica definida, usamos los gastos reales como proxy
        if (theoreticalFixedExpenses === 0) {
            theoreticalFixedExpenses = fixedExpenses;
        }

        const operationalExpenses = variableExpenses + fixedExpenses;
        const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

        // MARGEN DE CONTRIBUCIÓN = Ventas - Costo Mercadería (COGS) - Gastos Variables
        const contributionMargin = totalSales - totalCost - variableExpenses;
        const contributionMarginPercent = totalSales > 0 ? (contributionMargin / totalSales) * 100 : 0;

        // BENEFICIO NETO = Margen de Contribución - Gastos Fijos REALES
        const netProfit = contributionMargin - fixedExpenses;
        const netProfitPercent = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

        // PUNTO DE EQUILIBRIO (Usando Estructura Teórica para ser más útil)
        // PE = Costos Fijos Teóricos / (Margen Contribución / Ventas)
        const cmRatio = totalSales > 0 ? contributionMargin / totalSales : 0;
        const breakEvenPoint = cmRatio > 0 ? theoreticalFixedExpenses / cmRatio : 0;

        // 4. AGRUPAR VENTAS POR PLATAFORMA (Para gráfico de barras)
        const salesMap = new Map<string, { total: number, count: number, details: Map<string, { total: number, count: number }> }>();
        const EXTERNAL_APPS = ['PedidosYa', 'Rappi', 'Uber Eats'];

        filteredSales.forEach(s => {
            let channelName = s.customerName;
            let isExternal = EXTERNAL_APPS.includes(channelName);
            
            // Agrupar todo lo que no sea App Externa bajo "Ventas App Street Monkey"
            let groupName = isExternal ? channelName : 'Ventas App Street Monkey';

            if (!salesMap.has(groupName)) {
                salesMap.set(groupName, { total: 0, count: 0, details: new Map() });
            }
            
            const group = salesMap.get(groupName)!;
            group.total += s.total;
            group.count += 1;

            // Si es la categoría agrupada, guardamos el detalle
            if (!isExternal) {
                 const detailName = s.customerName;
                 const detail = group.details.get(detailName) || { total: 0, count: 0 };
                 group.details.set(detailName, {
                     total: detail.total + s.total,
                     count: detail.count + 1
                 });
            }
        });

        const salesByPlatform = Array.from(salesMap.entries())
            .map(([name, data]) => ({
                name,
                total: data.total,
                count: data.count,
                percent: totalSales > 0 ? (data.total / totalSales) * 100 : 0,
                details: data.details.size > 0 ? Array.from(data.details.entries()).map(([dName, dData]) => ({
                    name: dName,
                    total: dData.total,
                    count: dData.count,
                    percent: data.total > 0 ? (dData.total / data.total) * 100 : 0
                })).sort((a, b) => b.total - a.total) : undefined
            }))
            .sort((a, b) => b.total - a.total);

        // 5. AGRUPAR VENTAS POR CATEGORÍA DE PRODUCTO (NUEVO)
        const productCategoryMap = new Map<string, number>();
        filteredSales.forEach(s => {
            if (s.categoryBreakdown) {
                Object.entries(s.categoryBreakdown).forEach(([cat, amount]) => {
                    const current = productCategoryMap.get(cat) || 0;
                    productCategoryMap.set(cat, current + amount);
                });
            } else {
                // Si no tiene desglose, lo mandamos a "Sin Categorizar" o "General"
                // Opcional: Podríamos intentar adivinar, pero mejor ser explícitos
                const current = productCategoryMap.get('General') || 0;
                productCategoryMap.set('General', current + s.total);
            }
        });

        const salesByProductCategory = Array.from(productCategoryMap.entries())
            .map(([name, total]) => ({
                name,
                total,
                percent: totalSales > 0 ? (total / totalSales) * 100 : 0
            }))
            .sort((a, b) => b.total - a.total);

        // 6. AGRUPAR GASTOS POR CATEGORÍA
        const expenseMap = new Map<string, number>();
        filteredExpenses.forEach(e => {
            const current = expenseMap.get(e.category) || 0;
            expenseMap.set(e.category, current + e.amount);
        });

        const expensesByCategory = Array.from(expenseMap.entries())
            .map(([name, total]) => ({
                name,
                total,
                percent: totalExpenses > 0 ? (total / totalExpenses) * 100 : 0
            }))
            .sort((a, b) => b.total - a.total);

        // 7. DESGLOSE DETALLADO DE PRODUCTOS (PARSING TEXT)
        const productBreakdownMap = new Map<string, Map<string, { quantity: number, total: number }>>();
        
        filteredSales.forEach(s => {
            if (!s.itemsSummary) return;
            
            const lines = s.itemsSummary.split('\n');
            lines.forEach(line => {
                let qty = 1;
                let nameRaw = line.trim();
                let lineTotal = 0;
                let priceFound = false;

                // 1. Limpieza inicial de símbolos al principio (•, -, espacios)
                nameRaw = nameRaw.replace(/^[\s•\-\.]+/g, '');

                // 2. Intentar extraer cantidad explícita (ej: "2x", "2 x")
                const quantityMatch = nameRaw.match(/^(\d+)\s*[xX]\s+(.+)/);
                if (quantityMatch) {
                    qty = parseInt(quantityMatch[1], 10);
                    nameRaw = quantityMatch[2].trim();
                }

                // 3. Intentar extraer precio explícito en el texto (ej: "($8400)", "$8400")
                // Esto es útil para promos donde el precio difiere del catálogo
                const priceMatch = nameRaw.match(/[\(\[]?\$?(\d+([.,]\d+)?)[\)\]]?\.?$/);
                if (priceMatch) {
                    lineTotal = parseFloat(priceMatch[1].replace(',', '.'));
                    priceFound = true;
                    // Quitamos el precio del nombre para que coincida con el catálogo
                    nameRaw = nameRaw.replace(/[\(\[]?\$?(\d+([.,]\d+)?)[\)\]]?\.?$/, '').trim();
                }

                // 4. Limpieza final de basura (puntos suspensivos, corchetes de metadatos)
                nameRaw = nameRaw.replace(/\.\.\.$/, '');
                nameRaw = nameRaw.replace(/\s*\[Bruto:.*\]$/, '');
                nameRaw = nameRaw.trim();

                // Si no queda nombre válido, saltar
                if (!nameRaw || nameRaw.startsWith('Com:') || nameRaw.startsWith('Descuento -')) return;

                // 5. Buscar categoría en el catálogo
                const product = products.find(p => p.name.toLowerCase() === nameRaw.toLowerCase()) || 
                                products.find(p => p.name.toLowerCase().includes(nameRaw.toLowerCase()));
                
                const category = product?.category || 'Otros';
                
                // Si no encontramos precio en el texto, usamos el del catálogo * cantidad
                if (!priceFound) {
                    const unitPrice = product?.price || 0;
                    lineTotal = unitPrice * qty;
                }

                if (!productBreakdownMap.has(category)) {
                    productBreakdownMap.set(category, new Map());
                }
                
                const catMap = productBreakdownMap.get(category)!;
                // Usamos el nombre limpio (o el del producto oficial si existe) para agrupar
                const finalName = product?.name || nameRaw;
                const currentItem = catMap.get(finalName) || { quantity: 0, total: 0 };
                
                catMap.set(finalName, {
                    quantity: currentItem.quantity + qty,
                    total: currentItem.total + lineTotal
                });
            });
        });

        const productBreakdown = Array.from(productBreakdownMap.entries()).map(([category, itemsMap]) => {
            const items = Array.from(itemsMap.entries()).map(([name, data]) => ({
                name,
                quantity: data.quantity,
                total: data.total
            })).sort((a, b) => b.quantity - a.quantity);

            const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
            const totalAmount = items.reduce((sum, i) => sum + i.total, 0);

            return {
                category,
                totalQuantity,
                totalAmount,
                items
            };
        }).sort((a, b) => b.totalAmount - a.totalAmount);

        setResults({
            totalSales,
            totalCost,
            totalExpenses,
            operationalExpenses,
            stockPurchases,
            variableExpenses,
            fixedExpenses,
            contributionMargin,
            contributionMarginPercent,
            breakEvenPoint,
            netProfit,
            netProfitPercent,
            orderCount: filteredSales.length,
            salesByPlatform,
            salesByProductCategory,
            expensesByCategory,
            productBreakdown
        });

        setIsAnalyzed(true);
    };

    const downloadReport = () => {
        if (!isAnalyzed) return;
        
        let csv = `REPORTE AVANZADO\nDesde: ${startDate}\nHasta: ${endDate}\nPlataforma: ${selectedPlatform === 'all' ? 'Todas' : selectedPlatform}\n\n`;
        
        csv += `RESUMEN\n`;
        csv += `Ventas Brutas,${results.totalSales}\n`;
        csv += `Costo Mercaderia (Teorico),${results.totalCost}\n`;
        csv += `Gastos Operativos (Sin Stock),${results.operationalExpenses}\n`;
        csv += `Compras de Stock (Flujo Caja),${results.stockPurchases}\n`;
        csv += `GANANCIA NETA,${results.netProfit}\n\n`;

        csv += `DESGLOSE VENTAS POR CANAL\nPlataforma,Cantidad,Monto,%\n`;
        results.salesByPlatform.forEach(item => {
            csv += `"${item.name}",${item.count},${item.total},${item.percent.toFixed(2)}%\n`;
        });

        csv += `\nDESGLOSE VENTAS POR PRODUCTO\nCategoria,Monto,%\n`;
        results.salesByProductCategory.forEach(item => {
            csv += `"${item.name}",${item.total},${item.percent.toFixed(2)}%\n`;
        });

        csv += `\nDESGLOSE GASTOS\nCategoria,Monto,%\n`;
        results.expensesByCategory.forEach(item => {
            csv += `"${item.name}",${item.total},${item.percent.toFixed(2)}%\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Reporte_Avanzado_${startDate}_${endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="fixed inset-0 bg-black/95 z-[80] flex justify-center items-start overflow-y-auto p-4 animate-fadeIn">
            <div className="bg-brand-card w-full max-w-4xl rounded-2xl border border-gray-600 shadow-2xl mt-10 mb-20 flex flex-col relative">
                
                {/* HEADER */}
                <div className="bg-gray-800 p-6 rounded-t-2xl border-b border-gray-700 flex justify-between items-center sticky top-0 z-10">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                            📊 Reporte Avanzado
                        </h2>
                        <p className="text-xs text-gray-400">Analiza el rendimiento por fechas y categorías.</p>
                    </div>
                    <button onClick={onClose} className="bg-gray-700 hover:bg-gray-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors">
                        ✕
                    </button>
                </div>

                <div className="p-6 space-y-8">
                    
                    {/* FILTROS */}
                    <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-700">
                        <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
                            <button onClick={() => {
                                const d = new Date();
                                setStartDate(d.toISOString().split('T')[0]);
                                setEndDate(d.toISOString().split('T')[0]);
                            }} className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded text-xs text-gray-300 font-bold border border-gray-600">Hoy</button>
                            <button onClick={() => {
                                const d = new Date();
                                d.setDate(1);
                                setStartDate(d.toISOString().split('T')[0]);
                                setEndDate(new Date().toISOString().split('T')[0]);
                            }} className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded text-xs text-gray-300 font-bold border border-gray-600">Este Mes</button>
                            <button onClick={() => {
                                const d = new Date();
                                d.setMonth(d.getMonth() - 1);
                                d.setDate(1);
                                const e = new Date();
                                e.setDate(0);
                                setStartDate(d.toISOString().split('T')[0]);
                                setEndDate(e.toISOString().split('T')[0]);
                            }} className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded text-xs text-gray-300 font-bold border border-gray-600">Mes Pasado</button>
                             <button onClick={() => {
                                const d = new Date();
                                d.setFullYear(d.getFullYear(), 0, 1);
                                setStartDate(d.toISOString().split('T')[0]);
                                setEndDate(new Date().toISOString().split('T')[0]);
                            }} className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded text-xs text-gray-300 font-bold border border-gray-600">Este Año</button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Desde</label>
                                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-white text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Hasta</label>
                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-white text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Plataforma / Canal</label>
                                <select value={selectedPlatform} onChange={e => setSelectedPlatform(e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-white text-sm">
                                    <option value="all">Todas</option>
                                    {uniquePlatforms.map(p => (
                                        <option key={p} value={p}>{p}</option>
                                    ))}
                                </select>
                            </div>
                            <button 
                                onClick={handleAnalyze}
                                className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg shadow-lg active:scale-95 transition-all h-10"
                            >
                                🔎 ANALIZAR
                            </button>
                        </div>
                    </div>

                    {isAnalyzed && (
                        <div className="space-y-8 animate-fadeIn">
                            
                            {/* TARJETAS DE RESUMEN */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                                    <p className="text-gray-400 text-xs font-bold uppercase">Ventas Brutas</p>
                                    <p className="text-2xl font-black text-green-400">${results.totalSales.toFixed(0)}</p>
                                    <p className="text-[10px] text-gray-500">{results.orderCount} pedidos</p>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                                    <p className="text-gray-400 text-xs font-bold uppercase">Costos Variables</p>
                                    <p className="text-2xl font-black text-red-300">-${(results.totalCost + results.variableExpenses).toFixed(0)}</p>
                                    <p className="text-[9px] text-gray-500">Mercadería + Var.</p>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                                    <p className="text-gray-400 text-xs font-bold uppercase">Margen Contrib.</p>
                                    <p className="text-2xl font-black text-blue-300">${results.contributionMargin.toFixed(0)}</p>
                                    <p className="text-[10px] text-blue-400 font-bold">{results.contributionMarginPercent.toFixed(1)}% de ventas</p>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                                    <p className="text-gray-400 text-xs font-bold uppercase">Gastos Fijos</p>
                                    <p className="text-2xl font-black text-orange-400">-${results.fixedExpenses.toFixed(0)}</p>
                                    <p className="text-[10px] text-gray-500">Estructura</p>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                                    <p className="text-gray-400 text-xs font-bold uppercase">Punto Equilibrio</p>
                                    <p className="text-2xl font-black text-purple-300">${results.breakEvenPoint.toFixed(0)}</p>
                                    <p className="text-[10px] text-gray-500">Meta para cubrir fijos</p>
                                </div>
                                <div className={`p-4 rounded-xl border-2 col-span-2 md:col-span-3 ${results.netProfit >= 0 ? 'bg-blue-900/20 border-blue-500' : 'bg-red-900/20 border-red-500'}`}>
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className="text-gray-300 text-xs font-black uppercase tracking-widest">Resultado Neto</p>
                                            <p className={`text-4xl font-black ${results.netProfit >= 0 ? 'text-blue-300' : 'text-red-400'}`}>${results.netProfit.toFixed(0)}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className={`text-xl font-bold ${results.netProfitPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                {results.netProfitPercent.toFixed(1)}%
                                            </p>
                                            <p className="text-[10px] text-gray-400 uppercase">Rentabilidad</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                
                                {/* GRÁFICO DE BARRAS: INGRESOS POR CANAL */}
                                <div className="bg-gray-800 p-5 rounded-xl border border-gray-700">
                                    <h3 className="text-green-400 font-bold mb-4 flex items-center gap-2 text-lg">
                                        📈 Ingresos por Canal
                                    </h3>
                                    {results.salesByPlatform.length === 0 ? (
                                        <p className="text-gray-500 text-sm text-center py-4">Sin datos de ventas.</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {results.salesByPlatform.map((item, idx) => (
                                                <div key={idx} className="bg-gray-900/30 p-2 rounded-lg">
                                                    <div 
                                                        className={`flex justify-between text-sm mb-1 ${item.details ? 'cursor-pointer hover:text-green-300' : ''}`}
                                                        onClick={() => item.details && setExpandedGroup(expandedGroup === item.name ? null : item.name)}
                                                    >
                                                        <span className="text-white font-bold flex items-center gap-1">
                                                            {item.details && (
                                                                <span className="text-[10px] text-gray-400">{expandedGroup === item.name ? '▼' : '▶'}</span>
                                                            )}
                                                            {item.name}
                                                        </span>
                                                        <span className="text-green-400 font-mono font-bold">${item.total.toFixed(0)} ({item.percent.toFixed(1)}%)</span>
                                                    </div>
                                                    <div className="w-full bg-gray-900 rounded-full h-3">
                                                        <div 
                                                            className="bg-green-600 h-3 rounded-full transition-all duration-1000" 
                                                            style={{ width: `${item.percent}%` }}
                                                        ></div>
                                                    </div>
                                                    <p className="text-[10px] text-gray-500 mt-0.5">{item.count} pedidos</p>

                                                    {/* DETALLES EXPANDIBLES */}
                                                    {item.details && expandedGroup === item.name && (
                                                        <div className="mt-2 pl-4 border-l-2 border-gray-700 space-y-2 animate-fadeIn">
                                                            {item.details.map((detail, dIdx) => (
                                                                <div key={dIdx}>
                                                                    <div className="flex justify-between text-xs text-gray-300">
                                                                        <span>{detail.name}</span>
                                                                        <span className="font-mono">${detail.total.toFixed(0)}</span>
                                                                    </div>
                                                                    <div className="w-full bg-gray-800 rounded-full h-1.5 mt-0.5">
                                                                        <div 
                                                                            className="bg-green-500/50 h-1.5 rounded-full" 
                                                                            style={{ width: `${detail.percent}%` }}
                                                                        ></div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* GRÁFICO DE BARRAS: INGRESOS POR PRODUCTO (NUEVO) */}
                                <div className="bg-gray-800 p-5 rounded-xl border border-gray-700">
                                    <h3 className="text-blue-400 font-bold mb-4 flex items-center gap-2 text-lg">
                                        🍔 Ingresos por Producto
                                    </h3>
                                    {results.salesByProductCategory.length === 0 ? (
                                        <p className="text-gray-500 text-sm text-center py-4">Sin datos de categorías.</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {results.salesByProductCategory.map((item, idx) => (
                                                <div key={idx}>
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-white font-bold">{item.name}</span>
                                                        <span className="text-blue-400 font-mono font-bold">${item.total.toFixed(0)} ({item.percent.toFixed(1)}%)</span>
                                                    </div>
                                                    <div className="w-full bg-gray-900 rounded-full h-3">
                                                        <div 
                                                            className="bg-blue-600 h-3 rounded-full transition-all duration-1000" 
                                                            style={{ width: `${item.percent}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* GRÁFICO DE BARRAS: GASTOS */}
                                <div className="bg-gray-800 p-5 rounded-xl border border-gray-700">
                                    <h3 className="text-red-400 font-bold mb-4 flex items-center gap-2 text-lg">
                                        📉 Gastos por Categoría
                                    </h3>
                                    {results.expensesByCategory.length === 0 ? (
                                        <p className="text-gray-500 text-sm text-center py-4">Sin gastos registrados.</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {results.expensesByCategory.map((item, idx) => (
                                                <div key={idx}>
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-white font-bold">{item.name}</span>
                                                        <span className="text-red-400 font-mono font-bold">${item.total.toFixed(0)} ({item.percent.toFixed(1)}%)</span>
                                                    </div>
                                                    <div className="w-full bg-gray-900 rounded-full h-3">
                                                        <div 
                                                            className="bg-red-600 h-3 rounded-full transition-all duration-1000" 
                                                            style={{ width: `${item.percent}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                            </div>

                            {/* NUEVA SECCIÓN: DETALLE DE PRODUCTOS VENDIDOS */}
                            <div className="bg-gray-800 p-5 rounded-xl border border-gray-700">
                                <h3 className="text-yellow-400 font-bold mb-4 flex items-center gap-2 text-lg">
                                    📦 Detalle de Productos Vendidos
                                </h3>
                                {results.productBreakdown.length === 0 ? (
                                    <p className="text-gray-500 text-sm text-center py-4">No se encontraron productos en el detalle de las ventas.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {results.productBreakdown.map((cat, idx) => (
                                            <div key={idx} className="bg-gray-900/40 rounded-lg overflow-hidden border border-gray-700">
                                                <div 
                                                    className="p-3 flex justify-between items-center cursor-pointer hover:bg-gray-800 transition-colors"
                                                    onClick={() => setExpandedCategory(expandedCategory === cat.category ? null : cat.category)}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-gray-400 text-xs">{expandedCategory === cat.category ? '▼' : '▶'}</span>
                                                        <span className="text-white font-bold text-sm">{cat.category}</span>
                                                        <span className="text-[10px] bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded-full">{cat.totalQuantity} un.</span>
                                                    </div>
                                                    <span className="text-yellow-400 font-mono font-bold text-sm">${cat.totalAmount.toFixed(0)}</span>
                                                </div>
                                                
                                                {expandedCategory === cat.category && (
                                                    <div className="bg-black/20 p-3 space-y-2 border-t border-gray-700 animate-fadeIn">
                                                        {cat.items.map((prod, pIdx) => (
                                                            <div key={pIdx} className="flex justify-between items-center text-xs border-b border-gray-800 pb-1 last:border-0 last:pb-0">
                                                                <span className="text-gray-300 pl-4">• {prod.name}</span>
                                                                <div className="flex gap-4">
                                                                    <span className="text-white font-bold">{prod.quantity} un.</span>
                                                                    <span className="text-gray-400 font-mono w-16 text-right">${prod.total.toFixed(0)}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="text-center pt-4 border-t border-gray-700">
                                <button 
                                    onClick={downloadReport}
                                    className="text-gray-400 hover:text-white text-sm font-bold flex items-center justify-center gap-2 mx-auto transition-colors"
                                >
                                    📥 Descargar CSV Detallado
                                </button>
                            </div>

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdvancedReportModal;
