
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, doc, getDoc, setDoc, getDocs, updateDoc, deleteDoc, addDoc, query, where, orderBy, limit, writeBatch, increment } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, signInWithPopup, UserCredential } from 'firebase/auth';
import { Product, BusinessInfo, SheetOrder, SheetTableOrder, Banner, Promotion, Driver, AppState, SaleRecord, ExpenseRecord, ClientProfile, CartItem } from '../types';

// Singleton para mantener la instancia de Firebase
let db: any = null;
let auth: any = null;

// Inicializa Firebase dinámicamente o usa la instancia existente
export const initFirebase = (config: any) => {
    if (!config || typeof config === 'string') {
        if (getApps().length) return { db: getFirestore(getApp()), auth: getAuth(getApp()) };
        return null;
    }
    
    if (config.apiKey) {
        try {
            let app;
            if (!getApps().length) {
                app = initializeApp(config);
            } else {
                app = getApp();
            }
            db = getFirestore(app);
            auth = getAuth(app);
            return { db, auth };
        } catch (e) {
            console.error("Error initializing Firebase:", e);
            return null;
        }
    }
    return null;
};

const getDB = (configRaw: any) => {
    const instances = initFirebase(configRaw);
    return instances ? instances.db : null;
};

const getAuthInstance = (configRaw: any) => {
    const instances = initFirebase(configRaw);
    return instances ? instances.auth : null;
};

export const getDataVersion = async (configRaw: any): Promise<number> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return 0;
    try {
        const docRef = doc(dbInstance, 'config', 'dataVersion');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data().version || 0;
        }
        return 0;
    } catch (e) {
        return 0;
    }
};

export const updateDataVersionInDb = async (configRaw: any): Promise<void> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return;
    try {
        const newVersion = Date.now();
        await setDoc(doc(dbInstance, 'config', 'dataVersion'), { version: newVersion }, { merge: true });
    } catch (e) {
        console.error("Error updating data version:", e);
    }
};

export const loginWithGoogle = async (configRaw: any): Promise<{ success: boolean; user?: any; message?: string }> => {
    const authInstance = getAuthInstance(configRaw);
    if (!authInstance) return { success: false, message: "Firebase Auth no configurado" };

    try {
        const provider = new GoogleAuthProvider();
        const result: UserCredential = await signInWithPopup(authInstance, provider);
        const user = result.user;
        
        return { 
            success: true, 
            user: {
                uid: user.uid,
                displayName: user.displayName,
                email: user.email,
                photoURL: user.photoURL,
                phoneNumber: user.phoneNumber
            }
        };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
};

export const testFirebaseConnection = async (configRaw: any): Promise<{ success: boolean; message: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: 'No se pudo inicializar Firebase. Verifica que el JSON sea correcto.' };

    try {
        const timestamp = new Date().toISOString();
        await setDoc(doc(dbInstance, 'system_tests', 'connectivity'), {
            lastTest: timestamp,
            status: 'online',
            message: 'Conexión verificada desde el Panel Admin',
            ok: true
        });
        return { success: true, message: `✅ ¡Conexión Exitosa! Datos escritos correctamente a las ${timestamp.split('T')[1].split('.')[0]}` };
    } catch (e: any) {
        return { success: false, message: `❌ Error de Conexión: ${e.message || e.toString()}` };
    }
};

export const initializeFirestoreStructure = async (configRaw: any, initialState: AppState): Promise<{ success: boolean; message: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: 'Firebase no configurado.' };

    try {
        const batch = writeBatch(dbInstance);

        const configRef = doc(dbInstance, 'config', 'businessInfo');
        batch.set(configRef, initialState.business);
        
        const versionRef = doc(dbInstance, 'config', 'dataVersion');
        batch.set(versionRef, { version: Date.now() });

        if (initialState.products.length > 0) {
            initialState.products.forEach(p => {
                const prodRef = doc(dbInstance, 'products', p.id);
                batch.set(prodRef, p);
            });
        }

        if (initialState.business.promotions && initialState.business.promotions.length > 0) {
            initialState.business.promotions.forEach(promo => {
                const promoRef = doc(dbInstance, 'promotions', promo.id);
                batch.set(promoRef, promo);
            });
        }

        if (initialState.banners.length > 0) {
            initialState.banners.forEach(b => {
                const bannerRef = doc(dbInstance, 'banners', b.id);
                batch.set(bannerRef, b);
            });
        }
        
        if (initialState.vendors && initialState.vendors.length > 0) {
             initialState.vendors.forEach(v => {
                const vendorRef = doc(dbInstance, 'vendors', v.id);
                batch.set(vendorRef, v);
            });
        }

        await batch.commit();
        return { success: true, message: '✅ Base de datos construida con éxito.' };

    } catch (e: any) {
        return { success: false, message: `❌ Error al crear colecciones: ${e.message}` };
    }
};

