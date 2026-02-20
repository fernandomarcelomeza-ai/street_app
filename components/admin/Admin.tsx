
import React, { useState, useEffect } from 'react';
import { useAppState } from '../../hooks/useAppState';
import { useOrderRadar } from '../../hooks/useOrderRadar';
import { useFinance } from '../../hooks/useFinance';
import { useWakeLock } from '../../hooks/useWakeLock'; // Import WakeLock Hook
import { Product, SheetOrder, Driver } from '../../types';
import { saveBusinessInfoToSheet, updateOrderStatusInSheet, updateOrderDetailsInSheet, fetchDrivers, assignDriverToOrder } from '../../services/googleSheetsService';
import ProductForm from './ProductForm';
import PromotionManager from './PromotionManager';
import BannerManager from './BannerManager';
import TableRadar from './TableRadar';
import FinanceManager from './FinanceManager';
import ShareLinkModal from './ShareLinkModal';
import OrderDetailsModal from './OrderDetailsModal';
import TicketPrinterModal from './TicketPrinterModal';
import ThemeSelector from './ThemeSelector';
import ThemeEffectOverlay from '../common/ThemeEffectOverlay'; 
import DriverFinanceManager from './DriverFinanceManager'; 
import BusinessConfig from './BusinessConfig';
import LoyaltyAndGoalsManager from './LoyaltyAndGoalsManager';
import PartnersManager from './PartnersManager'; 
import OrderEditModal from './OrderEditModal';
import AssignDriverModal from './AssignDriverModal';
import ProfitCalculatorModal from './ProfitCalculatorModal'; 

// MAPA DE ESTADOS EN ESPAÑOL
const STATUS_CONFIG: Record<string, { label: string, color: string }> = {
    pending: { label: 'Pendiente', color: 'bg-red-500' },
    kitchen: { label: 'Cocina', color: 'bg-orange-500' },
    ready: { label: 'Listo', color: 'bg-yellow-500' },
    assigned: { label: 'Asignado', color: 'bg-blue-500' },
    picked_up: { label: 'En Camino', color: 'bg-purple-600' },
    delivered: { label: 'Entregado', color: 'bg-green-600' }
};

