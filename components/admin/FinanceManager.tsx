
import React, { useState, useMemo } from 'react';
import { SaleRecord, ExpenseRecord, EXPENSE_CATEGORIES, ExpenseType } from '../../types';
import { useAppState } from '../../hooks/useAppState';
import LoadingSpinner from '../common/LoadingSpinner';
import AdvancedReportModal from './AdvancedReportModal';

interface FinanceManagerProps {
    stats: any; 
    sales: SaleRecord[];
    expenses: ExpenseRecord[];
    onAddExpense: (expense: Omit<ExpenseRecord, 'id' | 'date' | 'timestamp'>) => void;
    onUpdateExpense: (expense: ExpenseRecord) => void;
    onAddSale: (sale: Omit<SaleRecord, 'id' | 'date' | 'timestamp'>) => void; 
    categories: string[];
    onAddCategory: (category: string, type: ExpenseType, monthlyAmount?: number) => void;
    onDeleteCategory: (category: string) => void;
    onEditGoals?: () => void;
}

const DEFAULT_COMMISSIONS: Record<string, number> = {
    'PedidosYa': 33,
    'Rappi': 25,
    'Uber Eats': 28,
    'Mostrador': 0
};

type TimeRange = 'today' | 'yesterday' | 'week' | 'month' | 'last_month';

