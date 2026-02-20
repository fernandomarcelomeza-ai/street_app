
import { useState, useEffect, useRef, useCallback } from 'react';
import { SheetOrder, BusinessInfo } from '../types';
import { fetchOrdersFromSheet, archiveOrderInSheet } from '../services/googleSheetsService';
import { playCustomAlert, playSilentPing } from '../utils/audioUtils';

export const useOrderRadar = (businessInfo: BusinessInfo | undefined) => {
    const config = businessInfo?.firebaseConfig || businessInfo?.googleSheetUrl;
    const [orders, setOrders] = useState<SheetOrder[]>([]);
    const [isPolling, setIsPolling] = useState(true);
    const [connectionError, setConnectionError] = useState(false);
    const [newOrderAlertData, setNewOrderAlertData] = useState<SheetOrder | null>(null);
    const [screenFlash, setScreenFlash] = useState(false);
    
    const knownOrderIds = useRef<Set<string>>(new Set());
    const alertIntervalRef = useRef<number | null>(null);
    const isFetching = useRef(false); // Evitar peticiones simultáneas

    const playAlert = useCallback((repeatCount: number = 1) => {
        if (!businessInfo?.alertSettings) return;
        const { sound, vibration, screenFlash: flashEnabled } = businessInfo.alertSettings;
        
        // Función auxiliar para el efecto visual
        const triggerFlash = () => {
            if (flashEnabled) {
                setScreenFlash(true);
                setTimeout(() => setScreenFlash(false), 500);
            }
        };

        // Ejecutar flash inicial
        triggerFlash();

        // Reproducir sonido con repeticiones y flash sincronizado
        playCustomAlert(sound, vibration, {
            repeat: repeatCount,
            onRepeat: triggerFlash // Flashear en cada repetición del bucle
        });
    }, [businessInfo]);

    const stopAlert = useCallback(() => {
        if (alertIntervalRef.current) {
            clearInterval(alertIntervalRef.current);
            alertIntervalRef.current = null;
        }
    }, []);

    const checkForOrders = useCallback(async () => {
        // Ensure polling happens even if user thinks it stopped, auto-recover
        if (!config) return;
        if (isFetching.current) return;

        isFetching.current = true;
        try {
            // console.log("📡 Radar: Checking...");
            const result = await fetchOrdersFromSheet(config);
            
            // FILTRO DE SEGURIDAD: 
            // Eliminar explícitamente los pedidos archivados para que no vuelvan a aparecer
            const fetched = result.filter(o => o.status !== 'archived'); 
            
            if (Array.isArray(fetched)) {
                // Detectar nuevos solo si ya conocíamos algunos (evitar alarma al cargar la app)
                if (knownOrderIds.current.size > 0) {
                    const newOnes = fetched.filter(o => !knownOrderIds.current.has(String(o.timestamp)));
                    if (newOnes.length > 0 && !newOrderAlertData) {
                        // Alert only for pending orders
                        const pendingNew = newOnes.filter(o => o.status === 'pending');
                        if (pendingNew.length > 0) {
                            setNewOrderAlertData(pendingNew[0]);
                            
                            // 1. SONAR 6 VECES EN BUCLE (Prioridad Inmediata)
                            playAlert(6); 
                            
                            // 2. Establecer recordatorio persistente (suena 1 vez cada 15 segundos si no se atiende)
                            if (alertIntervalRef.current) clearInterval(alertIntervalRef.current);
                            alertIntervalRef.current = window.setInterval(() => playAlert(1), 15000);
                        }
                    }
                }

                setOrders(fetched);
                // Actualizar registro de IDs conocidos
                const currentIds = new Set<string>();
                fetched.forEach(o => currentIds.add(String(o.timestamp)));
                knownOrderIds.current = currentIds;
                
                setConnectionError(false);
            }
        } catch (e) {
            console.error("Error Radar:", e);
            setConnectionError(true);
        } finally {
            isFetching.current = false;
        }
    }, [config, playAlert, newOrderAlertData]);

    useEffect(() => {
        if (isPolling) {
            checkForOrders(); // Immediate check
            
            // 1. INTERVALO DE DATOS (Cada 10s)
            const dataInterval = setInterval(checkForOrders, 10000); 
            
            // 2. INTERVALO "LATIDO" DE AUDIO (Cada 25s)
            // Esto reproduce un micro sonido imperceptible para mantener el AudioContext despierto
            // y evitar que Chrome/Safari congelen la pestaña si está en segundo plano.
            const heartbeatInterval = setInterval(() => {
                playSilentPing();
            }, 25000);

            return () => {
                clearInterval(dataInterval);
                clearInterval(heartbeatInterval);
                stopAlert();
            };
        }
    }, [isPolling, checkForOrders, stopAlert]);

    const clearAlert = useCallback(() => {
        setNewOrderAlertData(null);
        stopAlert();
    }, [stopAlert]);

    const archiveOrder = useCallback(async (orderId: string) => {
        // Optimista: quitar de la vista ya
        setOrders(prev => prev.filter(o => String(o.id) !== String(orderId)));
        
        if (config && !String(orderId).startsWith('demo-')) {
            await archiveOrderInSheet(config, orderId);
        }
    }, [config]);
    
    // NEW: Update local order data immediately (Optimistic UI)
    const updateLocalOrder = useCallback((orderId: string, updates: Partial<SheetOrder>) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updates } : o));
    }, []);
    
    const refreshOrders = () => {
        knownOrderIds.current.clear();
        checkForOrders();
    };

    const addDemoOrder = useCallback(() => {
        const timestamp = String(Date.now());
        const demoOrder: SheetOrder = {
            id: `demo-${timestamp}`,
            timestamp: timestamp,
            date: new Date().toLocaleDateString(),
            customerName: 'Cliente PRUEBA',
            address: 'Calle Falsa 123',
            phone: '555-LOCAL',
            orderDetails: '1x Hamburguesa Demo',
            total: 10.00,
            paymentMethod: 'cash',
            notes: 'Test local',
            deliveryMethod: 'pickup',
            status: 'pending'
        };
        setOrders(prev => [demoOrder, ...prev]);
        setNewOrderAlertData(demoOrder);
        
        // Demo también suena 6 veces
        playAlert(6);
        alertIntervalRef.current = window.setInterval(() => playAlert(1), 15000);
    }, [playAlert]);

    return {
        orders,
        setOrders,
        isPolling,
        newOrderAlertData,
        clearAlert,
        connectionError,
        archiveOrder,
        updateLocalOrder,
        refreshOrders,
        addDemoOrder,
        screenFlash
    };
};