const Admin: React.FC = () => {
    const { 
      state, updateBusiness, addCategory, deleteCategory,
      saveProduct, deleteProduct,
      addPromotion, togglePromotion, deletePromotion,
      saveBanner, deleteBanner,
      saveVendor, deleteVendor,
      addExpenseCategory, deleteExpenseCategory
    } = useAppState();
  
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [pinInput, setPinInput] = useState('');
    const [loginError, setLoginError] = useState('');
    const [activeTab, setActiveTab] = useState('monitor');
    const [catalogTab, setCatalogTab] = useState<'items' | 'promos' | 'banners'>('items'); // SUB-TAB CATALOGO
    
    // NUEVA LÓGICA MÁS ROBUSTA PARA PRODUCTOS
    const [isProductFormOpen, setIsProductFormOpen] = useState(false);
    const [productToEdit, setProductToEdit] = useState<Product | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [isCalculatorOpen, setIsCalculatorOpen] = useState(false); 
    
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [isSavingConfig, setIsSavingConfig] = useState(false);
    const [viewingOrder, setViewingOrder] = useState<SheetOrder | null>(null);
    const [printingOrder, setPrintingOrder] = useState<SheetOrder | null>(null);
    const [editingOrder, setEditingOrder] = useState<SheetOrder | null>(null); 
    const [assigningOrder, setAssigningOrder] = useState<SheetOrder | null>(null);
    const [availableDrivers, setAvailableDrivers] = useState<Driver[]>([]);
  
    // CONFIGURACIÓN UNIFICADA (Firebase o Google)
    const configToUse = state.business.firebaseConfig || state.business.googleSheetUrl;

    const { stats, sales, expenses, addExpense, updateExpense, addSale } = useFinance();
    const { orders, setOrders, isPolling: isRadarPolling, newOrderAlertData, clearAlert, archiveOrder, updateLocalOrder, refreshOrders, addDemoOrder, screenFlash } = useOrderRadar(state.business);
    
    // WAKE LOCK (PANTALLA ACTIVA)
    const { isActive: isWakeLockActive, toggleWakeLock } = useWakeLock();

    useEffect(() => {
        const sessionAuth = sessionStorage.getItem('sm_admin_auth');
        if (sessionAuth === 'true') setIsAuthenticated(true);
    }, []);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        const currentPin = String(state.business.adminPin || '1234').trim();
        if (pinInput.trim() === currentPin) {
            setIsAuthenticated(true);
            sessionStorage.setItem('sm_admin_auth', 'true');
        } else {
            setLoginError('PIN Incorrecto');
        }
    };

    const handleSaveConfig = async () => {
        if (!configToUse) return alert("Falta configuración de conexión (Firebase JSON o URL Legacy).");
        
        setIsSavingConfig(true);
        try {
            const success = await saveBusinessInfoToSheet(configToUse, state.business);
            alert(success ? "✅ Configuración Guardada en la Nube." : "❌ Error al guardar. Verifica tu conexión.");
        } catch (error) {
            console.error(error);
            alert("❌ Error crítico al guardar.");
        }
        setIsSavingConfig(false);
    };

    // FUNCION PARA CAMBIAR DEMORA RÁPIDO
    const handleSetDelay = async (minutes: number) => {
        // Actualizamos estado local
        updateBusiness({ delayMinutes: minutes });
        
        // Guardamos en nube silenciosamente
        if (configToUse) {
            try {
                // Hacemos un merge con la demora nueva
                await saveBusinessInfoToSheet(configToUse, { ...state.business, delayMinutes: minutes });
            } catch (e) {
                console.error("Error saving delay", e);
            }
        }
    };
  
    const changeOrderStatus = async (order: SheetOrder, newStatus: any) => {
        setOrders(prevOrders => prevOrders.map(o => o.id === order.id ? { ...o, status: newStatus } : o));
        
        if (configToUse) {
            try {
                const identifier = order.id || order.timestamp;
                await updateOrderStatusInSheet(configToUse, identifier, newStatus);
            } catch (e) { 
                console.error("Error updating status:", e); 
                alert("Error al actualizar estado en la nube.");
            } 
        }
    };

    const handleSaveEditedOrder = async (orderId: string, newDetails: string, newTotal: number) => {
        updateLocalOrder(orderId, { orderDetails: newDetails, total: newTotal });
        
        if (configToUse) {
            await updateOrderDetailsInSheet(configToUse, orderId, newDetails, newTotal);
        }
    };

    // IMPROVED COST CALCULATOR AND BREAKDOWN
    const calculateOrderMetrics = (orderDetails: string, products: Product[]) => {
        let totalCost = 0;
        const breakdown: Record<string, number> = {};
        
        const lines = orderDetails.split('\n');
        
        lines.forEach(line => {
            // Regex flexible: supports "2x Burger", "- 2x Burger", "1x Burger ($500)"
            const match = line.match(/(?:^|\s|-)(\d+)\s*x\s+(.+)/i);
            
            if (match) {
                const qty = parseInt(match[1]);
                let productName = match[2].trim();
                
                // Clean up price tag (e.g. "Burger ($1200)")
                productName = productName.replace(/\s*\(\$[\d.,]+\)$/, '').trim();
                productName = productName.replace(/\s*\[\$[\d.,]+\]$/, '').trim();

                const product = products.find(p => p.name.trim().toLowerCase() === productName.toLowerCase());
                if (product) {
                    if (product.cost) {
                        totalCost += product.cost * qty;
                    }
                    const category = product.category || 'General';
                    breakdown[category] = (breakdown[category] || 0) + (product.price * qty);
                } else {
                    breakdown['Otros'] = (breakdown['Otros'] || 0) + 0;
                }
            }
        });
        return { cost: totalCost, breakdown };
    };

    const handleOrderCompletion = (order: SheetOrder) => {
        // Calculate cost and breakdown at the moment of completion using current catalog prices
        const { cost, breakdown } = calculateOrderMetrics(order.orderDetails, state.products);
        
        addSale({
            customerName: order.customerName,
            total: order.total,
            cost: cost, // Uses real cost
            categoryBreakdown: breakdown,
            paymentMethod: order.paymentMethod,
            itemsSummary: order.orderDetails.replace(/\n/g, ', ').substring(0, 60) + '...'
        });
        setTimeout(() => {
            archiveOrder(order.id);
        }, 500);
    };

    const sendStatusMessage = (order: SheetOrder) => {
        const phone = order.phone.replace(/\D/g, '');
        if (!phone) return alert("El pedido no tiene teléfono válido.");
        let message = `Hola ${order.customerName}, te contactamos de ${state.business.name}.`;
        if (order.deliveryMethod === 'pickup' && order.status === 'ready') {
            message = `¡Hola ${order.customerName}! 🥡 Tu pedido en ${state.business.name} está LISTO para que lo retires. ¡Te esperamos!`;
        } else if (order.deliveryMethod === 'delivery' && (order.status === 'picked_up' || order.status === 'assigned')) {
            message = `¡Hola ${order.customerName}! 🛵 Tu pedido de ${state.business.name} HA SALIDO del local y está en camino. ¡Estate atento!`;
        } else if (order.status === 'kitchen') {
             message = `Hola ${order.customerName}, tu pedido ya está en la cocina marchando 🔥.`;
        }
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    const handleNewProduct = () => {
        setProductToEdit(null);
        setIsProductFormOpen(true);
    };

    const handleEditProduct = (p: Product) => {
        setProductToEdit(p);
        setIsProductFormOpen(true);
    };

    const handleCloseProductForm = () => {
        setIsProductFormOpen(false);
        setProductToEdit(null);
    };
    
    const handleExportProducts = () => {
        const products = state.products;
        if (products.length === 0) return alert("No hay productos para exportar.");
        const headers = ['ID', 'Nombre', 'Precio', 'Costo', 'Categoría', 'Stock', 'Disponible', 'Descripción', 'Imagen'];
        const csvRows = [headers.join(',')];
        products.forEach(p => {
            const row = [`"${p.id}"`, `"${(p.name || '').replace(/"/g, '""')}"`, p.price, p.cost || 0, `"${(p.category || '').replace(/"/g, '""')}"`, p.stock === null ? 'Infinito' : p.stock, p.isAvailable ? 'SI' : 'NO', `"${(p.description || '').replace(/"/g, '""')}"`, `"${(p.image || '').replace(/"/g, '""')}"` ];
            csvRows.push(row.join(','));
        });
        const csvString = csvRows.join('\n');
        const blob = new Blob(["\uFEFF" + csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Productos_${state.business.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsImporting(true);
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const text = event.target?.result as string;
                if (!text) throw new Error("Archivo vacío");
                const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
                if (lines.length < 2) throw new Error("El archivo no tiene filas de datos");
                const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
                const map: any = {};
                headers.forEach((h, i) => {
                    if (h.includes('nombre')) map.name = i;
                    else if (h.includes('precio')) map.price = i;
                    else if (h.includes('costo')) map.cost = i;
                    else if (h.includes('categor')) map.category = i;
                    else if (h.includes('descripci')) map.description = i;
                    else if (h.includes('stock')) map.stock = i;
                    else if (h.includes('disponible')) map.isAvailable = i;
                    else if (h.includes('imagen') || h.includes('url')) map.image = i;
                    else if (h.includes('id')) map.id = i;
                });
                if (map.name === undefined || map.price === undefined) {
                    throw new Error("El CSV debe tener al menos columnas 'Nombre' y 'Precio'.");
                }
                let importedCount = 0;
                let newCategories: string[] = [];
                const regex = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
                for (let i = 1; i < lines.length; i++) {
                    const row = lines[i].split(regex).map(cell => cell.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
                    if (row.length < headers.length - 2) continue;
                    const name = row[map.name];
                    const price = parseFloat(row[map.price]);
                    const cost = map.cost !== undefined ? parseFloat(row[map.cost]) : 0;
                    if (name && !isNaN(price)) {
                        const category = map.category !== undefined ? row[map.category] || 'General' : 'General';
                        if (!newCategories.includes(category) && !state.categories.includes(category)) {
                            newCategories.push(category);
                            addCategory(category);
                        }
                        const product: Product = {
                            id: (map.id !== undefined && row[map.id] && row[map.id].length > 2) ? row[map.id] : `prod-${Date.now()}-${i}`,
                            name: name,
                            price: price,
                            cost: isNaN(cost) ? 0 : cost,
                            category: category,
                            description: map.description !== undefined ? row[map.description] : '',
                            isAvailable: map.isAvailable !== undefined ? (row[map.isAvailable].toLowerCase() === 'si' || row[map.isAvailable] === 'true') : true,
                            stock: (map.stock !== undefined && row[map.stock] && row[map.stock].toLowerCase() !== 'infinito') ? parseInt(row[map.stock]) : null,
                            image: map.image !== undefined ? row[map.image] : '',
                            options: [],
                            dietaryTags: [],
                            tieredPricing: [],
                            isFeatured: false
                        };
                        await saveProduct(product);
                        importedCount++;
                    }
                }
                alert(`✅ Importación completada: ${importedCount} productos procesados.`);
            } catch (err: any) {
                console.error(err);
                alert(`❌ Error al importar: ${err.message}`);
            } finally {
                setIsImporting(false);
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    };
    
    const openAssignDriver = async (order: SheetOrder) => {
        setAssigningOrder(order);
        if (configToUse) {
            try {
                const res = await fetchDrivers(configToUse);
                if (res.success && res.data) {
                    const onlineDrivers = res.data.filter(d => d.isOnline);
                    setAvailableDrivers(onlineDrivers);
                }
            } catch (e) { console.error(e); }
        }
    };

    const handleConfirmAssign = async (order: SheetOrder, driverId: string) => {
        if (!configToUse) return;
        const success = await assignDriverToOrder(configToUse, order.id, driverId);
        if (success) {
            updateLocalOrder(order.id, { status: 'assigned', assignedDriverId: driverId });
            setAssigningOrder(null);
        } else {
            alert("Error al asignar chofer.");
        }
    };

    const tabs = [ 
        { id: 'monitor', label: 'RADAR' }, 
        { id: 'tables', label: 'MESAS' }, 
        { id: 'staff', label: 'EQUIPO' }, 
        { id: 'driver_finance', label: 'FINANZAS MOTO' }, 
        { id: 'products', label: 'CATÁLOGO' }, 
        { id: 'finance', label: 'CAJA' },
        { id: 'rewards_goals', label: 'METAS' }, 
        { id: 'theme', label: 'DISEÑO' },
        { id: 'config', label: 'AJUSTES' }, 
    ];

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-brand-dark flex items-center justify-center p-4">
                <div className="bg-gray-800 p-8 rounded-[2rem] shadow-2xl w-full max-w-sm border-2 border-brand-primary animate-fadeIn">
                    <div className="text-center mb-8">
                        <div className="bg-brand-primary w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl rotate-3">
                            <span className="text-4xl text-white">🕵️</span>
                        </div>
                        <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Admin Panel</h2>
                        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mt-1">Acceso Restringido</p>
                    </div>
                    <form onSubmit={handleLogin} className="space-y-5">
                        <input type="password" value={pinInput} onChange={e => setPinInput(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-2xl p-5 text-center text-5xl tracking-[0.5em] text-white focus:border-brand-primary outline-none transition-all shadow-inner" placeholder="****" required autoFocus />
                        {loginError && <p className="text-red-500 text-xs text-center font-black animate-bounce">{loginError}</p>}
                        <button className="w-full bg-brand-primary text-white font-black py-5 rounded-2xl shadow-[0_0_30px_rgba(234,0,41,0.3)] hover:bg-brand-secondary transition-all transform active:scale-95 text-xl uppercase tracking-widest">INGRESAR</button>
                    </form>
                    <button onClick={() => window.location.hash = ''} className="w-full mt-8 text-gray-600 text-[10px] font-black hover:text-white uppercase tracking-[0.3em] transition-colors">Volver al Menú Principal</button>
                </div>
            </div>
        );
    }

    return (
      <div className={`min-h-screen bg-brand-dark text-white transition-colors duration-200 ${screenFlash ? 'bg-yellow-400' : ''}`}>
        <ThemeEffectOverlay theme={state.business.theme || 'default'} customEmoji={state.business.customThemeEmoji} customText={state.business.customThemeText} />
        
        {newOrderAlertData && (
            <div className="fixed top-24 right-5 z-[100] bg-green-600 border-4 border-white p-6 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-bounce max-w-xs ring-4 ring-green-400">
                <p className="font-black text-white leading-tight uppercase text-xl italic tracking-tighter">🚀 ¡NUEVO PEDIDO!<br/><span className="text-2xl text-yellow-300">{newOrderAlertData.customerName}</span></p>
                <button onClick={() => { setViewingOrder(newOrderAlertData); clearAlert(); }} className="w-full mt-4 bg-white text-green-600 font-black py-4 rounded-2xl text-sm shadow-xl active:scale-95 transition-all">VER PEDIDO YA</button>
            </div>
        )}

        <header className="bg-gray-900 shadow-2xl sticky top-0 z-20 border-b border-gray-800">
            <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex justify-between items-center py-5">
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 bg-brand-primary rounded-xl flex items-center justify-center font-black text-brand-dark text-xl shadow-lg">A</div>
                        <h1 className="text-2xl font-black text-white uppercase tracking-tighter italic">STREET <span className="text-brand-primary">MONKEY</span></h1>
                    </div>
                    <div className="flex gap-2">
                        {/* BOTÓN WAKE LOCK (NUEVO) */}
                        <button 
                            onClick={toggleWakeLock} 
                            className={`py-2.5 px-4 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg transition-all border ${isWakeLockActive ? 'bg-green-600 text-white border-green-400' : 'bg-gray-800 text-gray-400 border-gray-700'}`}
                            title={isWakeLockActive ? "Pantalla mantenida encendida" : "Click para evitar que la pantalla se apague"}
                        >
                            {isWakeLockActive ? '📺 ON' : '📺 OFF'}
                        </button>

                        <button onClick={() => window.location.hash = '/client'} className="bg-blue-600 hover:bg-blue-500 text-white font-black py-2.5 px-4 rounded-full text-[10px] flex items-center gap-2 uppercase tracking-widest shadow-lg transform active:scale-95 transition-all border border-blue-400 hidden sm:flex">
                            👁️ VER MENÚ CLIENTE
                        </button>
                        <button onClick={() => setIsShareModalOpen(true)} className="bg-gray-800 hover:bg-gray-700 text-white font-black py-2.5 px-6 rounded-full text-[10px] flex items-center gap-2 uppercase tracking-widest shadow-lg transform active:scale-95 transition-all border border-gray-700">
                            <span>🔗</span> COMPARTIR
                        </button>
                    </div>
                </div>
                <nav className="flex space-x-1 overflow-x-auto no-scrollbar pb-3">
                    {tabs.map(tab => ( 
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`py-2.5 px-6 text-[11px] font-black uppercase tracking-widest whitespace-nowrap rounded-2xl transition-all duration-300 ${activeTab === tab.id ? 'bg-brand-primary text-brand-dark shadow-xl scale-105' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'}`}>{tab.label}</button>
                    ))}
                </nav>
            </div>
        </header>

        <main className="container mx-auto px-4 py-6 max-w-6xl">
            {activeTab === 'monitor' && (
                <div className="animate-fadeIn space-y-6">
                    <div className="flex flex-col md:flex-row justify-between gap-4 bg-gray-800 p-4 rounded-2xl border border-gray-700 shadow-lg">
                        <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${isRadarPolling ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                            <span className="text-xs font-black uppercase tracking-widest text-gray-400">{isRadarPolling ? 'Radar Activo' : 'Radar Pausado'}</span>
                        </div>
                        
                        <div className="flex flex-col gap-1 items-end">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">
                                    ⏱️ Aviso Demora: {state.business.delayMinutes || 0} min
                                </span>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => handleSetDelay(0)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 0 ? 'bg-green-600 text-white border-green-400 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>OFF</button>
                                <button onClick={() => handleSetDelay(15)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 15 ? 'bg-yellow-600 text-white border-yellow-400 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>15</button>
                                <button onClick={() => handleSetDelay(30)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 30 ? 'bg-yellow-600 text-white border-yellow-400 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>30</button>
                                <button onClick={() => handleSetDelay(45)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 45 ? 'bg-red-600 text-white border-red-400 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>45</button>
                                <button onClick={() => handleSetDelay(60)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 60 ? 'bg-red-600 text-white border-red-400 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>60</button>
                                <button onClick={() => handleSetDelay(90)} className={`w-8 h-8 rounded-full text-xs font-bold border ${state.business.delayMinutes === 90 ? 'bg-red-800 text-white border-red-600 shadow-lg scale-110' : 'bg-gray-700 text-gray-400 border-gray-600'}`}>90</button>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button onClick={addDemoOrder} className="bg-purple-900/50 hover:bg-purple-800 text-purple-200 px-4 py-2 rounded-xl text-xs font-bold border border-purple-700/50 transition-all">
                                🧪 Test Pedido
                            </button>
                            <button onClick={refreshOrders} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all">
                                ↻ Actualizar
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {orders.length === 0 ? (
                            <div className="col-span-full text-center py-20 bg-gray-800/30 rounded-3xl border border-dashed border-gray-700">
                                <p className="text-4xl mb-4">📡</p>
                                <p className="text-gray-500 font-bold uppercase tracking-widest">Esperando señal de pedidos...</p>
                            </div>
                        ) : (
                            orders.map(order => (
                                <div key={order.id} className={`relative bg-gray-800 rounded-2xl p-5 shadow-xl border-l-4 transition-all hover:scale-[1.01] ${order.status === 'pending' ? 'border-brand-primary' : 'border-gray-600'} ${order.status === 'pending' ? 'animate-pulse-slow' : ''}`}>
                                    {order.status === 'pending' && <span className="absolute top-4 right-4 bg-brand-primary text-white text-[9px] font-black px-2 py-1 rounded shadow-lg animate-bounce">NUEVO</span>}
                                    <div className="mb-3">
                                        <h3 className="font-black text-lg text-white truncate">{order.customerName}</h3>
                                        <p className="text-xs text-gray-400 font-mono mt-0.5">{new Date(Number(order.timestamp)).toLocaleTimeString()}</p>
                                    </div>
                                    <div className="bg-gray-900/50 p-3 rounded-xl mb-4 border border-gray-700/50 relative group">
                                        <p className="text-sm text-gray-300 font-medium line-clamp-3 whitespace-pre-wrap">{order.orderDetails}</p>
                                    </div>
                                    <div className="flex justify-between items-center mb-4">
                                        <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${order.paymentMethod === 'cash' ? 'text-green-400 bg-green-900/20' : 'text-blue-400 bg-blue-900/20'}`}>
                                            {order.paymentMethod === 'cash' ? '💵 Efectivo' : '💳 Transf.'}
                                        </span>
                                        <span className="text-xl font-black text-white">${order.total.toFixed(2)}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        <button
                                            onClick={() => sendStatusMessage(order)}
                                            className="bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors mb-1 shadow-lg"
                                        >
                                            <span className="text-lg">📱</span>
                                            {order.status === 'ready' && order.deliveryMethod === 'pickup' ? 'AVISAR: LISTO P/ RETIRAR' :
                                             (order.status === 'picked_up' || order.status === 'assigned') && order.deliveryMethod === 'delivery' ? 'AVISAR: EN CAMINO' :
                                             'Contactar Cliente'}
                                        </button>
                                        <div className="flex gap-2">
                                            <button onClick={() => setViewingOrder(order)} className="flex-grow bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-widest transition-colors">
                                                Detalles
                                            </button>
                                            {order.deliveryMethod === 'delivery' && (
                                                <button onClick={() => openAssignDriver(order)} className="bg-cyan-700 hover:bg-cyan-600 text-white font-bold px-3 rounded-xl text-xs uppercase tracking-widest flex items-center gap-1" title="Asignar Moto">
                                                    🛵 Derivar
                                                </button>
                                            )}
                                            <button onClick={() => setEditingOrder(order)} className="w-12 bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-3 rounded-xl flex justify-center items-center" title="Editar Pedido">
                                                ✏️
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1 mt-1">
                                            {['pending', 'kitchen', 'ready', 'assigned', 'picked_up', 'delivered'].map((statusKey) => {
                                                const config = STATUS_CONFIG[statusKey];
                                                const isActive = order.status === statusKey;
                                                return (
                                                    <button 
                                                        key={statusKey} 
                                                        onClick={() => changeOrderStatus(order, statusKey)}
                                                        className={`py-1.5 px-1 rounded text-[9px] font-black uppercase transition-all ${
                                                            isActive 
                                                            ? `${config.color} text-white shadow-md scale-105 border border-white/20` 
                                                            : 'bg-gray-900 text-gray-500 border border-gray-700 hover:bg-gray-700 hover:text-white'
                                                        }`}
                                                        title={`Cambiar a ${config.label}`}
                                                    >
                                                        {config.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'products' && (
                <div className="animate-fadeIn">
                    <div className="flex space-x-2 mb-6 bg-gray-800 p-2 rounded-xl border border-gray-700 overflow-x-auto no-scrollbar">
                        <button onClick={() => setCatalogTab('items')} className={`flex-1 py-3 px-4 rounded-lg text-xs md:text-sm font-black uppercase tracking-widest transition-all whitespace-nowrap ${catalogTab === 'items' ? 'bg-brand-primary text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}>🍔 Platos y Precios</button>
                        <button onClick={() => setCatalogTab('promos')} className={`flex-1 py-3 px-4 rounded-lg text-xs md:text-sm font-black uppercase tracking-widest transition-all whitespace-nowrap ${catalogTab === 'promos' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}>🏷️ Promociones</button>
                        <button onClick={() => setCatalogTab('banners')} className={`flex-1 py-3 px-4 rounded-lg text-xs md:text-sm font-black uppercase tracking-widest transition-all whitespace-nowrap ${catalogTab === 'banners' ? 'bg-orange-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}>🖼️ Banners</button>
                    </div>

                    {catalogTab === 'items' && (
                        <>
                            <div className="flex justify-between items-center mb-6 bg-gray-800 p-4 rounded-2xl border border-gray-700 shadow-lg">
                                <h3 className="text-xl font-black text-white uppercase tracking-tighter">Catálogo de Productos</h3>
                                <div className="flex gap-2">
                                    <button onClick={() => setIsCalculatorOpen(true)} className="bg-purple-900/50 hover:bg-purple-800 text-purple-200 font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg active:scale-95 border border-purple-600" title="Calculadora de Rentabilidad"><span>🧮</span> Calculadora</button>
                                    <label className="bg-blue-700 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg active:scale-95 cursor-pointer">{isImporting ? <span className="animate-spin">⌛</span> : <span>📤</span>} {isImporting ? 'Importando...' : 'Importar CSV'}<input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} disabled={isImporting} /></label>
                                    <button onClick={handleExportProducts} className="bg-green-700 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg active:scale-95"><span>📥</span> Exportar CSV</button>
                                    <button onClick={handleNewProduct} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-lg">+ Nuevo</button>
                                </div>
                            </div>
                            {isProductFormOpen ? (
                                <ProductForm 
                                    key={productToEdit?.id || 'new'}
                                    product={productToEdit || undefined} 
                                    onSave={async (p) => { await saveProduct(p); handleCloseProductForm(); }} 
                                    onCancel={handleCloseProductForm}
                                    categories={state.categories}
                                    googleSheetUrl={state.business.googleSheetUrl}
                                    allProducts={state.products}
                                />
                            ) : (
                                <div className="space-y-8">
                                    {state.categories.map(cat => (
                                        <div key={cat} className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700">
                                            <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                                                <h4 className="text-lg font-black text-brand-primary uppercase">{cat}</h4>
                                                <button onClick={() => { if(confirm(`¿Borrar categoría ${cat}?`)) deleteCategory(cat); }} className="text-red-500 text-xs font-bold hover:text-red-400">ELIMINAR</button>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {state.products.filter(p => p.category === cat).map(product => (
                                                    <div key={product.id} className="bg-gray-800 p-3 rounded-xl flex gap-3 border border-gray-700 hover:border-gray-500 transition-colors group">
                                                        <img src={product.image || undefined} className="w-20 h-20 rounded-lg object-cover bg-black" alt={product.name} />
                                                        <div className="flex-grow flex flex-col justify-between">
                                                            <div>
                                                                <div className="flex justify-between">
                                                                    <p className="font-bold text-white text-sm line-clamp-1">{product.name}</p>
                                                                    <div className="flex flex-col items-end">
                                                                        <p className="font-mono text-green-400 text-sm font-bold">${product.price}</p>
                                                                        {product.cost && product.cost > 0 && <p className="font-mono text-red-400 text-[10px]">Costo: ${product.cost}</p>}
                                                                    </div>
                                                                </div>
                                                                <p className="text-[10px] text-gray-400 line-clamp-2 mt-1">{product.description}</p>
                                                            </div>
                                                            <div className="flex justify-end gap-2 mt-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                                                <button onClick={() => handleEditProduct(product)} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-[10px] font-bold">EDITAR</button>
                                                                <button onClick={() => { if(confirm('¿Borrar?')) deleteProduct(product.id); }} className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-[10px] font-bold">BORRAR</button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    <div className="mt-8 bg-gray-800 p-4 rounded-xl border border-gray-700 flex items-center gap-4">
                                        <input type="text" id="newCat" placeholder="Nueva Categoría" className="bg-gray-900 border border-gray-600 rounded-lg p-2 text-white text-sm flex-grow outline-none focus:border-brand-primary" />
                                        <button onClick={() => { const el = document.getElementById('newCat') as HTMLInputElement; if(el.value) { addCategory(el.value); el.value = ''; } }} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded-lg text-sm">Agregar</button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                    {catalogTab === 'promos' && <div className="animate-fadeIn"><PromotionManager promotions={state.business.promotions} products={state.products} categories={state.categories} onAddPromotion={addPromotion} onTogglePromotion={togglePromotion} onDeletePromotion={deletePromotion} /></div>}
                    {catalogTab === 'banners' && <div className="animate-fadeIn"><BannerManager banners={state.banners} promotions={state.business.promotions} onSaveBanner={saveBanner} onDeleteBanner={deleteBanner} googleSheetUrl={state.business.googleSheetUrl} /></div>}
                </div>
            )}

            {activeTab === 'config' && <div className="animate-fadeIn"><BusinessConfig business={state.business} onUpdate={updateBusiness} onSaveToCloud={handleSaveConfig} isSaving={isSavingConfig} onGoToCatalog={() => setActiveTab('products')} fullState={state} /></div>}
            {activeTab === 'rewards_goals' && <LoyaltyAndGoalsManager business={state.business} onUpdateBusiness={updateBusiness} onSaveToCloud={handleSaveConfig} isSaving={isSavingConfig} />}
            {activeTab === 'tables' && <TableRadar config={configToUse} />}
            {activeTab === 'driver_finance' && <DriverFinanceManager scriptUrl={configToUse} />}
            {activeTab === 'staff' && <PartnersManager scriptUrl={configToUse} />}
            {activeTab === 'finance' && <FinanceManager stats={stats} sales={sales} expenses={expenses} onAddExpense={addExpense} onUpdateExpense={updateExpense} onAddSale={addSale} categories={state.business.expenseCategories || []} onAddCategory={addExpenseCategory} onDeleteCategory={deleteExpenseCategory} onEditGoals={() => setActiveTab('rewards_goals')} />}
            {activeTab === 'theme' && (
                <div className="animate-fadeIn">
                    <ThemeSelector currentTheme={state.business.theme || 'default'} customColors={state.business.customThemeColors} customBackground={state.business.customThemeBackground} customFont={state.business.customThemeFont} customEmoji={state.business.customThemeEmoji} customText={state.business.customThemeText} onSelectTheme={(t) => updateBusiness({ theme: t })} onUpdateCustomColors={(c) => updateBusiness({ customThemeColors: c })} onUpdateCustomBackground={(bg) => updateBusiness({ customThemeBackground: bg })} onUpdateCustomFont={(f) => updateBusiness({ customThemeFont: f })} onUpdateCustomEmoji={(e) => updateBusiness({ customThemeEmoji: e })} onUpdateCustomText={(t) => updateBusiness({ customThemeText: t })} />
                    <div className="mt-6 flex justify-end"><button onClick={handleSaveConfig} className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition-all active:scale-95">Guardar Apariencia</button></div>
                </div>
            )}
        </main>

        {viewingOrder && <OrderDetailsModal directOrderData={viewingOrder} onClose={() => setViewingOrder(null)} onArchive={(id) => { archiveOrder(id); setViewingOrder(null); }} onFinishOrder={(order) => { handleOrderCompletion(order); setViewingOrder(null); }} onPrint={(order) => setPrintingOrder(order)} adminPin={state.business.adminPin || '1234'} />}
        {editingOrder && <OrderEditModal order={editingOrder} products={state.products} onClose={() => setEditingOrder(null)} onSave={handleSaveEditedOrder} />}
        {assigningOrder && <AssignDriverModal order={assigningOrder} drivers={availableDrivers} onAssign={(order, driverId) => handleConfirmAssign(order, driverId)} onClose={() => setAssigningOrder(null)} />}
        {isShareModalOpen && <ShareLinkModal onClose={() => setIsShareModalOpen(false)} currentState={state} />}
        {printingOrder && <TicketPrinterModal onClose={() => setPrintingOrder(null)} products={state.products} promotions={state.business.promotions} directOrderData={printingOrder} autoPrint={true} />}
        {isCalculatorOpen && <ProfitCalculatorModal onClose={() => setIsCalculatorOpen(false)} />}
      </div>
    );
};

export default Admin;