export const fetchProducts = async (configRaw: any): Promise<Product[]> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return [];
    try {
        const q = query(collection(dbInstance, 'products'));
        const querySnapshot = await getDocs(q);
        const products: Product[] = [];
        querySnapshot.forEach((doc) => {
            products.push({ id: doc.id, ...doc.data() } as Product);
        });
        return products;
    } catch (e) { return []; }
};

export const saveProductInSheet = async (configRaw: any, product: Product): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await setDoc(doc(dbInstance, 'products', product.id), product, { merge: true });
        return true;
    } catch (e) { return false; }
};

export const deleteProductInSheet = async (configRaw: any, productId: string): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await deleteDoc(doc(dbInstance, 'products', productId));
        return true;
    } catch (e) { return false; }
};

export const batchUpdateProductsInSheet = async (configRaw: any, products: Product[]): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        const batchPromises = products.map(p => setDoc(doc(dbInstance, 'products', p.id), p, { merge: true }));
        await Promise.all(batchPromises);
        return true;
    } catch(e) { return false; }
};

export const fetchBusinessInfo = async (configRaw: any): Promise<Partial<BusinessInfo>> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return {};
    try {
        const docRef = doc(dbInstance, 'config', 'businessInfo');
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() as Partial<BusinessInfo> : {};
    } catch (e) { return {}; }
};

export const saveBusinessInfoToSheet = async (configRaw: any, businessInfo: BusinessInfo): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        // 1. Guardar la configuración
        await setDoc(doc(dbInstance, 'config', 'businessInfo'), businessInfo, { merge: true });
        // 2. IMPORTANTE: Actualizar la versión para que los clientes refresquen
        await updateDataVersionInDb(configRaw);
        return true;
    } catch (e) { return false; }
};

export const sendOrderToSheet = async (configRaw: any, orderData: any, profileId?: string | null, pointsEarned?: number, pointsSpent?: number, cartItems?: CartItem[]): Promise<{ success: boolean; message?: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: 'Offline' };
    try {
        const timestamp = String(Date.now());
        const orderId = orderData.id || `order-${timestamp}`;
        const finalOrder = {
            ...orderData,
            id: orderId,
            timestamp: timestamp,
            status: 'pending',
            date: new Date().toISOString(),
            profileId: profileId || null,
            pointsEarned: pointsEarned || 0,
            pointsSpent: pointsSpent || 0
        };
        
        // 1. Guardar el pedido
        await setDoc(doc(dbInstance, 'orders', orderId), finalOrder);

        // 2. Descontar Stock (si hay items)
        if (cartItems && cartItems.length > 0) {
            const batch = writeBatch(dbInstance);
            let hasUpdates = false;

            cartItems.forEach(item => {
                if (item.stock !== null && item.stock !== undefined) {
                    const productRef = doc(dbInstance, 'products', item.id);
                    batch.update(productRef, {
                        stock: increment(-item.quantity)
                    });
                    hasUpdates = true;
                }
            });

            if (hasUpdates) {
                await batch.commit();
                updateDataVersionInDb(configRaw);
            }
        }

        return { success: true, message: orderId };
    } catch (e: any) { return { success: false, message: e.message }; }
};

export const fetchOrdersFromSheet = async (configRaw: any): Promise<SheetOrder[]> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return [];
    try {
        const q = query(collection(dbInstance, 'orders'), orderBy('timestamp', 'desc'), limit(50));
        const querySnapshot = await getDocs(q);
        const orders: SheetOrder[] = [];
        querySnapshot.forEach((doc) => orders.push(doc.data() as SheetOrder));
        return orders;
    } catch (e) { return []; }
};