const FinanceManager: React.FC<FinanceManagerProps> = ({ stats, sales, expenses, onAddExpense, onUpdateExpense, onAddSale, categories, onAddCategory, onDeleteCategory, onEditGoals }) => {
    const { state } = useAppState();
    const [activeForm, setActiveForm] = useState<'sale' | 'expense'>('sale');
    const [selectedRange, setSelectedRange] = useState<TimeRange>('today');
    const [successMsg, setSuccessMsg] = useState('');
    const [isAdvancedReportOpen, setIsAdvancedReportOpen] = useState(false);

    // EDIT STATE
    const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

    // FORMS STATE
    const [newExpense, setNewExpense] = useState({ description: '', amount: 0, category: categories[0] || 'Varios' });
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newCategoryType, setNewCategoryType] = useState<ExpenseType>('fixed');
    const [newCategoryMonthlyAmount, setNewCategoryMonthlyAmount] = useState<string>(''); // NEW: Monthly Amount
    
    const [saleDesc, setSaleDesc] = useState('');
    const [saleAmount, setSaleAmount] = useState('');
    const [saleCost, setSaleCost] = useState(''); 
    const [salePlatform, setSalePlatform] = useState('PedidosYa');
    const [commissionPresets, setCommissionPresets] = useState<Record<string, number>>(() => {
        try {
            const saved = localStorage.getItem('sm_commission_presets');
            return saved ? { ...DEFAULT_COMMISSIONS, ...JSON.parse(saved) } : DEFAULT_COMMISSIONS;
        } catch(e) { return DEFAULT_COMMISSIONS; }
    });
    const [saleFeePercent, setSaleFeePercent] = useState(commissionPresets['PedidosYa'] || 33);

    const goals = state.business.financialGoals || { daily: 0, monthly: 0, yearly: 0 };

    // --- ANALYTICS LOGIC ---

    const getRangeDates = (range: TimeRange) => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        switch (range) {
            case 'today': break;
            case 'yesterday':
                start.setDate(start.getDate() - 1);
                end.setDate(end.getDate() - 1);
                break;
            case 'week':
                const day = start.getDay() || 7; 
                if (day !== 1) start.setHours(-24 * (day - 1));
                break;
            case 'month':
                start.setDate(1);
                break;
            case 'last_month':
                start.setMonth(start.getMonth() - 1);
                start.setDate(1);
                end.setDate(0); 
                break;
        }
        return { start: start.getTime(), end: end.getTime() };
    };

    const getPreviousRangeDates = (range: TimeRange) => {
        const { start, end } = getRangeDates(range);
        const duration = end - start;
        return { start: start - duration - 1, end: start - 1 };
    };

    const calculateMetrics = (range: { start: number, end: number }) => {
        const rangeSales = sales.filter(s => {
            const ts = typeof s.timestamp === 'string' ? Number(s.timestamp) : s.timestamp;
            return ts >= range.start && ts <= range.end;
        });
        
        const rangeExpenses = expenses.filter(e => {
            const ts = typeof e.timestamp === 'string' ? Number(e.timestamp) : e.timestamp;
            return ts >= range.start && ts <= range.end;
        });

        const totalSales = rangeSales.reduce((sum, s) => sum + s.total, 0);
        const totalCost = rangeSales.reduce((sum, s) => sum + (s.cost || 0), 0);
        const totalExpenses = rangeExpenses.reduce((sum, e) => sum + e.amount, 0);
        
        // --- PROFITABILITY BREAKDOWN (APP vs LOCAL) ---
        let appStats = { gross: 0, net: 0, commission: 0, cost: 0, profit: 0, count: 0 };
        let localStats = { gross: 0, cost: 0, profit: 0, count: 0 };

        rangeSales.forEach(s => {
            // Identificar si es App (Nombre exacto o si tiene indicador de comisión)
            const isApp = ['PedidosYa', 'Rappi', 'Uber Eats'].includes(s.customerName) || 
                          (s.itemsSummary && (s.itemsSummary.includes('Com:') || s.itemsSummary.includes('Descuento -')));
            
            const itemCost = s.cost || 0;

            if (isApp) {
                // Intentar extraer la comisión del texto si existe
                const match = s.itemsSummary?.match(/(?:Com:|Descuento -)\s*\d+%\s*\(\$([\d.]+)\)/);
                let comm = 0;
                if (match && match[1]) comm = parseFloat(match[1]);
                
                const net = s.total; // Lo que entró a caja (ya descontada la comisión)
                const gross = net + comm; // Lo que pagó el cliente (teórico)
                
                appStats.gross += gross;
                appStats.commission += comm;
                appStats.net += net;
                appStats.cost += itemCost;
                appStats.profit += (net - itemCost);
                appStats.count++;
            } else {
                // Local (Mesa, Mostrador, Manual no app)
                localStats.gross += s.total;
                localStats.cost += itemCost;
                localStats.profit += (s.total - itemCost);
                localStats.count++;
            }
        });

        // Ganancia Neta Final (Global)
        const netProfit = totalSales - totalCost - totalExpenses; 
        const orderCount = rangeSales.length;
        const averageTicket = orderCount > 0 ? totalSales / orderCount : 0;

        return { totalSales, totalCost, totalExpenses, netProfit, orderCount, averageTicket, appStats, localStats };
    };

    const analytics = useMemo(() => {
        const currentDates = getRangeDates(selectedRange);
        const prevDates = getPreviousRangeDates(selectedRange);

        const current = calculateMetrics(currentDates);
        const previous = calculateMetrics(prevDates);

        const getTrend = (curr: number, prev: number) => {
            if (prev === 0) return curr > 0 ? 100 : 0;
            return ((curr - prev) / prev) * 100;
        };

        return {
            current,
            trends: {
                sales: getTrend(current.totalSales, previous.totalSales),
                ticket: getTrend(current.averageTicket, previous.averageTicket),
                profit: getTrend(current.netProfit, previous.netProfit),
            }
        };
    }, [sales, expenses, selectedRange]);

    // --- HANDLERS ---

    const handleRegisterSale = (e: React.FormEvent) => {
        e.preventDefault();
        const grossAmount = parseFloat(saleAmount);
        const costAmount = parseFloat(saleCost) || 0; 
        
        if (!saleDesc && !salePlatform) return alert("Falta descripción");
        if (isNaN(grossAmount) || grossAmount <= 0) return alert("Monto inválido");

        const feeAmount = grossAmount * (saleFeePercent / 100);
        const netAmount = grossAmount - feeAmount;

        let finalDesc = saleDesc || 'Venta Manual';
        if (saleFeePercent > 0) {
            finalDesc += ` [Bruto: $${grossAmount} - Com: ${saleFeePercent}% ($${feeAmount.toFixed(2)})]`;
        }

        onAddSale({
            customerName: salePlatform,
            total: netAmount, 
            cost: costAmount, 
            paymentMethod: 'platform', 
            itemsSummary: finalDesc
        });

        const newPresets = { ...commissionPresets, [salePlatform]: saleFeePercent };
        setCommissionPresets(newPresets);
        localStorage.setItem('sm_commission_presets', JSON.stringify(newPresets));

        setSaleAmount('');
        setSaleCost('');
        setSaleDesc('');
        
        setSuccessMsg('✅ Venta registrada correctamente');
        setTimeout(() => setSuccessMsg(''), 3000);
    };

    const handleAddExpense = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newExpense.description || newExpense.amount <= 0) return;
        onAddExpense(newExpense);
        setNewExpense({ description: '', amount: 0, category: categories[0] || 'Varios' });
        setSuccessMsg('✅ Gasto registrado correctamente');
        setTimeout(() => setSuccessMsg(''), 3000);
    };

    const handleUpdateExpense = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingExpense) return;
        onUpdateExpense(editingExpense);
        setEditingExpense(null);
        setSuccessMsg('✅ Gasto actualizado correctamente');
        setTimeout(() => setSuccessMsg(''), 3000);
    };

    const handlePlatformChange = (platform: string) => {
        setSalePlatform(platform);
        setSaleFeePercent(commissionPresets[platform] !== undefined ? commissionPresets[platform] : 0);
    };

    const handleAddCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (newCategoryName.trim()) {
            let amount: number | undefined = undefined;
            if (newCategoryType === 'fixed' && newCategoryMonthlyAmount) {
                const parsed = parseFloat(newCategoryMonthlyAmount);
                if (isNaN(parsed) || parsed < 0) {
                    alert("El monto mensual debe ser un número válido y no negativo.");
                    return;
                }
                amount = parsed;
            }

            onAddCategory(newCategoryName.trim(), newCategoryType, amount);
            setNewCategoryName('');
            setNewCategoryType('fixed');
            setNewCategoryMonthlyAmount('');
        }
    };

    // Helper for rendering trend
    const TrendIndicator = ({ value }: { value: number }) => {
        if (isNaN(value)) return null;
        const isPositive = value > 0;
        const isNeutral = value === 0;
        return (
            <span className={`text-[10px] font-bold ml-2 ${isNeutral ? 'text-gray-500' : isPositive ? 'text-green-400' : 'text-red-400'}`}>
                {isNeutral ? '• Igual' : `${isPositive ? '▲' : '▼'} ${Math.abs(value).toFixed(0)}%`}
            </span>
        );
    };

    const rangeLabels: Record<string, string> = {
        today: 'Hoy',
        yesterday: 'Ayer',
        week: 'Esta Semana',
        month: 'Este Mes',
        last_month: 'Mes Pasado'
    };

    // Helper para las tarjetas de meta de ganancia
    const renderGoalCard = (label: string, current: number, target: number, colorClass: string) => {
        const isNegative = current < 0;
        const progress = target > 0 ? Math.min(100, Math.max(0, (current / target) * 100)) : 0;
        
        return (
            <div className="bg-gray-900 p-3 rounded-lg border border-gray-800 relative group">
                <div className="flex justify-between text-[10px] font-bold uppercase mb-1">
                    <span className="text-gray-400">{label}</span>
                    {isNegative ? (
                        <span className="text-red-500 animate-pulse">⚠️ Balance: -${Math.abs(current).toFixed(0)}</span>
                    ) : (
                        <span className="text-green-400">Ganancia: ${current.toFixed(0)} / ${target}</span>
                    )}
                </div>
                
                {/* Progress Bar Container */}
                <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden relative">
                    {!isNegative && (
                        <div 
                            className={`h-full transition-all duration-1000 ${colorClass}`} 
                            style={{ width: `${progress}%` }}
                        ></div>
                    )}
                </div>
                
                {isNegative && (
                    <p className="text-[9px] text-red-400/70 mt-1 italic text-center">
                        Recuperando costos... faltan ${Math.abs(current).toFixed(0)} para equilibrar.
                    </p>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6 animate-fadeIn pb-20">
            <div className="flex justify-between items-center mb-2">
               <h2 className="text-2xl font-bold text-white">💰 Finanzas Pro</h2>
               <button 
                    onClick={() => setIsAdvancedReportOpen(true)}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg text-xs flex items-center gap-2 shadow-lg transition-transform active:scale-95"
               >
                    <span>📊</span> Reporte Detallado
               </button>
            </div>

            {/* BARRA DE BOTONES RÁPIDOS (QUICK DATES) */}
            <div className="bg-gray-800 p-1.5 rounded-xl border border-gray-700 flex overflow-x-auto no-scrollbar gap-1">
                {Object.keys(rangeLabels).map((key) => (
                    <button
                        key={key}
                        onClick={() => setSelectedRange(key as TimeRange)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex-1 ${
                            selectedRange === key 
                            ? 'bg-brand-primary text-white shadow-md transform scale-105' 
                            : 'text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                    >
                        {rangeLabels[key]}
                    </button>
                ))}
            </div>

            {/* TABLERO DE COMANDO (KPIs) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. VENTAS NETAS (CAJA) */}
                <div className="bg-gray-800 p-4 rounded-xl border border-green-600/30 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity text-4xl">🤑</div>
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider mb-1">Ingreso Neto (Caja)</p>
                    <div className="flex items-end">
                        <span className="text-2xl font-black text-green-400">${analytics.current.totalSales.toFixed(0)}</span>
                        <TrendIndicator value={analytics.trends.sales} />
                    </div>
                    <p className="text-[9px] text-gray-500 mt-1">{analytics.current.orderCount} pedidos totales</p>
                </div>

                {/* 2. TICKET PROMEDIO */}
                <div className="bg-gray-800 p-4 rounded-xl border border-blue-600/30 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity text-4xl">🎫</div>
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider mb-1">Ticket Promedio</p>
                    <div className="flex items-end">
                        <span className="text-2xl font-black text-blue-400">${analytics.current.averageTicket.toFixed(0)}</span>
                        <TrendIndicator value={analytics.trends.ticket} />
                    </div>
                    <p className="text-[9px] text-gray-500 mt-1">Gasto por cliente</p>
                </div>

                {/* 3. GANANCIA LIMPIA GLOBAL */}
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-4 rounded-xl border border-yellow-500/50 relative overflow-hidden shadow-lg group col-span-2">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-30 transition-opacity text-4xl text-yellow-500">💰</div>
                    <p className="text-[10px] text-yellow-500 font-black uppercase tracking-wider mb-1">Ganancia Neta Real</p>
                    <div className="flex items-end gap-2">
                        <span className={`text-3xl font-black ${analytics.current.netProfit >= 0 ? 'text-white' : 'text-red-500'}`}>
                            ${analytics.current.netProfit.toFixed(0)}
                        </span>
                    </div>
                    <p className="text-[9px] text-gray-400 mt-1">
                        (Ingresos - Costos Mercadería - Gastos Fijos)
                    </p>
                </div>
            </div>

            {/* SECCIÓN DE METAS FINANCIERAS (PROFIT BASED) */}
            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-bold text-gray-300 uppercase tracking-widest flex items-center gap-2">
                        <span>🎯</span> Metas de Bolsillo (Real)
                    </h3>
                    {onEditGoals && (
                        <button onClick={onEditGoals} className="text-[10px] text-brand-primary font-bold hover:underline">
                            EDITAR METAS
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {renderGoalCard("Hoy", stats.today?.profit || 0, goals.daily, "bg-blue-500")}
                    {renderGoalCard("Mes Actual", stats.month?.profit || 0, goals.monthly, "bg-purple-500")}
                    {renderGoalCard("Año Actual", stats.year?.profit || 0, goals.yearly, "bg-yellow-500")}
                </div>
            </div>

            {/* COMPARATIVA DE RENTABILIDAD: LOCAL vs APPS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                {/* LOCAL */}
                <div className="bg-gray-800 p-4 rounded-xl border border-blue-500/30">
                    <div className="flex justify-between items-start mb-3">
                        <div>
                            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                                🏠 Venta Local
                                <span className="bg-gray-700 text-gray-300 text-[9px] px-1.5 py-0.5 rounded-full">{analytics.current.localStats.count} ops</span>
                            </h3>
                            <p className="text-[10px] text-gray-500">Mesas y Mostrador</p>
                        </div>
                    </div>
                    <div className="space-y-1 font-mono text-xs">
                        <div className="flex justify-between text-gray-300">
                            <span>Venta</span>
                            <span>+${analytics.current.localStats.gross.toFixed(0)}</span>
                        </div>
                        <div className="flex justify-between text-red-400">
                            <span>Costo Mercadería</span>
                            <span>-${analytics.current.localStats.cost.toFixed(0)}</span>
                        </div>
                        <div className="border-t border-gray-700 my-1"></div>
                        <div className="flex justify-between text-green-400 font-bold text-sm">
                            <span>Ganancia</span>
                            <span>${analytics.current.localStats.profit.toFixed(0)}</span>
                        </div>
                    </div>
                </div>

                {/* APPS */}
                <div className="bg-gray-800 p-4 rounded-xl border border-red-500/30">
                    <div className="flex justify-between items-start mb-3">
                        <div>
                            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                                🛵 Delivery Apps
                                <span className="bg-gray-700 text-gray-300 text-[9px] px-1.5 py-0.5 rounded-full">{analytics.current.appStats.count} ops</span>
                            </h3>
                            <p className="text-[10px] text-gray-500">PedidosYa, Rappi, Uber</p>
                        </div>
                    </div>
                    <div className="space-y-1 font-mono text-xs">
                        <div className="flex justify-between text-gray-400">
                            <span>Venta Bruta (App)</span>
                            <span>${analytics.current.appStats.gross.toFixed(0)}</span>
                        </div>
                        <div className="flex justify-between text-red-400/80">
                            <span>Comisión App</span>
                            <span>-${analytics.current.appStats.commission.toFixed(0)}</span>
                        </div>
                        <div className="flex justify-between text-red-400">
                            <span>Costo Mercadería</span>
                            <span>-${analytics.current.appStats.cost.toFixed(0)}</span>
                        </div>
                        <div className="border-t border-gray-700 my-1"></div>
                        <div className="flex justify-between text-green-400 font-bold text-sm">
                            <span>Ganancia Real</span>
                            <span>${analytics.current.appStats.profit.toFixed(0)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* SECCIÓN CARGA MANUAL */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                
                <div className="bg-brand-card rounded-lg shadow-lg overflow-hidden border border-gray-600">
                    <div className="flex border-b border-gray-700">
                        <button 
                            onClick={() => setActiveForm('sale')}
                            className={`flex-1 py-3 text-xs font-black uppercase transition-all ${activeForm === 'sale' ? 'bg-green-700 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                        >
                            ➕ Ingreso (Venta)
                        </button>
                        <button 
                            onClick={() => setActiveForm('expense')}
                            className={`flex-1 py-3 text-xs font-black uppercase transition-all ${activeForm === 'expense' ? 'bg-red-700 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                        >
                            ➖ Egreso (Gasto)
                        </button>
                    </div>

                    <div className="p-4">
                        {successMsg && (
                            <div className="bg-green-600/30 border border-green-500 text-green-200 px-4 py-2 rounded-lg mb-4 text-center font-bold text-xs animate-pulse">
                                {successMsg}
                            </div>
                        )}

                        {activeForm === 'sale' ? (
                            <form onSubmit={handleRegisterSale} className="space-y-4 animate-fadeIn">
                                <div className="bg-green-900/10 p-3 rounded-lg border border-green-800/50">
                                    <p className="text-[10px] text-green-300 font-bold uppercase mb-2">Canal de Venta</p>
                                    <div className="flex gap-2 mb-2 overflow-x-auto no-scrollbar pb-1">
                                        {['PedidosYa', 'Rappi', 'Uber Eats', 'Mostrador'].map(p => (
                                            <button 
                                                type="button" 
                                                key={p} 
                                                onClick={() => handlePlatformChange(p)}
                                                className={`flex-1 py-2 px-3 whitespace-nowrap text-[10px] font-bold rounded transition-all ${salePlatform === p ? 'bg-green-600 text-white shadow-lg' : 'bg-gray-700 text-gray-400 hover:text-white'}`}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                    <input 
                                        type="text" 
                                        value={saleDesc} 
                                        onChange={e => setSaleDesc(e.target.value)} 
                                        className="w-full bg-gray-900 rounded p-2 text-white text-xs border border-gray-700 placeholder-gray-500 focus:border-green-500 outline-none" 
                                        placeholder="Detalle (ej: Pedido #4420)" 
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Monto Bruto ($)</label>
                                        <input 
                                            type="number" 
                                            value={saleAmount} 
                                            onChange={e => setSaleAmount(e.target.value)} 
                                            className="w-full bg-gray-700 rounded p-3 text-white font-mono text-lg border border-gray-600 focus:border-green-500 outline-none" 
                                            placeholder="0"
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-red-400 font-bold uppercase mb-1">Costo Mercadería</label>
                                        <input 
                                            type="number" 
                                            value={saleCost} 
                                            onChange={e => setSaleCost(e.target.value)} 
                                            className="w-full bg-gray-900 rounded p-3 text-red-300 font-mono text-lg border border-red-900/50 focus:border-red-500 outline-none" 
                                            placeholder="0 (Opcional)"
                                        />
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Comisión App (%)</label>
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-1 flex-grow overflow-x-auto no-scrollbar">
                                            {[0, 25, 30, 33, 35].map(pct => (
                                                <button 
                                                    type="button" 
                                                    key={pct}
                                                    onClick={() => setSaleFeePercent(pct)}
                                                    className={`flex-1 py-1 px-2 text-[10px] font-bold rounded ${saleFeePercent === pct ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400'}`}
                                                >
                                                    {pct}%
                                                </button>
                                            ))}
                                        </div>
                                        <input 
                                            type="number"
                                            value={saleFeePercent}
                                            onChange={e => setSaleFeePercent(parseFloat(e.target.value))}
                                            className="w-12 bg-gray-900 rounded p-1 text-center text-red-400 font-bold text-xs border border-gray-700"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-between items-center bg-black/40 p-3 rounded-lg border border-gray-700 mt-2">
                                    <div>
                                        <p className="text-[9px] font-bold text-red-400 uppercase">Comisión</p>
                                        <p className="text-xs font-bold text-red-300">-${ (parseFloat(saleAmount || '0') * (saleFeePercent / 100)).toFixed(2) }</p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase">Neto a Caja</span>
                                        <p className="text-xl font-black text-green-400">${ (parseFloat(saleAmount || '0') - (parseFloat(saleAmount || '0') * (saleFeePercent / 100))).toFixed(2) }</p>
                                    </div>
                                </div>

                                <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-3 rounded-xl shadow-lg transition-transform active:scale-95">
                                    REGISTRAR VENTA
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleAddExpense} className="space-y-4 animate-fadeIn">
                                <div>
                                    <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Descripción</label>
                                    <input 
                                        type="text" 
                                        value={newExpense.description} 
                                        onChange={e => setNewExpense({...newExpense, description: e.target.value})} 
                                        className="w-full bg-gray-700 rounded p-3 text-white text-sm" 
                                        required 
                                        placeholder="Ej: Pago Proveedor Carne"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Monto ($)</label>
                                        <input 
                                            type="number" 
                                            value={newExpense.amount || ''} 
                                            onChange={e => setNewExpense({...newExpense, amount: parseFloat(e.target.value)})} 
                                            className="w-full bg-gray-700 rounded p-3 text-white font-mono text-lg border border-gray-600 focus:border-red-500 outline-none" 
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Categoría</label>
                                        <select 
                                            value={newExpense.category} 
                                            onChange={e => setNewExpense({...newExpense, category: e.target.value})} 
                                            className="w-full bg-gray-700 rounded p-3 text-white text-sm"
                                        >
                                            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-3 rounded-xl shadow-lg mt-2">
                                    REGISTRAR GASTO
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                {/* ULTIMOS MOVIMIENTOS */}
                <div className="bg-brand-card p-4 rounded-lg shadow-lg flex flex-col h-[450px]">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-lg font-bold text-white">Últimos Movimientos</h3>
                    </div>
                    
                    <div className="flex-grow overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {[...sales.map(s => ({...s, type: 'sale'})), ...expenses.map(e => ({...e, type: 'expense'}))]
                            .sort((a, b) => (typeof b.timestamp === 'string' ? Number(b.timestamp) : b.timestamp) - (typeof a.timestamp === 'string' ? Number(a.timestamp) : a.timestamp))
                            .slice(0, 50)
                            .map((move: any) => (
                            <div key={move.id} className={`flex justify-between items-start bg-gray-800 p-2.5 rounded-lg border-l-4 ${move.type === 'sale' ? 'border-green-500' : 'border-red-500'}`}>
                                <div className="min-w-0 flex-grow pr-2">
                                    <div className="flex gap-2 items-center">
                                        <p className="font-bold text-sm text-white truncate">
                                            {move.type === 'sale' ? move.customerName : move.description}
                                        </p>
                                    </div>
                                    <p className="text-[10px] text-gray-300 mt-1 whitespace-pre-wrap leading-tight">
                                        {move.type === 'sale' ? move.itemsSummary : move.category}
                                    </p>
                                    <p className="text-[9px] text-gray-500 mt-1">
                                        {new Date(move.timestamp).toLocaleString()}
                                    </p>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <span className={`font-black text-sm ${move.type === 'sale' ? 'text-green-400' : 'text-red-400'}`}>
                                        {move.type === 'sale' ? '+' : '-'}${ (move.total || move.amount).toFixed(2) }
                                    </span>
                                    {move.type === 'sale' && move.cost > 0 && (
                                        <p className="text-[8px] text-red-300 font-mono">Costo: -${move.cost}</p>
                                    )}
                                    {move.type === 'expense' && (
                                        <button 
                                            onClick={() => setEditingExpense(move)}
                                            className="block ml-auto mt-1 text-[10px] text-blue-400 hover:text-blue-300 underline"
                                        >
                                            Editar
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-brand-card p-4 rounded-lg shadow-lg border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-3">Gestionar Categorías</h3>
                
                <form onSubmit={handleAddCategory} className="mb-4 bg-gray-800 p-3 rounded-lg border border-gray-700">
                    <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Nueva Categoría</h4>
                    <div className="flex flex-col gap-2">
                        <input 
                            value={newCategoryName} 
                            onChange={e => setNewCategoryName(e.target.value)} 
                            className="w-full bg-gray-900 rounded p-2 text-sm text-white border border-gray-600 focus:border-brand-primary outline-none" 
                            placeholder="Nombre (ej: Publicidad)" 
                        />
                        <div className="flex gap-2">
                            <button 
                                type="button"
                                onClick={() => setNewCategoryType('fixed')}
                                className={`flex-1 py-2 rounded text-xs font-bold uppercase border transition-all ${newCategoryType === 'fixed' ? 'bg-blue-600 text-white border-blue-500' : 'bg-gray-900 text-gray-500 border-gray-600 hover:bg-gray-700'}`}
                            >
                                Fijo
                            </button>
                            <button 
                                type="button"
                                onClick={() => setNewCategoryType('variable')}
                                className={`flex-1 py-2 rounded text-xs font-bold uppercase border transition-all ${newCategoryType === 'variable' ? 'bg-purple-600 text-white border-purple-500' : 'bg-gray-900 text-gray-500 border-gray-600 hover:bg-gray-700'}`}
                            >
                                Variable
                            </button>
                        </div>
                        
                        {newCategoryType === 'fixed' && (
                            <div className="animate-fadeIn">
                                <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Monto Mensual (Opcional)</label>
                                <input 
                                    type="number"
                                    value={newCategoryMonthlyAmount} 
                                    onChange={e => setNewCategoryMonthlyAmount(e.target.value)} 
                                    className="w-full bg-gray-900 rounded p-2 text-sm text-white border border-gray-600 focus:border-blue-500 outline-none" 
                                    placeholder="Ej: 150000 (Alquiler)" 
                                />
                            </div>
                        )}

                        <button 
                            type="submit" 
                            className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded text-xs uppercase shadow-lg mt-1"
                        >
                            Agregar
                        </button>
                    </div>
                </form>

                <div className="flex flex-wrap gap-2">
                    {categories.map(c => {
                        const metadata = state.business.expenseCategoryMetadata?.[c];
                        const isFixed = metadata?.type === 'fixed';
                        return (
                            <div key={c} className="flex items-center bg-gray-700 pl-3 pr-1 py-1 rounded-full text-xs text-white border border-gray-600 group">
                                <span className="mr-2">{c}</span>
                                {metadata && (
                                    <div className="flex items-center gap-1 mr-2">
                                        <span className={`text-[8px] px-1 rounded uppercase font-black ${isFixed ? 'bg-blue-900 text-blue-300' : 'bg-purple-900 text-purple-300'}`}>
                                            {isFixed ? 'F' : 'V'}
                                        </span>
                                        {isFixed && metadata.monthlyAmount && (
                                            <span className="text-[9px] text-gray-400 font-mono">${metadata.monthlyAmount}</span>
                                        )}
                                    </div>
                                )}
                                <button onClick={() => onDeleteCategory(c)} className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-red-500/20 text-red-400 hover:text-red-300 font-bold transition-colors">×</button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* MODAL DE REPORTE AVANZADO */}
            {isAdvancedReportOpen && (
                <AdvancedReportModal 
                    onClose={() => setIsAdvancedReportOpen(false)}
                    sales={sales}
                    expenses={expenses}
                    categoryMetadata={state.business.expenseCategoryMetadata}
                    products={state.products}
                />
            )}

            {/* MODAL EDITAR GASTO */}
            {editingExpense && (
                <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-[70] p-4 animate-fadeIn backdrop-blur-sm">
                    <div className="bg-brand-card rounded-2xl w-full max-w-md border border-gray-600 shadow-2xl p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-white">✏️ Editar Gasto</h2>
                            <button onClick={() => setEditingExpense(null)} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                        </div>
                        
                        <form onSubmit={handleUpdateExpense} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Descripción</label>
                                <input 
                                    type="text" 
                                    value={editingExpense.description} 
                                    onChange={e => setEditingExpense({...editingExpense, description: e.target.value})} 
                                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:border-brand-primary outline-none"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Monto ($)</label>
                                    <input 
                                        type="number" 
                                        value={editingExpense.amount} 
                                        onChange={e => setEditingExpense({...editingExpense, amount: parseFloat(e.target.value) || 0})} 
                                        className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white font-mono text-lg focus:border-brand-primary outline-none"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Categoría</label>
                                    <select 
                                        value={editingExpense.category} 
                                        onChange={e => setEditingExpense({...editingExpense, category: e.target.value})} 
                                        className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white text-sm focus:border-brand-primary outline-none"
                                    >
                                        {/* Combine default categories with custom ones */}
                                        {Array.from(new Set([...EXPENSE_CATEGORIES, ...categories])).map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            
                            <div className="flex gap-3 pt-2">
                                <button 
                                    type="button" 
                                    onClick={() => setEditingExpense(null)} 
                                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl shadow-lg active:scale-95 transition-all"
                                >
                                    Guardar Cambios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinanceManager;
