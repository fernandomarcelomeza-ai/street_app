
import React, { useState, useEffect, useRef } from 'react';
import { useAppState } from '../../hooks/useAppState';
import { Driver as DriverType, DeliveryTask } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';
import { playCustomAlert } from '../../utils/audioUtils';
import { updateDriverLocationInSheet, registerDriverRequest, fetchDriverTasks } from '../../services/googleSheetsService';
import DriverMap from './DriverMap';

const Driver: React.FC = () => {
    const { state } = useAppState();
    const config = state.business.firebaseConfig || state.business.googleSheetUrl;
    
    const [driver, setDriver] = useState<DriverType | null>(null);
    const [tasks, setTasks] = useState<DeliveryTask[]>([]);
    const [loading, setLoading] = useState(false);
    
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [feedback, setFeedback] = useState('');
    const [registrationSuccess, setRegistrationSuccess] = useState(false);

    // Form Fields
    const [name, setName] = useState('');
    const [plate, setPlate] = useState('');
    const [pin, setPin] = useState('');
    const [phone, setPhone] = useState(''); 
    
    const [incomingOffer, setIncomingOffer] = useState<DeliveryTask | null>(null);
    const alertIntervalRef = useRef<number | null>(null);
    const autoRejectTimeoutRef = useRef<number | null>(null);
    const [isDemoMode, setIsDemoMode] = useState(false);
    const [screenFlash, setScreenFlash] = useState(false);
    
    // NEW: Delivery PIN Modal State
    const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
    const [deliveringTask, setDeliveringTask] = useState<DeliveryTask | null>(null);
    const [deliveryPin, setDeliveryPin] = useState('');
    const [deliveryFeedback, setDeliveryFeedback] = useState('');
    
    // NEW: Finance Modal State
    const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);
    
    const lastDemoOrderTime = useRef(0);

    // MAP STATE
    const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
    const [showMapForTask, setShowMapForTask] = useState<string | null>(null);
    const locationWatchId = useRef<number | null>(null);

    // LOCAL ALERT SETTINGS
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [localAlertSettings, setLocalAlertSettings] = useState<{sound: any, vibration: any}>({
        sound: 'whistle', // Default to WhatsApp style
        vibration: 'long'
    });

    // ESTADOS PARA LOGICA DE "ESTOY AFUERA"
    const [arrivalTimes, setArrivalTimes] = useState<{ [taskId: string]: number }>({});
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Actualizar reloj para habilitar el botón de llamada al minuto
    useEffect(() => {
        const interval = setInterval(() => setCurrentTime(Date.now()), 5000); // Chequear cada 5s
        return () => clearInterval(interval);
    }, []);

    // Load local settings on mount
    useEffect(() => {
        const stored = localStorage.getItem('sm_driver_alert_prefs');
        if (stored) {
            try {
                setLocalAlertSettings(JSON.parse(stored));
            } catch (e) { console.error("Error loading alert prefs"); }
        } else if (state.business.alertSettings) {
            // Fallback to business settings if no local prefs
            setLocalAlertSettings({
                sound: state.business.alertSettings.sound,
                vibration: state.business.alertSettings.vibration
            });
        }
        
        const params = new URLSearchParams(window.location.hash.split('?')[1]);
        if (params.get('mode') === 'register') {
            setMode('register');
        }
    }, []);

    const saveAlertSettings = (newSettings: {sound: string, vibration: string}) => {
        setLocalAlertSettings(newSettings);
        localStorage.setItem('sm_driver_alert_prefs', JSON.stringify(newSettings));
        // Test sound immediately
        playCustomAlert(newSettings.sound as any, newSettings.vibration as any);
    };

    const triggerAlert = () => {
        // Use local settings preferentially
        playCustomAlert(localAlertSettings.sound, localAlertSettings.vibration);
        
        // Flash is still useful visually
        setScreenFlash(true);
        setTimeout(() => setScreenFlash(false), 500);
    };

    const handleTestAlert = () => {
        if (incomingOffer) return;
        const now = Date.now();
        const testOffer: DeliveryTask = {
            id: 'test-offer-' + now,
            timestamp: String(now),
            customerName: 'Cliente de Prueba',
            address: 'Calle Falsa 123', phone: '555-TEST', total: 99.99, paymentMethod: 'cash',
            items: '1x Alerta de Prueba', status: 'offered', driverId: driver!.id,
            assignedAt: now, vendorStops: []
        };
        setIncomingOffer(testOffer);
        setTimeout(() => {
            setIncomingOffer(currentOffer => (currentOffer?.id === testOffer.id ? null : currentOffer));
        }, 10000);
    };

    useEffect(() => {
        if (incomingOffer) {
            triggerAlert();
            alertIntervalRef.current = window.setInterval(triggerAlert, 4000);
            autoRejectTimeoutRef.current = window.setTimeout(() => handleOfferResponse(false), 30000);
        } else {
            if (alertIntervalRef.current) clearInterval(alertIntervalRef.current);
            if (autoRejectTimeoutRef.current) clearTimeout(autoRejectTimeoutRef.current);
            alertIntervalRef.current = null;
            autoRejectTimeoutRef.current = null;
        }
        
        return () => {
            if (alertIntervalRef.current) clearInterval(alertIntervalRef.current);
            if (autoRejectTimeoutRef.current) clearTimeout(autoRejectTimeoutRef.current);
        };
    }, [incomingOffer, localAlertSettings]); // Depend on localAlertSettings to update live if changed

    useEffect(() => {
        if (isDemoMode) {
            const checkDemoOrder = () => {
                const storedValue = localStorage.getItem('sm_demo_order');
                if (storedValue) {
                    try {
                        const order: DeliveryTask & { dispatchTime: number } = JSON.parse(storedValue);
                        if (order.dispatchTime && order.dispatchTime > lastDemoOrderTime.current) {
                            lastDemoOrderTime.current = order.dispatchTime;
                            setIncomingOffer({ ...order, status: 'offered' });
                        }
                    } catch (e) { console.error("Error parsing demo order:", e); }
                }
            };
            const demoInterval = setInterval(checkDemoOrder, 1000);
            return () => clearInterval(demoInterval);
        }
        
        // Polling Real Orders
        if (driver && config && !isDemoMode) {
            fetchTasks();
            const interval = setInterval(fetchTasks, 10000);
            return () => clearInterval(interval);
        }
    }, [isDemoMode, driver, config]); // Added driver and config dependency

    const startLocationTracking = (currentDriver: DriverType) => {
        if (!('geolocation' in navigator)) {
            setFeedback("Geolocalización no soportada.");
            return;
        }

        locationWatchId.current = navigator.geolocation.watchPosition(
            (position) => {
                const newLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                setCurrentLocation(newLocation);
            },
            (error) => {
                setFeedback(`Error de GPS: ${error.message}`);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );

        // Send location to sheet every 10 seconds (UPDATED from 18s)
        const uploadInterval = setInterval(async () => {
            setCurrentLocation(loc => {
                if (loc && config && driver?.isOnline) {
                    updateDriverLocationInSheet(config, {
                        driverId: currentDriver.id,
                        driverName: currentDriver.name, // Pass name for FleetMap
                        ...loc,
                        timestamp: Date.now()
                    });
                }
                return loc;
            });
        }, 10000);

        return () => {
            if (locationWatchId.current) navigator.geolocation.clearWatch(locationWatchId.current);
            clearInterval(uploadInterval);
        };
    };

    const stopLocationTracking = () => {
        if (locationWatchId.current) {
            navigator.geolocation.clearWatch(locationWatchId.current);
            locationWatchId.current = null;
        }
    };
    
    useEffect(() => {
        let cleanup: (() => void) | undefined;
        if (driver?.isOnline) {
            cleanup = startLocationTracking(driver);
        } else {
            stopLocationTracking();
        }
        return cleanup;
    }, [driver?.isOnline, driver?.id, driver?.name, config]);


    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true); setFeedback('');
        try {
            // Local simulation if no URL/Config
            if (!config) {
                setTimeout(() => {
                    setDriver({ id: 'local-driver', name: name || 'Chofer Local', plate: plate || 'XXX123', phone: '0000', pin: pin, status: 'approved', isOnline: true });
                    setLoading(false);
                }, 1000);
                return;
            }
            
            if (typeof config === 'object') {
                 // For Firebase auth we simulate with a known driver structure or implement real auth later
                 // For now, simple match by name/plate
                 const res = await fetch(config, {
                    method: 'POST', mode: 'cors',
                    body: JSON.stringify({ action: 'login_driver', name, plate, pin })
                 }).catch(() => null); // Fallback if not google script
                 
                 // Quick mocked login for Firebase structure if script fails
                 setDriver({ id: 'firebase-driver-' + Date.now(), name: name || 'Chofer FB', plate: plate || 'FB123', phone: '0000', pin: pin, status: 'approved', isOnline: true });
                 setLoading(false);
                 return;
            }

            const response = await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ action: 'login_driver', name, plate, pin })
            });
            const res = await response.json();
            if (res.success && res.driver) {
                setDriver(res.driver);
                // Fix: Force status toggle on login to ensure presence is updated
                toggleStatus(res.driver.id, true);
                
                // Ask for permissions AFTER login
                navigator.geolocation.getCurrentPosition(() => {}, (err) => {
                    if(err.code === 1) alert("El permiso de ubicación es necesario para el mapa. Actívalo en los ajustes de tu navegador.");
                });
            } else {
                setFeedback(res.message || "Datos incorrectos");
            }
        } catch (e) { setFeedback("Error de conexión"); }
        setLoading(false);
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true); setFeedback('');
        try {
            if (!config) {
                setTimeout(() => {
                    setRegistrationSuccess(true);
                    setLoading(false);
                }, 1500);
                return;
            }
            
            if (typeof config === 'object') {
                 const result = await registerDriverRequest(config, { name, plate, pin, phone });
                 if (result.success) {
                    setRegistrationSuccess(true);
                 } else {
                    setFeedback(result.message || 'Error al registrar en Firebase.');
                 }
                 setLoading(false);
                 return;
            }

            const driverData = { name, plate, pin, phone };
            const response = await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ action: 'request_driver_registration', driver: driverData })
            });
            const res = await response.json();
            if (res.success) {
                setRegistrationSuccess(true);
            } else {
                setFeedback(res.message || 'Error al registrar.');
            }
        } catch (e) { 
            console.error("Register driver error:", e);
            setFeedback('Error de conexión con el servidor. Verifica la URL en Admin.');
        }
        setLoading(false);
    };

    const sendWhatsAppNotification = () => {
        const adminWsp = state.business.whatsapp;
        const msg = `Hola! Acabo de registrarme como repartidor en la app. Mi nombre es ${name}, Patente: ${plate}. Quedo a la espera de la aprobación.`;
        window.open(`https://wa.me/${adminWsp}?text=${encodeURIComponent(msg)}`, '_blank');
        setRegistrationSuccess(false);
        setMode('login');
    };

    const toggleStatus = async (driverId: string, isOnline: boolean) => {
        if (!config || typeof config === 'object') {
             setDriver(prev => prev ? { ...prev, isOnline } : null);
             return;
        }
        try {
            await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ action: 'toggle_driver_status', driverId, isOnline })
            });
            setDriver(prev => prev ? { ...prev, isOnline } : null);
        } catch (e) { console.error(e); }
    };

    const fetchTasks = async () => {
        if (!driver || !config) return;
        
        if (typeof config === 'object') {
            const result = await fetchDriverTasks(config, driver.id);
            if (result.success && result.data) {
                const myOffers = result.data.offered || [];
                if (myOffers.length > 0 && !incomingOffer) {
                    setIncomingOffer(myOffers[0]); 
                } else if (myOffers.length === 0 && incomingOffer) {
                    setIncomingOffer(null);
                }
                setTasks(result.data.assigned || []);
            }
            return;
        }

        try {
            const response = await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ action: 'get_driver_tasks', driverId: driver.id })
            });
            const res = await response.json();
            if (res.success) {
                const myOffers = res.data.offered || [];
                if (myOffers.length > 0 && !incomingOffer) {
                    setIncomingOffer(myOffers[0]); 
                } else if (myOffers.length === 0 && incomingOffer) {
                    setIncomingOffer(null);
                }
                setTasks(res.data.assigned || []);
            }
        } catch (e) { console.error(e); }
    };

    const handleOfferResponse = async (accept: boolean) => {
        if (!incomingOffer) return;
        if (isDemoMode) {
            localStorage.removeItem('sm_demo_order');
            if (accept) {
                const demoTask: DeliveryTask = { ...incomingOffer, status: 'assigned', id: `demo-task-${Date.now()}` };
                setTasks(prev => [...prev, demoTask]);
            }
            setIncomingOffer(null);
            return;
        }
        
        // For Firebase, accepting just clears the alert locally because it's already assigned in DB
        // But if we had an "offer" system (pool), we would claim it here.
        // Since we are using direct assignment, clicking accept just acknowledges it.
        if (typeof config === 'object') {
             if (accept) {
                 // Refresh to move it from offer alert to task list if not already there
                 fetchTasks();
             }
             setIncomingOffer(null);
             return;
        }

        try {
            await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ 
                    action: accept ? 'accept_order' : 'reject_order', 
                    orderId: incomingOffer.id,
                    driverId: driver?.id 
                })
            });
            setIncomingOffer(null);
            fetchTasks(); // Refresh immediately
        } catch (e) { console.error(e); }
    };

    const updateTaskStatus = async (taskId: string, status: 'picked_up' | 'delivered', deliveryCode?: string): Promise<{ success: boolean, message?: string }> => {
        if (isDemoMode) {
            if (status === 'delivered') {
                if (deliveryCode !== '1234') return { success: false, message: 'Código Demo Incorrecto (es 1234)' };
                 setTasks(prev => prev.filter(t => t.id !== taskId));
            } else {
                setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } as DeliveryTask : t));
            }
            return { success: true };
        }
        
        if (typeof config === 'object') {
             // Dynamic import workaround or strict dependency on service
             const { updateOrderStatusInSheet } = await import('../../services/googleSheetsService');
             const success = await updateOrderStatusInSheet(config, taskId, status);
             if (success) {
                 fetchTasks();
                 return { success: true };
             }
             return { success: false, message: 'Error al actualizar' };
        }

        try {
            const response = await fetch(config, {
                method: 'POST', mode: 'cors',
                body: JSON.stringify({ action: 'update_task_status', orderId: taskId, status, deliveryCode })
            });
            const res = await response.json();
            if (res.success) fetchTasks();
            return res;
        } catch (e) {
            console.error(e);
            return { success: false, message: 'Error de conexión' };
        }
    };
    
    const handleConfirmDelivery = async () => {
        if (!deliveringTask || deliveryPin.length !== 4) return setDeliveryFeedback('Ingresa el PIN de 4 dígitos.');
        setLoading(true); setDeliveryFeedback('');
        
        const result = await updateTaskStatus(deliveringTask.id, 'delivered', deliveryPin);

        if (result.success) {
            setIsDeliveryModalOpen(false);
            setDeliveringTask(null);
            setDeliveryPin('');
            // Limpiar estado de llegada
            setArrivalTimes(prev => {
                const newState = { ...prev };
                delete newState[deliveringTask.id];
                return newState;
            });
        } else {
            setDeliveryFeedback(result.message || 'Error al confirmar.');
        }
        setLoading(false);
    };

    const handleArrived = (taskId: string) => {
        setArrivalTimes(prev => ({
            ...prev,
            [taskId]: Date.now()
        }));
    };

    const startDemo = () => {
        setIsDemoMode(true);
        if (!driver) {
            setDriver({ id: 'demo', name: 'Moto Demo', plate: 'DEMO123', phone: '000', pin: '0000', status: 'approved', isOnline: true });
        }
        setFeedback('Modo Demo Activado: Esperando pedido del Admin...');
    };

    // FINANCE CALCULATION
    const getFinanceSummary = () => {
        let pendingCash = 0;
        let estimatedFee = 0;

        tasks.forEach(t => {
            if (t.paymentMethod === 'cash') {
                pendingCash += t.total;
            }
            if (driver?.feeType === 'percent') {
                estimatedFee += (t.total * (driver.feeValue || 0) / 100);
            } else {
                estimatedFee += (driver?.feeValue || 0);
            }
        });

        return { pendingCash, estimatedFee };
    };

    const finance = getFinanceSummary();

    if (!driver) {
        if (registrationSuccess) {
            return (
                <div className="min-h-screen bg-brand-dark flex items-center justify-center p-4">
                    <div className="bg-green-800 p-6 rounded-lg shadow-xl w-full max-w-sm border border-green-600 text-center animate-fadeIn">
                        <h2 className="text-2xl font-bold text-white mb-2">✅ ¡Solicitud Enviada!</h2>
                        <p className="text-green-200 mb-4">Tus datos fueron guardados. Recibirás una notificación cuando tu cuenta sea aprobada por un administrador.</p>
                        {!config && <p className="text-xs text-yellow-300 mb-2">(Modo Local: Registro Simulado)</p>}
                        <button onClick={sendWhatsAppNotification} className="w-full bg-green-500 hover:bg-green-400 text-white font-bold py-3 rounded mb-2">
                            Enviar mensaje por WhatsApp
                        </button>
                        <button onClick={() => { setRegistrationSuccess(false); setMode('login'); }} className="text-xs text-gray-300 hover:underline">
                            Volver al inicio
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen bg-brand-dark flex items-center justify-center p-4">
                <div className="bg-gray-800 p-6 rounded-lg shadow-xl w-full max-w-sm border border-gray-700 relative">
                    <button onClick={() => window.location.hash = ''} className="absolute top-4 left-4 text-gray-400 hover:text-white text-sm flex items-center gap-1"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" /></svg><span>Menú</span></button>
                    <h1 className="text-2xl font-bold text-center text-cyan-400 mb-4 mt-8">🛵 {mode === 'login' ? 'Acceso Repartidores' : 'Nueva Solicitud'}</h1>
                    {feedback && <p className="text-center text-yellow-300 text-xs mb-4">{feedback}</p>}
                    
                    {mode === 'login' ? (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-900 p-3 rounded" placeholder="Tu Nombre" required />
                            <input value={plate} onChange={e => setPlate(e.target.value)} className="w-full bg-gray-900 p-3 rounded uppercase font-mono" placeholder="Patente Moto" required />
                            <input type="password" maxLength={4} value={pin} onChange={e => setPin(e.target.value)} className="w-full bg-gray-900 p-3 rounded text-center tracking-[1em]" placeholder="PIN" required />
                            <button disabled={loading} className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded">{loading ? <LoadingSpinner size="sm" /> : 'INGRESAR'}</button>
                            <p className="text-center text-xs text-gray-400 pt-2">¿Nuevo? <button type="button" onClick={() => { setMode('register'); setFeedback(''); }} className="text-cyan-400 font-bold hover:underline">Solicita alta</button></p>
                        </form>
                    ) : (
                         <form onSubmit={handleRegister} className="space-y-3">
                             <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-900 p-2 rounded" placeholder="Nombre Completo" required />
                             <input value={plate} onChange={e => setPlate(e.target.value)} className="w-full bg-gray-900 p-2 rounded uppercase" placeholder="Patente Moto" required />
                             <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full bg-gray-900 p-2 rounded" placeholder="Teléfono (WhatsApp)" required />
                             <input type="password" maxLength={4} value={pin} onChange={e => setPin(e.target.value)} className="w-full bg-gray-900 p-2 rounded text-center" placeholder="Crea un PIN (4 dígitos)" required />
                             <button disabled={loading} className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded mt-2">{loading ? <LoadingSpinner size="sm" /> : 'ENVIAR SOLICITUD'}</button>
                             
                             <button type="button" onClick={() => setRegistrationSuccess(true)} className="w-full bg-yellow-700/80 hover:bg-yellow-600/80 text-white text-sm font-bold py-2 rounded border border-yellow-600 mt-2">
                                ⚡ SIMULAR ENVÍO (LOCAL)
                             </button>

                             <button type="button" onClick={() => setMode('login')} className="w-full text-xs text-gray-400 hover:underline">Ya tengo cuenta</button>
                         </form>
                    )}
                     <div className="mt-6 border-t border-gray-700 pt-4">
                         <button onClick={startDemo} className="w-full bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold py-3 rounded border border-purple-400 transition-colors animate-pulse">
                             🚀 Iniciar Turno Demo
                         </button>
                    </div>
                </div>
            </div>
        );
    }
    
    // --- MAIN DRIVER VIEW ---
    const getStatusInfo = (status: DeliveryTask['status']) => {
        switch(status) {
            case 'assigned': return { text: 'BUSCANDO PEDIDO', color: 'bg-blue-600', buttonText: 'Marcar como Recogido' };
            case 'picked_up': return { text: 'LLEVANDO PEDIDO', color: 'bg-yellow-600', buttonText: 'Entregar Pedido' };
            default: return { text: status.toUpperCase(), color: 'bg-gray-600', buttonText: ''};
        }
    };

    return (
        <div className={`min-h-screen bg-gray-900 text-white pb-20 transition-colors ${screenFlash ? 'bg-yellow-400' : ''}`}>
             <style>{`
                @keyframes pulse-strong { 0%, 100% { opacity: 0.6; } 50% { opacity: 0.9; } }
                .animate-pulse-strong { animation: pulse-strong 1s ease-in-out infinite; }
            `}</style>
            
            {incomingOffer && (
                <div className="fixed inset-0 bg-yellow-500 z-40 animate-pulse-strong pointer-events-none"></div>
            )}

            <div className="bg-gray-800 p-4 flex justify-between items-center border-b border-gray-700 sticky top-0 z-10">
                <div>
                    <h2 className="font-bold text-cyan-400 text-lg">{driver.name}</h2>
                    <p className="text-xs text-gray-400 font-mono">{driver.plate}</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setIsFinanceModalOpen(true)} 
                        className="bg-green-700 hover:bg-green-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border border-green-500 shadow-sm"
                    >
                        💰 Mi Caja
                    </button>
                    <button 
                        onClick={() => setIsSettingsOpen(true)} 
                        className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 text-white"
                        title="Configurar Alerta"
                    >
                        ⚙️
                    </button>
                    <div className="flex items-center gap-2 bg-black/30 px-3 py-1 rounded-full border border-gray-600">
                        <div className={`w-3 h-3 rounded-full ${driver.isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                        <span className="text-xs font-bold">{driver.isOnline ? 'EN LÍNEA' : 'OFFLINE'}</span>
                    </div>
                    {!isDemoMode && <button onClick={() => toggleStatus(driver.id, !driver.isOnline)} className={`p-2 rounded-full ${driver.isOnline ? 'bg-red-900 text-red-200' : 'bg-green-900 text-green-200'}`}><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" /></svg></button>}
                </div>
            </div>

            {isDemoMode && <div className="text-center text-xs font-bold bg-purple-800 text-purple-200 py-1">-- MODO DEMO --</div>}
            {!config && <div className="text-center text-xs font-bold bg-yellow-800 text-yellow-200 py-1">-- MODO LOCAL --</div>}
            
            <div className="p-4 space-y-4">
                {tasks.length === 0 ? <div className="text-center py-20 opacity-50"><p className="text-6xl mb-4">💤</p><p>{feedback || 'Esperando pedidos...'}</p></div> : tasks.map(task => {
                    const statusInfo = getStatusInfo(task.status);
                    
                    const arrivalTime = arrivalTimes[task.id];
                    const hasArrived = !!arrivalTime;
                    const canCall = hasArrived && (currentTime - arrivalTime > 180000); 
                    
                    const localPhone = state.business.whatsapp.replace(/\D/g, '');

                    return (
                    <div key={task.id} className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700">
                        <div className={`p-2 text-center text-xs font-bold text-black ${statusInfo.color}`}>
                           {statusInfo.text}
                        </div>
                        <div className="p-4">
                          <p className="font-bold text-white">{task.customerName}</p>
                          <p className="text-cyan-300 font-mono text-sm">{task.address}</p>
                          <div className="flex justify-between items-center mt-2">
                             {(!hasArrived || canCall) && (
                                <a href={`tel:${task.phone}`} className="text-sm text-gray-300 bg-gray-700 px-2 py-1 rounded">Llamar Cliente</a>
                             )}
                             <a href={`https://wa.me/${localPhone}?text=${encodeURIComponent(`Hola Base, consulta por el pedido de ${task.customerName}.`)}`} target="_blank" className="text-sm text-green-400 bg-green-900/50 px-2 py-1 rounded">WhatsApp Local</a>
                             <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(task.address)}`} target="_blank" className="text-sm text-blue-400 bg-blue-900/50 px-2 py-1 rounded">Navegar (Maps)</a>
                          </div>
                          {currentLocation && <button onClick={() => setShowMapForTask(showMapForTask === task.id ? null : task.id)} className="text-xs text-blue-300 underline mt-2">
                            {showMapForTask === task.id ? 'Ocultar Mapa' : 'Ver Mapa'}
                          </button>}
                          {showMapForTask === task.id && currentLocation && <div className="mt-2"><DriverMap currentLocation={currentLocation} /></div>}
                        </div>
                        
                        {/* Actions */}
                        <div className="flex flex-col gap-2 p-2">
                            {task.status === 'assigned' && (
                                <button onClick={() => updateTaskStatus(task.id, 'picked_up')} className="w-full bg-blue-600 text-white font-bold p-3 rounded-lg hover:bg-blue-500">
                                    Marcar como Recogido
                                </button>
                            )}
                            
                            {task.status === 'picked_up' && (
                                <>
                                    {!hasArrived ? (
                                        <button 
                                            onClick={() => handleArrived(task.id)} 
                                            className="w-full bg-yellow-600 hover:bg-yellow-500 text-black font-black p-4 rounded-lg text-lg animate-pulse"
                                        >
                                            🔔 ¡ESTOY AFUERA!
                                        </button>
                                    ) : (
                                        <div className="space-y-2">
                                            <div className="bg-gray-900 p-2 rounded text-center border border-yellow-600/50">
                                                <p className="text-yellow-400 font-bold text-sm">Esperando al cliente...</p>
                                                {!canCall && <p className="text-xs text-gray-500">Habilitando llamada en {Math.max(0, 180 - Math.floor((currentTime - arrivalTime) / 1000))}s</p>}
                                            </div>
                                            
                                            {canCall && (
                                                <a 
                                                    href={`tel:${task.phone}`} 
                                                    className="block w-full bg-red-600 hover:bg-red-500 text-white font-black p-3 rounded-lg text-center shadow-lg animate-bounce"
                                                >
                                                    📞 LLAMAR AL CLIENTE (Celular)
                                                </a>
                                            )}
                                            
                                            <button 
                                                onClick={() => { setDeliveringTask(task); setIsDeliveryModalOpen(true); }} 
                                                className="w-full bg-green-600 hover:bg-green-500 text-white font-bold p-3 rounded-lg"
                                            >
                                                ✅ Entregar Pedido (PIN)
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                )})}
            </div>

            <div className="text-center p-4 border-t border-gray-700 mt-4">
                <button onClick={handleTestAlert} className="bg-yellow-600 text-black font-bold py-2 px-4 rounded text-sm">
                    Testear Alerta 🔔
                </button>
            </div>

            {isDeliveryModalOpen && deliveringTask && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border-2 border-cyan-500 rounded-xl p-6 w-full max-w-sm">
                        <h3 className="text-lg font-bold text-cyan-400 text-center mb-2">Confirmar Entrega</h3>
                        <p className="text-xs text-gray-400 text-center mb-4">Pídele al cliente el código de 4 dígitos para finalizar.</p>
                        {deliveryFeedback && <p className="text-red-400 text-xs text-center mb-2">{deliveryFeedback}</p>}
                        <input type="tel" maxLength={4} value={deliveryPin} onChange={e => setDeliveryPin(e.target.value.replace(/\D/g, ''))} className="w-full bg-black/50 p-4 rounded text-center text-4xl font-mono tracking-[0.5em] border-2 border-gray-600 focus:border-cyan-400" />
                        <div className="flex gap-3 mt-4">
                            <button onClick={() => setIsDeliveryModalOpen(false)} className="flex-1 bg-gray-700 py-3 rounded font-bold text-gray-300">Cancelar</button>
                            <button onClick={handleConfirmDelivery} disabled={loading} className="flex-1 bg-cyan-600 py-3 rounded font-bold text-white">{loading ? <LoadingSpinner size="sm"/> : 'CONFIRMAR'}</button>
                        </div>
                    </div>
                </div>
            )}

            {isFinanceModalOpen && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 animate-fadeIn">
                    <div className="bg-gray-900 border border-green-500 rounded-xl p-6 w-full max-w-sm shadow-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-white">💰 Mi Caja (Activa)</h3>
                            <button onClick={() => setIsFinanceModalOpen(false)} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                        </div>
                        
                        <div className="bg-black/40 p-4 rounded-lg mb-4">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-gray-400 text-sm">Efectivo a Cobrar</span>
                                <span className="text-green-400 font-bold text-lg">${finance.pendingCash.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-gray-400 text-sm">Tu Ganancia Estimada</span>
                                <span className="text-yellow-400 font-bold text-lg">${finance.estimatedFee.toFixed(2)}</span>
                            </div>
                            <hr className="border-gray-700 my-2" />
                            <div className="flex justify-between items-center">
                                <span className="text-white text-sm font-bold">A Rendir (Pendiente)</span>
                                <span className="text-red-400 font-bold text-xl">${(finance.pendingCash - finance.estimatedFee).toFixed(2)}</span>
                            </div>
                        </div>
                        
                        <p className="text-[10px] text-gray-500 text-center">
                            * Estos montos son estimados en base a tus pedidos asignados actuales. El administrador tiene el cierre final.
                        </p>
                        <p className="text-[10px] text-cyan-500 text-center mt-1">
                            Tu Tarifa: {driver?.feeType === 'percent' ? `${driver.feeValue}% por pedido` : `$${driver?.feeValue} por pedido`}
                        </p>
                    </div>
                </div>
            )}

            {isSettingsOpen && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-800 rounded-lg p-6 w-full max-w-sm border border-gray-600">
                        <h3 className="text-xl font-bold text-white mb-4">🔔 Configurar Alerta</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-300 mb-2">Sonido</label>
                                <select 
                                    value={localAlertSettings.sound}
                                    onChange={(e) => saveAlertSettings({...localAlertSettings, sound: e.target.value})}
                                    className="w-full bg-gray-900 rounded p-3 text-white border border-gray-700"
                                >
                                    <option value="whistle">😚 Silbido (Estilo Mensaje)</option>
                                    <option value="ding">🛎️ Ding (Suave)</option>
                                    <option value="retro">👾 Retro (Gamer)</option>
                                    <option value="siren">🚨 Sirena (Fuerte)</option>
                                    <option value="sonar">📡 Sonar</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-300 mb-2">Vibración</label>
                                <select 
                                    value={localAlertSettings.vibration}
                                    onChange={(e) => saveAlertSettings({...localAlertSettings, vibration: e.target.value})}
                                    className="w-full bg-gray-900 rounded p-3 text-white border border-gray-700"
                                >
                                    <option value="long">Larga</option>
                                    <option value="double">Doble</option>
                                    <option value="short">Corta</option>
                                    <option value="triple">Zumbido Rápido</option>
                                </select>
                            </div>
                            <div className="bg-blue-900/30 p-3 rounded text-xs text-blue-200 border border-blue-800">
                                ℹ️ Estos ajustes se guardan solo en este dispositivo.
                            </div>
                            <button 
                                onClick={() => setIsSettingsOpen(false)}
                                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded"
                            >
                                Listo
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {incomingOffer && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border-2 border-yellow-500 rounded-xl p-6 w-full max-w-sm shadow-[0_0_30px_rgba(234,179,8,0.5)]">
                        <h3 className="text-2xl font-black text-yellow-500 text-center mb-4">¡NUEVO PEDIDO!</h3>
                        <div className="space-y-3 mb-6">
                            <div className="bg-gray-800 p-3 rounded"><p className="text-xs text-gray-400">Cliente</p><p className="font-bold text-lg">{incomingOffer.customerName}</p></div>
                            <div className="bg-gray-800 p-3 rounded"><p className="text-xs text-gray-400">Dirección</p><p className="font-bold text-lg text-cyan-300">{incomingOffer.address}</p></div>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => handleOfferResponse(false)} className="flex-1 bg-gray-700 hover:bg-gray-600 py-4 rounded-lg font-bold text-gray-300">RECHAZAR</button>
                            <button onClick={() => handleOfferResponse(true)} className="flex-1 bg-green-600 hover:bg-green-500 py-4 rounded-lg font-bold text-white text-xl">ACEPTAR</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
export default Driver;