export const updateOrderStatusInSheet = async (configRaw: any, orderId: string, status: string): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        let ref = doc(dbInstance, 'orders', orderId);
        await updateDoc(ref, { status });
        return true;
    } catch (e) {
        try {
            const q = query(collection(dbInstance, 'orders'), where('timestamp', '==', orderId));
            const snap = await getDocs(q);
            if (!snap.empty) {
                await updateDoc(doc(dbInstance, 'orders', snap.docs[0].id), { status });
                return true;
            }
        } catch (e2) {}
        return false;
    }
};

// ASIGNAR CHOFER A PEDIDO
export const assignDriverToOrder = async (configRaw: any, orderId: string, driverId: string): Promise<{ success: boolean; message?: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: "Error de conexión" };
    try {
        await updateDoc(doc(dbInstance, 'orders', orderId), {
            assignedDriverId: driverId,
            status: 'assigned', // Cambia estado a asignado automáticamente
            assignedAt: Date.now()
        });
        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

// BUSCAR PEDIDOS DE UN CHOFER
export const fetchDriverTasks = async (configRaw: any, driverId: string): Promise<{ success: boolean; data?: { offered: any[], assigned: any[] } }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false };
    
    try {
        // Buscar pedidos asignados a este driver que NO estén entregados ni archivados
        const q = query(
            collection(dbInstance, 'orders'), 
            where('assignedDriverId', '==', driverId),
            orderBy('timestamp', 'desc'),
            limit(20)
        );
        
        const snap = await getDocs(q);
        const tasks: any[] = [];
        const offered: any[] = []; // En Firebase, podríamos usar una colección separada para "ofertas", pero simplificamos con asignación directa

        snap.forEach(doc => {
            const order = doc.data();
            // Filtrar solo los activos
            if (['assigned', 'picked_up'].includes(order.status)) {
                tasks.push(order);
                // Si acaba de ser asignado, lo tratamos como "oferta" para que suene la alarma
                if (order.status === 'assigned') {
                    offered.push(order);
                }
            }
        });

        return { success: true, data: { offered, assigned: tasks } };
    } catch (e) {
        console.error("Error fetching tasks:", e);
        return { success: false };
    }
};

export const archiveOrderInSheet = async (configRaw: any, orderId: string): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await updateDoc(doc(dbInstance, 'orders', orderId), { status: 'archived' });
        return true;
    } catch (e) { return false; }
};

export const updateOrderDetailsInSheet = async (configRaw: any, orderId: string, newDetails: string, newTotal: number): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await updateDoc(doc(dbInstance, 'orders', orderId), { 
            orderDetails: newDetails,
            total: newTotal
        });
        return true;
    } catch (e) {
        return false;
    }
};

export const checkOrderStatus = async (configRaw: any, phone: string): Promise<{ success: boolean, order?: SheetOrder, message?: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false };
    try {
        const q = query(collection(dbInstance, 'orders'), where('phone', '==', phone));
        const snap = await getDocs(q);
        if (!snap.empty) {
            const orders = snap.docs.map(d => d.data() as SheetOrder);
            orders.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
            return { success: true, order: orders[0] };
        }
        return { success: false, message: 'No encontrado' };
    } catch (e) { 
        return { success: false }; 
    }
};

export const saveSaleToDb = async (configRaw: any, sale: SaleRecord): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await addDoc(collection(dbInstance, 'sales'), {
            ...sale,
            timestamp: Date.now(),
            date: new Date().toISOString().split('T')[0]
        });
        return true;
    } catch (e) {
        return false;
    }
};

export const saveExpenseToDb = async (configRaw: any, expense: ExpenseRecord): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        await addDoc(collection(dbInstance, 'expenses'), {
            ...expense,
            timestamp: Date.now(),
            date: new Date().toISOString().split('T')[0]
        });
        return true;
    } catch (e) {
        return false;
    }
};

const parseSafeTimestamp = (val: any): number => {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
        if (/^\d+$/.test(val)) return parseInt(val, 10);
        const d = new Date(val);
        if (!isNaN(d.getTime())) return d.getTime();
    }
    return 0;
};

