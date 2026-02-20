
import { useState, useEffect, useRef, useCallback } from 'react';
import { SheetTableOrder } from '../types';
import { fetchActiveTables, closeTableInSheet } from '../services/googleSheetsService';

export const useTableRadar = (config: any) => {
    const [tables, setTables] = useState<SheetTableOrder[]>([]);
    const [isPolling, setIsPolling] = useState(false);
    const [connectionError, setConnectionError] = useState(false);
    const consecutiveErrors = useRef(0);
    const isFetching = useRef(false);

    const checkForTables = useCallback(async () => {
        if (!config || isFetching.current) return;
        
        isFetching.current = true;
        try {
            const fetchedTables = await fetchActiveTables(config);
            setTables(fetchedTables);
            consecutiveErrors.current = 0;
            // Solo reseteamos el error si tuvimos éxito, para evitar flasheos
            setConnectionError(false);
        } catch (e) {
            consecutiveErrors.current += 1;
            if (consecutiveErrors.current >= 3) {
                console.error("Table Radar stopped due to connection errors.");
                // No detenemos el polling automáticamente para permitir reintentos silenciosos, 
                // pero marcamos el error visualmente.
                setConnectionError(true);
            }
        } finally {
            isFetching.current = false;
        }
    }, [config]);

    useEffect(() => {
        let interval: number;
        if (isPolling && config) {
            checkForTables(); // Carga inicial inmediata
            interval = window.setInterval(checkForTables, 10000); // Check cada 10 segundos
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isPolling, config, checkForTables]);

    const startRadar = useCallback(() => {
        setConnectionError(false);
        consecutiveErrors.current = 0;
        setIsPolling(true);
    }, []);
    
    const stopRadar = useCallback(() => setIsPolling(false), []);

    const closeTable = useCallback(async (tableNumber: string): Promise<{ success: boolean; message?: string }> => {
        if (config) {
            const result = await closeTableInSheet(config, tableNumber);
            if (result.success) {
                // Forzar actualización inmediata para confirmar visualmente
                // Nota: Si isFetching es true, checkForTables no hará nada, pero la UI se actualizará en el próximo ciclo
                await checkForTables();
                return { success: true };
            } else {
                return { success: false, message: result.message };
            }
        }
        return { success: true };
    }, [config, checkForTables]);

    return { tables, isPolling, startRadar, stopRadar, connectionError, closeTable };
};
