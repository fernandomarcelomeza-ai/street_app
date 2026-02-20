
import { useState, useEffect, useCallback } from 'react';

export const useWakeLock = () => {
  const [isActive, setIsActive] = useState(false);
  const [sentinel, setSentinel] = useState<WakeLockSentinel | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator)) {
      setError("Tu navegador no soporta mantener la pantalla encendida.");
      return;
    }

    try {
      const wakeLock = await (navigator as any).wakeLock.request('screen');
      setSentinel(wakeLock);
      setIsActive(true);
      setError(null);

      wakeLock.addEventListener('release', () => {
        setIsActive(false);
        setSentinel(null);
      });
      console.log('Wake Lock activo: Pantalla mantenida encendida.');
    } catch (err: any) {
      // Capturamos el error y lo guardamos en el estado para mostrarlo si el usuario lo solicitó explícitamente
      let msg = "Error desconocido al activar pantalla siempre encendida.";
      if (err.name === 'NotAllowedError') {
        msg = "Bloqueo denegado. Revisa si tienes 'Ahorro de Batería' activo o permisos bloqueados.";
      } else {
        msg = `Error WakeLock: ${err.message}`;
      }
      setError(msg);
      console.warn(msg);
      setIsActive(false);
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    if (sentinel) {
      try {
        await sentinel.release();
        setSentinel(null);
        setIsActive(false);
        setError(null);
      } catch (e) {
        console.warn("Error releasing wake lock", e);
      }
    }
  }, [sentinel]);

  const toggleWakeLock = useCallback(() => {
    if (isActive) {
      releaseWakeLock();
    } else {
      requestWakeLock();
    }
  }, [isActive, releaseWakeLock, requestWakeLock]);

  // Re-activar si la pestaña vuelve a estar visible (el navegador suelta el lock al minimizar)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isActive && !sentinel) {
        // Intentar reactivar silenciosamente
        requestWakeLock().catch(e => console.warn("Failed to re-acquire wake lock on visibility change", e));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinel) sentinel.release().catch(() => {});
    };
  }, [isActive, sentinel, requestWakeLock]);

  return { isActive, toggleWakeLock, requestWakeLock, releaseWakeLock, error };
};