export const fetchFinanceSummary = async (configRaw: any) => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return null;

    try {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const currentDay = now.getDate();

        let expensesSnap;
        try {
            const expensesQ = query(collection(dbInstance, 'expenses'), orderBy('timestamp', 'desc'), limit(2000));
            expensesSnap = await getDocs(expensesQ);
        } catch(queryError) {
             const fallbackQ = query(collection(dbInstance, 'expenses'), limit(2000));
             expensesSnap = await getDocs(fallbackQ);
        }

        let salesSnap;
        try {
             const salesQ = query(collection(dbInstance, 'sales'), orderBy('timestamp', 'desc'), limit(2000));
             salesSnap = await getDocs(salesQ);
        } catch(queryError: any) {
             const fallbackQ = query(collection(dbInstance, 'sales'), limit(2000));
             salesSnap = await getDocs(fallbackQ);
        }

        // FIX: Removed fetching 'orders' to prevent double counting. 
        // Sales should only come from the 'sales' collection which is populated when an order is finished.

        const stats = {
            today: { sales: 0, cost: 0, expenses: 0, profit: 0 },
            month: { sales: 0, cost: 0, expenses: 0, profit: 0 },
            year: { sales: 0, cost: 0, expenses: 0, profit: 0 },
            recentSales: [] as SaleRecord[],
            recentExpenses: [] as ExpenseRecord[]
        };

        const allSales: SaleRecord[] = [];

        salesSnap.forEach(doc => {
            const data = doc.data();
            let ts = parseSafeTimestamp(data.timestamp);
            if (ts === 0 && data.date) ts = parseSafeTimestamp(data.date);
            const amount = Number(data.total) || Number(data.amount) || 0;
            const cost = Number(data.cost) || 0;

            const record: SaleRecord = { 
                id: doc.id, 
                customerName: data.customerName || 'Venta Manual', 
                total: amount, 
                cost: cost,
                paymentMethod: data.paymentMethod || 'cash',
                itemsSummary: data.itemsSummary || 'Venta registrada en caja',
                date: data.date || new Date(ts).toISOString(),
                timestamp: ts 
            };
            allSales.push(record);
        });

        allSales.forEach(sale => {
            const dateObj = new Date(sale.timestamp);
            const amount = sale.total;
            const cost = sale.cost || 0;

            if (dateObj.getFullYear() === currentYear) {
                stats.year.sales += amount;
                stats.year.cost += cost;
                if (dateObj.getMonth() === currentMonth) {
                    stats.month.sales += amount;
                    stats.month.cost += cost;
                    if (dateObj.getDate() === currentDay) {
                        stats.today.sales += amount;
                        stats.today.cost += cost;
                    }
                }
            }
        });

        const allExpenses: ExpenseRecord[] = [];
        expensesSnap.forEach(doc => {
            const data = doc.data();
            let ts = parseSafeTimestamp(data.timestamp);
            if (ts === 0 && data.date) ts = parseSafeTimestamp(data.date);
            const amount = Number(data.amount) || 0;
            
            const record: ExpenseRecord = {
                id: doc.id,
                description: data.description || 'Gasto',
                amount: amount,
                category: data.category || 'Varios',
                date: data.date || new Date(ts).toISOString(),
                timestamp: ts
            };
            
            allExpenses.push(record);
            
            const dateObj = new Date(ts);
            if (dateObj.getFullYear() === currentYear) {
                stats.year.expenses += amount;
                if (dateObj.getMonth() === currentMonth) {
                    stats.month.expenses += amount;
                    if (dateObj.getDate() === currentDay) {
                        stats.today.expenses += amount;
                    }
                }
            }
        });

        stats.today.profit = stats.today.sales - stats.today.cost - stats.today.expenses;
        stats.month.profit = stats.month.sales - stats.month.cost - stats.month.expenses;
        stats.year.profit = stats.year.sales - stats.year.cost - stats.year.expenses;

        stats.recentSales = allSales.sort((a, b) => b.timestamp - a.timestamp);
        stats.recentExpenses = allExpenses.sort((a, b) => b.timestamp - a.timestamp);

        return stats;

    } catch (e) {
        console.error("Error fetching finance summary:", e);
        return null;
    }
};

export const fetchActiveTables = async (configRaw: any): Promise<SheetTableOrder[]> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return [];
    try {
        const q = query(collection(dbInstance, 'tables'));
        const snap = await getDocs(q);
        const tables: SheetTableOrder[] = [];
        snap.forEach(doc => tables.push({ id: doc.id, ...doc.data() } as SheetTableOrder));
        return tables;
    } catch (e) { return []; }
};

export const updateTableInSheet = async (configRaw: any, tableData: any): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        const id = tableData.tableNumber || 'unknown';
        await setDoc(doc(dbInstance, 'tables', id), { ...tableData, lastUpdate: new Date().toISOString() }, { merge: true });
        return true;
    } catch (e) { return false; }
};

