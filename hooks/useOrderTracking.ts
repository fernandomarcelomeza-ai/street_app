
import { useState, useEffect, useRef, useCallback } from 'react';
import { checkOrderStatus } from '../services/googleSheetsService';
import { SheetOrder } from '../types';

const TRACKING_KEY = 'sm_active_order_phone';

export const useOrderTracking = (config: any) => {
    const [activeOrder, setActiveOrder] = useState<SheetOrder | null>(null);
    const [isPolling, setIsPolling] = useState(false);
    const [trackingPhone, setTrackingPhone] = useState<string | null>(() => {
        return localStorage.getItem(TRACKING_KEY);
    });
    const [isLoading, setIsLoading] = useState(false);

    const checkStatus = useCallback(async () => {
        if (!config || !trackingPhone) return;
        
        setIsLoading(true);
        try {
            const result = await checkOrderStatus(config, trackingPhone);
            if (result.success && result.order) {
                setActiveOrder(result.order);
            } else {
                // Si no se encuentra, podríamos limpiar el estado, 
                // pero por seguridad lo dejamos para evitar parpadeos si hay error de red
            }
        } catch (e) {
            console.error("Error checking order status", e);
        } finally {
            setIsLoading(false);
        }
    }, [config, trackingPhone]);

    // Start tracking when phone is set (ONLY ONCE, NO INTERVAL)
    useEffect(() => {
        if (trackingPhone && config) {
            setIsPolling(true);
            checkStatus(); // Check immediate
            
            // ELIMINADO: Intervalo de sondeo automático para ahorrar lecturas de BD
            // const interval = setInterval(checkStatus, 5000); 
            // return () => clearInterval(interval);
        } else {
            setIsPolling(false);
        }
    }, [trackingPhone, config, checkStatus]);

    const startTracking = (phone: string | number) => {
        const cleanPhone = String(phone).trim();
        if (cleanPhone) {
            localStorage.setItem(TRACKING_KEY, cleanPhone);
            setTrackingPhone(cleanPhone);
        }
    };

    const stopTracking = () => {
        localStorage.removeItem(TRACKING_KEY);
        setTrackingPhone(null);
        setActiveOrder(null);
    };

    return {
        activeOrder,
        setActiveOrder, // EXPOSED FOR OPTIMISTIC UI
        isPolling,
        isLoading,
        startTracking,
        stopTracking,
        refreshStatus: checkStatus
    };
};
