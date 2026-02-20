
import { BusinessInfo, BusinessHours } from '../types';

/**
 * Convierte un string de hora "HH:MM" a minutos desde las 00:00.
 * Retorna -1 si el formato es inválido.
 */
const timeToMinutes = (timeStr: string): number => {
    if (!timeStr || !timeStr.includes(':')) return -1;
    const [hours, minutes] = timeStr.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return -1;
    return hours * 60 + minutes;
};

/**
 * Verifica si un momento específico (en minutos) cae dentro de un rango de apertura/cierre.
 * Soporta rangos que cruzan la medianoche (ej: 22:00 a 02:00).
 */
const isWithinRange = (currentMinutes: number, openStr: string, closeStr: string): boolean => {
    const open = timeToMinutes(openStr);
    const close = timeToMinutes(closeStr);

    if (open === -1 || close === -1) return false;

    if (close < open) {
        // Rango nocturno (cruza medianoche, ej: 22:00 a 02:00)
        // Está abierto si es mas tarde que la apertura (22:00...23:59) 
        // O si es más temprano que el cierre (00:00...02:00)
        return currentMinutes >= open || currentMinutes < close;
    } else {
        // Rango normal (mismo día, ej: 10:00 a 15:00)
        return currentMinutes >= open && currentMinutes < close;
    }
};

/**
 * Función principal para determinar el estado del negocio.
 * PRIORIDAD: 
 * 1. Manual Override (Forzador desde Admin)
 * 2. Horarios programados (Reloj)
 */
export const checkIsBusinessOpen = (business: BusinessInfo): { isOpen: boolean; nextOpenTime?: string } => {
    // 1. REVISIÓN DE FORZADORES MANUALES (Prioridad Máxima)
    // Si el admin puso "Forzar ABIERTO", devolvemos true sin mirar la hora.
    if (business.manualOverride === 'open') {
        return { isOpen: true, nextOpenTime: '' };
    }
    // Si el admin puso "Forzar CERRADO", devolvemos false sin mirar la hora.
    if (business.manualOverride === 'closed') {
        return { isOpen: false, nextOpenTime: 'Cerrado momentáneamente' };
    }

    // 2. OBTENER HORA ACTUAL DEL DISPOSITIVO
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // 3. VERIFICAR RANGOS ACTIVOS (Modo Auto)
    const ranges = [business.hours1, business.hours2];
    let isOpen = false;

    for (const range of ranges) {
        if (range.enabled && isWithinRange(currentMinutes, range.open, range.close)) {
            isOpen = true;
            break; // Si encaja en alguno, ya está abierto
        }
    }

    if (isOpen) {
        return { isOpen: true };
    }

    // 4. SI ESTÁ CERRADO, CALCULAR PRÓXIMA APERTURA PARA EL MENSAJE
    let nextOpeningLabel = "Consultar horarios";
    let minMinutesUntilOpen = Infinity;

    for (const range of ranges) {
        if (!range.enabled) continue;

        const openMinutes = timeToMinutes(range.open);
        if (openMinutes === -1) continue;

        let minutesUntilOpen = openMinutes - currentMinutes;
        
        // Si el horario de apertura ya pasó hoy (ej: son las 20:00 y abría a las 10:00),
        // asumimos que la próxima apertura es mañana a esa hora.
        if (minutesUntilOpen <= 0) {
            minutesUntilOpen += 1440; // +24 horas en minutos
        }

        if (minutesUntilOpen < minMinutesUntilOpen) {
            minMinutesUntilOpen = minutesUntilOpen;
            // Formato amigable
            if (minutesUntilOpen > (1440 - currentMinutes)) {
                 nextOpeningLabel = `Mañana ${range.open} hs`;
            } else {
                 nextOpeningLabel = `${range.open} hs`;
            }
        }
    }

    return { isOpen: false, nextOpenTime: nextOpeningLabel };
};

// Mantenemos esta exportación para que el Admin pinte los botones verdes/grises en la config
export const isTimeInRange = (currentParams: { hours: number; minutes: number }, range: BusinessHours): boolean => {
    if (!range.enabled) return false;
    const currentTotal = currentParams.hours * 60 + currentParams.minutes;
    return isWithinRange(currentTotal, range.open, range.close);
};