export const addItemsToTable = async (configRaw: any, tableNumber: string, newItems: string, newTotal: number): Promise<boolean> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return false;
    try {
        const tableRef = doc(dbInstance, 'tables', tableNumber);
        const tableSnap = await getDoc(tableRef);

        if (tableSnap.exists()) {
            const currentData = tableSnap.data();
            const currentItems = currentData.items || '';
            const currentTotal = Number(currentData.total) || 0;

            const updatedItems = currentItems ? `${currentItems}\n${newItems}` : newItems;
            const updatedTotal = currentTotal + newTotal;

            await updateDoc(tableRef, {
                items: updatedItems,
                total: updatedTotal,
                lastUpdate: new Date().toISOString()
            });
        } else {
            // Si la mesa no existe (se cerró?), la recreamos
             await setDoc(tableRef, {
                tableNumber,
                items: newItems,
                total: newTotal,
                status: 'open',
                lastUpdate: new Date().toISOString()
            });
        }
        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
};

export const closeTableInSheet = async (configRaw: any, tableNumber: string): Promise<{success: boolean, message?: string}> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false };
    try {
        await deleteDoc(doc(dbInstance, 'tables', tableNumber));
        return { success: true };
    } catch (e) { return { success: false }; }
};

export const fetchPromotions = async (configRaw: any): Promise<Promotion[]> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return [];
    try {
        const q = query(collection(dbInstance, 'promotions'));
        const snap = await getDocs(q);
        const list: Promotion[] = [];
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as Promotion));
        return list;
    } catch (e) { return []; }
};

export const savePromotionToSheet = async (configRaw: any, promotion: Promotion) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) await setDoc(doc(dbInstance, 'promotions', promotion.id), promotion);
    return true;
};

export const deletePromotionFromSheet = async (configRaw: any, id: string) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) await deleteDoc(doc(dbInstance, 'promotions', id));
    return true;
};

export const fetchBanners = async (configRaw: any): Promise<Banner[]> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return [];
    try {
        const snap = await getDocs(collection(dbInstance, 'banners'));
        const list: Banner[] = [];
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as Banner));
        return list;
    } catch (e) { return []; }
};

export const saveBannerToSheet = async (configRaw: any, banner: Banner) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) await setDoc(doc(dbInstance, 'banners', banner.id), banner);
    return true;
};

export const deleteBannerFromSheet = async (configRaw: any, id: string) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) await deleteDoc(doc(dbInstance, 'banners', id));
    return true;
};

export const fetchDrivers = async (configRaw: any) => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, data: [] };
    try {
        const snap = await getDocs(collection(dbInstance, 'drivers'));
        const list: Driver[] = [];
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as Driver));
        return { success: true, data: list };
    } catch (e) { return { success: false }; }
};

export const updateDriverLocationInSheet = async (configRaw: any, location: any) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) await setDoc(doc(dbInstance, 'driverLocations', location.driverId), location);
};

export const fetchDriverLocations = async (configRaw: any) => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false };
    try {
        const snap = await getDocs(collection(dbInstance, 'driverLocations'));
        const list: any[] = [];
        snap.forEach(doc => list.push(doc.data()));
        return { success: true, data: list };
    } catch (e) { return { success: false }; }
};

export const fetchPendingRegistrations = async (configRaw: any) => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: true, data: { drivers: [] }, message: "DB not initialized" };
    try {
        const snap = await getDocs(collection(dbInstance, 'pendingDrivers'));
        const list: any[] = [];
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
        return { success: true, data: { drivers: list }, message: "" };
    } catch (e: any) { return { success: false, message: e.message }; }
};

export const registerDriverRequest = async (configRaw: any, driverData: any): Promise<{ success: boolean; message?: string }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: "Error de conexión con Firebase" };
    try {
        // Add to 'pendingDrivers' collection
        await addDoc(collection(dbInstance, 'pendingDrivers'), {
            ...driverData,
            status: 'pending',
            timestamp: Date.now()
        });
        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

export const managePartner = async (configRaw: any, action: string, sheetName: string, id: string) => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: "DB not initialized" };
    try {
        if (action === 'approve_registration') {
            const pendingRef = doc(dbInstance, 'pendingDrivers', id);
            const pendingSnap = await getDoc(pendingRef);
            if (pendingSnap.exists()) {
                const data = pendingSnap.data();
                await setDoc(doc(dbInstance, 'drivers', id), { ...data, status: 'approved', isOnline: false });
                await deleteDoc(pendingRef);
                return { success: true, message: "Approved" };
            }
        } else if (action === 'reject_registration') {
            await deleteDoc(doc(dbInstance, 'pendingDrivers', id));
            return { success: true, message: "Rejected" };
        }
        return { success: false, message: "Unknown action" };
    } catch (e: any) { return { success: false, message: e.message }; }
};

export const deletePartnerFromSheet = async (configRaw: any, action: string, idKey: string, id: string) => {
    const dbInstance = getDB(configRaw);
    if (dbInstance) {
        await deleteDoc(doc(dbInstance, 'drivers', id));
        return { success: true, message: "Deleted" };
    }
    return { success: false, message: "DB not initialized" };
};

export const sendExpenseToSheet = saveExpenseToDb;

// === CLIENT AUTHENTICATION IMPLEMENTATION ===

// Fetch full profile by UID
export const getClientProfile = async (configRaw: any, uid: string): Promise<ClientProfile | null> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return null;
    try {
        const docRef = doc(dbInstance, 'clients', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as ClientProfile;
        }
        return null;
    } catch (e) {
        console.error("Error fetching client profile:", e);
        return null;
    }
};

// Create or Update Client Profile
export const saveClientProfile = async (configRaw: any, profile: ClientProfile): Promise<{ success: boolean; message?: string; profile?: ClientProfile }> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: 'Firebase no configurado' };
    
    try {
        await setDoc(doc(dbInstance, 'clients', profile.id), profile, { merge: true });
        return { success: true, profile };
    } catch (e: any) {
        console.error("Error saving client profile:", e);
        return { success: false, message: e.message };
    }
};

export const loginClient = async (configRaw: any, phone: string, pin: string): Promise<{success: boolean; message?: string; profile?: ClientProfile}> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: "DB no conectada" };
    
    try {
        const q = query(collection(dbInstance, 'clients'), where('phone', '==', phone), where('pin', '==', pin));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
            const profile = { id: snap.docs[0].id, ...snap.docs[0].data() } as ClientProfile;
            return { success: true, profile };
        }
        return { success: false, message: "Credenciales inválidas" };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

export const registerClient = async (configRaw: any, profileData: Partial<ClientProfile>): Promise<{success: boolean; message?: string; profile?: ClientProfile}> => {
    const dbInstance = getDB(configRaw);
    if (!dbInstance) return { success: false, message: "DB no conectada" };
    
    try {
        // Verificar si el teléfono ya existe
        if (profileData.phone) {
            const q = query(collection(dbInstance, 'clients'), where('phone', '==', profileData.phone));
            const snap = await getDocs(q);
            if (!snap.empty) {
                return { success: false, message: "El teléfono ya está registrado." };
            }
        }

        const newProfile: ClientProfile = {
            id: `client-${Date.now()}`,
            name: profileData.name || '',
            phone: profileData.phone || '',
            address: profileData.address || '',
            locality: profileData.locality || '',
            notes: '',
            points: 500, // Bono bienvenida 500
            lifetimePoints: 500,
            pin: profileData.pin || '0000',
            ...profileData
        };

        await setDoc(doc(dbInstance, 'clients', newProfile.id), newProfile);
        return { success: true, profile: newProfile };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

// ============================================

export const fetchRanking = async (c:any) => [];
export const processManualPurchase = async (c:any, d:any) => ({ success: true, message: "Procesado" });
export const redeemReward = async (c:any, cid:string, p:number, d:string) => ({ success: true, message: "Canjeado" });
export const updateDriverSettings = async (c:any, did:string, s:any) => true;
export const uploadImageToDriveInSheet = async (c:any, f:string, b:string, n:string, m:string): Promise<{success: boolean; message?: string; url?: string}> => ({ success: false, message: "Storage pendiente", url: "" });
export const findAndResolveRpsDuel = async (c:any, u:any, p:number, m:any): Promise<{success: boolean; message?: string; duel?: any}> => ({ success: false, message: "Duel pendiente", duel: null });
export const getDuelStatus = async (c:any, did:string): Promise<{success: boolean; message?: string; duel?: any}> => ({ success: false, message: "Status pendiente", duel: null });
export const cancelRpsDuel = async (c:any, did:string, u:string) => ({ success: true, message: "Cancelado" });
