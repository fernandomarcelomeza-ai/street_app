
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SheetOrder, BusinessInfo } from '../../types';

interface ChatBotModalProps {
    onClose: () => void;
    activeOrder: SheetOrder | null;
    businessInfo: BusinessInfo;
    onCheckOrder: (phone: string) => Promise<SheetOrder | null>; // Callback para buscar pedido
    onOpenLogin?: () => void; // Callback para abrir registro
}

interface Message {
    id: number;
    text: string;
    sender: 'bot' | 'user';
    type?: 'text' | 'order_card'; // Nuevo tipo para tarjeta de pedido
    orderData?: SheetOrder; // Datos del pedido si type es order_card
}

// Helper component for copyable lines
const CopyableLine: React.FC<{ label: string; value: string }> = ({ label, value }) => {
    const [copied, setCopied] = useState(false);
    
    const handleCopy = () => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        if (navigator.vibrate) navigator.vibrate(50);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 my-2 p-2 bg-black/20 rounded-lg border border-gray-600/50 w-full">
            <span className="text-xs text-gray-300">{label}: <span className="font-mono font-bold text-white select-all">{value}</span></span>
            <button 
                onClick={handleCopy}
                className={`text-[10px] px-3 py-1.5 rounded-lg font-bold transition-all shadow-sm ${copied ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300 border border-gray-600'}`}
            >
                {copied ? 'COPIADO' : 'COPIAR'}
            </button>
        </div>
    );
};

const ChatBotModal: React.FC<ChatBotModalProps> = ({ onClose, activeOrder, businessInfo, onCheckOrder, onOpenLogin }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const [showConfetti, setShowConfetti] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const hasInitialized = useRef(false);
    const timerRef = useRef<number | null>(null);

    // Opciones rápidas (Chips)
    const [options, setOptions] = useState<{ label: string; action: string }[]>([]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // --- LOGICA DE INACTIVIDAD (2 MINUTOS) ---
    const resetInactivityTimer = useCallback(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        
        timerRef.current = window.setTimeout(() => {
            // Cerrar chat automáticamente tras 2 minutos (120000 ms)
            onClose();
        }, 120000);
    }, [onClose]);

    useEffect(() => {
        // Iniciar timer al montar
        resetInactivityTimer();

        // Listeners para reiniciar el timer si hay actividad
        const handleActivity = () => resetInactivityTimer();

        window.addEventListener('click', handleActivity);
        window.addEventListener('keydown', handleActivity);
        window.addEventListener('touchstart', handleActivity);
        window.addEventListener('scroll', handleActivity, { capture: true });

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            window.removeEventListener('click', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            window.removeEventListener('touchstart', handleActivity);
            window.removeEventListener('scroll', handleActivity, { capture: true });
        };
    }, [resetInactivityTimer]);
    // ------------------------------------------

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping, options]);

    // Lógica para generar opciones basadas en el estado actual
    const getOptionsForState = (order: SheetOrder | null) => {
        // Detectar si ya está instalada (Standalone mode)
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
        
        const opts = [];

        if (order) {
            opts.push({ label: '📦 ¿Cómo va mi pedido?', action: 'show_status_card' });
            // OPCION NUEVA: ENVIAR COMPROBANTE
            opts.push({ label: '📸 Enviar Comprobante', action: 'send_proof' });
            opts.push({ label: '💬 Hablar con un humano', action: 'contact_staff' });
            
            // Si hay demora alta configurada, ofrecer opción de reclamo sutilmente
            if (businessInfo.delayMinutes && businessInfo.delayMinutes > 30) {
                 opts.push({ label: '😡 Tengo un problema', action: 'cancel_order_intent' });
            }
        } else {
            opts.push({ label: '🔍 Rastrear Pedido', action: 'ask_for_number' });
            opts.push({ label: '🏷️ Ver Ofertas', action: 'show_promos' });
            opts.push({ label: '👑 Club de Socios', action: 'loyalty_info' });
            
            // AYUDA GENERAL
            opts.push({ label: '❓ Ayuda / Guía', action: 'help_guide' });
            
            // AGREGAR OPCIÓN DE DATOS DE PAGO SI EXISTEN
            if (businessInfo.bankCbu || businessInfo.bankAlias) {
                opts.push({ label: '💸 Datos de Pago', action: 'ask_bank_info' });
            }
            
            opts.push({ label: '🕒 Horarios', action: 'check_hours' });
            // Agregado también aquí para consultas generales
            opts.push({ label: '💬 Hablar con un humano', action: 'contact_staff' });
        }

        // Agregar opción de instalar si no está instalada (o si estamos en browser)
        if (!isStandalone) {
            opts.push({ label: '📲 Instalar App', action: 'install_app' });
        }

        return opts;
    };

    // Inicialización del Bot
    useEffect(() => {
        if (hasInitialized.current) return;
        hasInitialized.current = true;

        setIsTyping(true);
        setTimeout(() => {
            setIsTyping(false);
            if (activeOrder) {
                addMessage(`¡Hola ${activeOrder.customerName.split(' ')[0]}! 👋 Veo que tienes un pedido en curso.`, 'bot');
            } else {
                addMessage(`¡Hola! 👋 Soy el asistente de ${businessInfo.name}.`, 'bot');
                addMessage(`Escribe tu número de teléfono para ver el estado de tu pedido o elige una opción.`, 'bot');
            }
            setOptions(getOptionsForState(activeOrder));
        }, 800);
    }, []); 

    // Efecto para actualizar opciones si el pedido activo cambia
    useEffect(() => {
        if (!hasInitialized.current) return;
        if (!isTyping) {
             setOptions(getOptionsForState(activeOrder));
        }
    }, [activeOrder?.status]); 

    const addMessage = (text: string, sender: 'bot' | 'user', type: 'text' | 'order_card' = 'text', orderData?: SheetOrder) => {
        setMessages(prev => [...prev, { id: Date.now(), text, sender, type, orderData }]);
    };

    const handleSend = async () => {
        if (!inputValue.trim()) return;
        const text = inputValue.trim();
        setInputValue('');
        resetInactivityTimer(); // Reset manual al enviar
        
        // Mensaje del usuario
        addMessage(text, 'user');
        setOptions([]); // Limpiar opciones mientras piensa
        setIsTyping(true);

        // Lógica de detección simple
        // 1. Si es un número de teléfono (más de 6 dígitos numéricos)
        const cleanPhone = text.replace(/[\s\-\(\)]/g, '');
        if (/^\d{6,}$/.test(cleanPhone)) {
            setTimeout(async () => {
                const order = await onCheckOrder(cleanPhone);
                setIsTyping(false);
                if (order) {
                    addMessage(`¡Encontré tu pedido! Aquí tienes el estado:`, 'bot');
                    addMessage('', 'bot', 'order_card', order); // Mostrar tarjeta
                    if (order.status === 'picked_up' || order.status === 'assigned') triggerConfetti();
                    
                    // LÓGICA DE DEMORA: Si hay demora global configurada, avisar aquí
                    if (businessInfo.delayMinutes && businessInfo.delayMinutes > 0) {
                        setTimeout(() => {
                            addMessage(`⚠️ Nota: Hoy estamos con mucha demanda. La demora aproximada es de ${businessInfo.delayMinutes} minutos.`, 'bot');
                            setOptions([
                                { label: '👍 Entendido, espero', action: 'thanks' },
                                { label: '😡 No quiero esperar', action: 'cancel_order_intent' }
                            ]);
                        }, 1000);
                    } else {
                        setOptions([{ label: 'Gracias 👍', action: 'thanks' }]);
                    }

                } else {
                    addMessage(`Mmm... no encontré ningún pedido activo con el número ${text}.`, 'bot');
                    addMessage(`Verifica que sea el mismo número con el que realizaste el pedido.`, 'bot');
                    setOptions(getOptionsForState(null));
                }
            }, 1000);
            return;
        }

        // 2. Respuestas genéricas y detección de enojo
        setTimeout(() => {
            setIsTyping(false);
            const lowerText = text.toLowerCase();
            
            // DETECCIÓN DE ENOJO / CANCELACIÓN
            if (lowerText.includes('cancel') || lowerText.includes('no quiero') || lowerText.includes('tarda') || lowerText.includes('demora') || lowerText.includes('lento') || lowerText.includes('mierda') || lowerText.includes('mal')) {
                addMessage('Entiendo tu molestia y te pido disculpas. 😔', 'bot');
                setTimeout(() => {
                    addMessage('Si deseas cancelar el pedido debido a la demora, por favor confirma abajo para contactar a un humano inmediatamente.', 'bot');
                    setOptions([
                        { label: '🔴 SÍ, QUIERO CANCELAR', action: 'cancel_confirm' },
                        { label: 'Seguiré esperando', action: 'thanks' }
                    ]);
                }, 800);
                return;
            }

            if (lowerText.includes('hola')) {
                addMessage('¡Hola! ¿En qué te ayudo?', 'bot');
                setOptions(getOptionsForState(activeOrder));
            } else if (lowerText.includes('socio') || lowerText.includes('puntos') || lowerText.includes('premio') || lowerText.includes('club') || lowerText.includes('registro') || lowerText.includes('beneficio')) {
                processBotResponse('loyalty_info');
            } else if (lowerText.includes('comprobante') || lowerText.includes('foto') || lowerText.includes('pagar')) {
                processBotResponse('send_proof');
            } else if (lowerText.includes('ayuda') || lowerText.includes('guia') || lowerText.includes('no se') || lowerText.includes('como')) {
                // DETECCIÓN DE PREGUNTAS "COMO"
                if (lowerText.includes('compro') || lowerText.includes('pedir')) {
                    processBotResponse('explain_buy');
                } else if (lowerText.includes('transfi') || lowerText.includes('pago')) {
                    processBotResponse('explain_transfer');
                } else if (lowerText.includes('socio') || lowerText.includes('regist')) {
                    processBotResponse('loyalty_register');
                } else {
                    processBotResponse('help_guide');
                }
            } else if (lowerText.includes('chau') || lowerText.includes('adios') || lowerText.includes('gracias')) {
                const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
                
                if (!isStandalone) {
                    addMessage('¡De nada! 👋 Un último consejo antes de irme...', 'bot');
                    setTimeout(() => {
                        addMessage('📲 ¿Te gustaría instalar la App? Es más práctico y rápido para tus próximos pedidos.', 'bot');
                        setOptions([
                            { label: 'Sí, instalar', action: 'install_app' },
                            { label: 'No, gracias', action: 'close' }
                        ]);
                    }, 600);
                } else {
                    addMessage('¡Hasta luego! 👋 Que disfrutes.', 'bot');
                    setTimeout(onClose, 1500);
                }
            } else if (lowerText.includes('instal') || lowerText.includes('app')) {
                processBotResponse('install_app');
            } else if (lowerText.includes('cbu') || lowerText.includes('alias') || lowerText.includes('pago') || lowerText.includes('transfer')) {
                processBotResponse('ask_bank_info');
            } else {
                addMessage('Entiendo. Para ver tu pedido, por favor escribe tu número de teléfono (ej: 1122334455).', 'bot');
                setOptions(getOptionsForState(activeOrder));
            }
        }, 1000);
    };

    const handleOptionClick = (action: string, label: string) => {
        addMessage(label, 'user');
        setOptions([]);
        setIsTyping(true);
        resetInactivityTimer(); // Reset manual al clicar

        setTimeout(() => {
            setIsTyping(false);
            processBotResponse(action);
        }, 800);
    };

    const processBotResponse = (action: string) => {
        switch (action) {
            case 'help_guide':
                addMessage('No te preocupes, ¡es muy fácil! ¿Qué necesitas hacer?', 'bot');
                setOptions([
                    { label: '🛍️ ¿Cómo compro comida?', action: 'explain_buy' },
                    { label: '💸 ¿Cómo hago una transferencia?', action: 'explain_transfer' },
                    { label: '👑 Club de Socios', action: 'loyalty_info' },
                    { label: 'Nada, gracias', action: 'close' }
                ]);
                break;

            case 'loyalty_info':
                addMessage('¡Ser socio es gratis y tiene premio! 🦁🏆', 'bot');
                setTimeout(() => {
                    addMessage('1️⃣ Sumas Puntos con TODO lo que pagues.\n2️⃣ Canjeas esos puntos por comida gratis.\n3️⃣ Si subes de Nivel (Bronce, Plata, Oro) tienes descuentos automáticos.', 'bot');
                    
                    setTimeout(() => {
                        addMessage('💡 Dato Importante:\nLos descuentos de Nivel aplican sobre los precios de lista.\n\nSi eliges una Promo Bomba (como 2x1 o Combos), ¡ese precio ya es el mejor posible! 🔥 Por eso no se suman descuentos extra, pero SÍ sumas puntos igual. ¡Siempre ganas!', 'bot');
                        setOptions([
                            { label: '📝 Registrarme Ahora', action: 'trigger_login' },
                            { label: '🍔 Ir a Pedir', action: 'close' }
                        ]);
                    }, 1500);
                }, 1000);
                break;

            case 'trigger_login':
                addMessage('¡Excelente decisión! Te abro el formulario de registro...', 'bot');
                // Hacemos el timeout más corto para que se sienta que el bot se va "ya"
                setTimeout(() => {
                    if (onOpenLogin) onOpenLogin();
                    else addMessage("Ups, no puedo abrir el registro desde aquí. Por favor busca el botón 'Registro' en el menú.", 'bot');
                }, 600); 
                break;

            case 'loyalty_register':
                addMessage('Es súper fácil y gratis. Tienes dos formas:', 'bot');
                setTimeout(() => {
                    addMessage('📝 Al pedir: Cuando termines tu pedido, marca la casilla "Quiero ser Socio" antes de confirmar.\n\n📲 Ahora mismo: Puedes crear tu cuenta ya y te regalo unos puntos de bienvenida.', 'bot');
                    setOptions([
                        { label: '📝 Registrarme Ahora', action: 'trigger_login' },
                        { label: '🍔 Ir a pedir', action: 'close' }
                    ]);
                }, 1000);
                break;

            case 'explain_buy':
                addMessage('Para hacer un pedido, sigue estos pasos:', 'bot');
                setTimeout(() => {
                    addMessage('1️⃣ Toca la foto del producto que te guste y dale al signo (+) para agregar.\n2️⃣ Cuando termines, toca el botón "Ver Pedido" abajo de todo.\n3️⃣ Elige si es "Envío" o "Retiro", completa tus datos y toca "Confirmar".', 'bot');
                    setOptions([
                        { label: 'Entendido, ¡voy a probar!', action: 'close' },
                        { label: '¿Cómo pago?', action: 'explain_transfer' }
                    ]);
                }, 1000);
                break;

            case 'explain_transfer':
                addMessage('Si quieres pagar con transferencia, el proceso es así:', 'bot');
                setTimeout(() => {
                    addMessage('1️⃣ Al finalizar tu pedido, elige "Transferencia".\n2️⃣ Copia el Alias o CBU que te mostramos.\n3️⃣ Ve a tu banco/billetera y transfiere el total.\n4️⃣ Vuelve aquí y toca "Enviar Comprobante" para mandarnos la foto por WhatsApp.', 'bot');
                    setOptions([
                        { label: 'Ver datos bancarios ahora', action: 'ask_bank_info' },
                        { label: 'Entendido 👍', action: 'close' }
                    ]);
                }, 1200);
                break;

            case 'send_proof':
                addMessage('Perfecto. Toca el botón de abajo para abrir WhatsApp y adjuntar la foto del comprobante.', 'bot');
                setOptions([
                    { label: '📲 Abrir WhatsApp y Enviar', action: 'open_wa_proof' },
                    { label: 'Cancelar', action: 'thanks' }
                ]);
                break;

            case 'open_wa_proof':
                const msg = `Hola, envío comprobante de pago para mi pedido${activeOrder ? ` #${activeOrder.id.slice(-4)}` : ''}.`;
                window.open(`https://wa.me/${businessInfo.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank');
                onClose();
                break;

            case 'ask_bank_info':
                if (businessInfo.bankCbu || businessInfo.bankAlias) {
                    const msg = `Aquí tienes los datos para transferir:\n\n` + 
                                (businessInfo.bankAlias ? `🔹 Alias: ${businessInfo.bankAlias}\n` : '') +
                                (businessInfo.bankCbu ? `🔹 CBU: ${businessInfo.bankCbu}\n` : '');
                    
                    addMessage(msg, 'bot');
                    
                    if (businessInfo.bankName) {
                        setTimeout(() => {
                            addMessage(`⚠️ IMPORTANTE: Verifica que el titular de la cuenta sea:\n\n🏛️ *${businessInfo.bankName}*`, 'bot');
                            addMessage(`El nombre debe coincidir EXACTAMENTE para que tu pago sea válido.`, 'bot');
                        }, 500);
                    }
                } else {
                    addMessage('No tengo datos bancarios registrados en este momento. Por favor consulta por WhatsApp.', 'bot');
                }
                setOptions([
                    { label: '📸 Enviar Comprobante', action: 'send_proof' },
                    { label: 'Volver', action: 'thanks' }
                ]);
                break;

            case 'show_status_card':
                if (activeOrder) {
                    addMessage('Aquí tienes el estado actual:', 'bot');
                    addMessage('', 'bot', 'order_card', activeOrder);
                    
                    // LÓGICA DE DEMORA AQUÍ TAMBIÉN
                    if (businessInfo.delayMinutes && businessInfo.delayMinutes > 0) {
                        setTimeout(() => {
                            addMessage(`⚠️ Te aviso que hoy tenemos una demora aprox. de ${businessInfo.delayMinutes} min por alta demanda.`, 'bot');
                            setOptions([
                                { label: '👍 Está bien', action: 'thanks' },
                                { label: '😡 Quiero Cancelar', action: 'cancel_order_intent' }
                            ]);
                        }, 800);
                    } else {
                        setOptions([{ label: 'Gracias 👍', action: 'thanks' }]);
                    }
                } else {
                    addMessage('No veo un pedido activo en este dispositivo.', 'bot');
                    processBotResponse('ask_for_number');
                }
                break;

            case 'cancel_order_intent':
                addMessage('Lamento que tengas problemas. 😔 ¿Quieres cancelar el pedido o necesitas ayuda?', 'bot');
                setOptions([
                    { label: 'Sí, Cancelar Pedido', action: 'cancel_confirm' },
                    { label: 'Hablar con Staff', action: 'contact_staff' }
                ]);
                break;

            case 'cancel_confirm':
                addMessage('Comprendido. Para cancelar y gestionar tu reembolso (si corresponde), te derivo directo al encargado por WhatsApp.', 'bot');
                setTimeout(() => {
                    const msg = `Hola, quiero CANCELAR mi pedido a nombre de ${activeOrder?.customerName || 'mi'} por la demora.`;
                    window.open(`https://wa.me/${businessInfo.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank');
                    addMessage('He abierto el chat de WhatsApp. Por favor envía el mensaje para confirmar la baja.', 'bot');
                    setOptions([{ label: 'Cerrar Chat', action: 'close' }]);
                }, 1500);
                break;

            case 'ask_for_number':
                addMessage('Por favor, escribe tu número de celular (WhatsApp) aquí abajo para buscarlo. 👇', 'bot');
                // No options, waiting for input
                break;

            case 'check_delay':
                if (!activeOrder) return;
                const status = activeOrder.status || 'pending';
                if (['ready', 'assigned', 'picked_up'].includes(status)) {
                    addMessage('¡Ya casi! Está en la etapa final.', 'bot');
                } else {
                    addMessage('Estamos trabajando en ello a toda máquina.', 'bot');
                }
                setOptions([{ label: 'Ver Estado Detallado', action: 'show_status_card' }]);
                break;

            case 'check_hours':
                const parts = [];
                if (businessInfo.hours1.enabled) parts.push(`☀️ ${businessInfo.hours1.open} - ${businessInfo.hours1.close}`);
                if (businessInfo.hours2.enabled) parts.push(`🌙 ${businessInfo.hours2.open} - ${businessInfo.hours2.close}`);
                addMessage(parts.length ? `Horarios de hoy:\n${parts.join('\n')}` : 'Consultar horarios.', 'bot');
                setOptions(getOptionsForState(activeOrder));
                break;
            
            case 'show_promos':
                const activePromos = businessInfo.promotions.filter(p => p.isEnabled);
                if (activePromos.length > 0) {
                    addMessage(`🔥 Ofertas de Hoy:\n${activePromos.map(p => `• ${p.displayText}`).join('\n')}`, 'bot');
                } else {
                    addMessage('Hoy tenemos precios excelentes en todo el menú.', 'bot');
                }
                setOptions(getOptionsForState(activeOrder));
                break;

            case 'install_app':
                const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
                const isAndroid = /Android/.test(navigator.userAgent);
                
                addMessage('¡Buena idea! 🚀 La app es súper liviana y no ocupa espacio.', 'bot');
                
                if (isIOS) {
                    setTimeout(() => {
                        addMessage('🍎 En iPhone/iPad:\n1. Toca el botón "Compartir" (cuadrado con flecha) abajo.\n2. Desliza hacia arriba y elige "Agregar a Inicio".', 'bot');
                    }, 600);
                } else if (isAndroid) {
                    setTimeout(() => {
                        addMessage('🤖 En Android (Chrome):\n1. Toca los 3 puntos del navegador (arriba a la derecha).\n2. Elige "Instalar Aplicación" o "Agregar a Pantalla Principal".', 'bot');
                    }, 600);
                } else {
                    setTimeout(() => {
                        addMessage('💻 En PC o Notebook:\nBusca el ícono de instalación (una flecha ⬇️ o un signo +) en la barra de direcciones del navegador, arriba a la derecha.', 'bot');
                    }, 600);
                }
                setOptions([{ label: 'Entendido 👍', action: 'close' }]);
                break;

            case 'contact_staff':
                addMessage('Te derivo a WhatsApp...', 'bot');
                setTimeout(() => {
                    const msg = `Hola, necesito ayuda con un pedido.`;
                    window.open(`https://wa.me/${businessInfo.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank');
                }, 1000);
                setOptions([{ label: 'Cerrar Chat', action: 'close' }]);
                break;

            case 'thanks':
                // LÓGICA DE INSTALACIÓN AQUÍ TAMBIÉN PARA CONSISTENCIA
                const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
                
                if (!isStandalone) {
                     addMessage('¡De nada! 🍔', 'bot');
                     setTimeout(() => {
                        addMessage('💡 Tip: Instala la App para pedir en 1 click la próxima vez.', 'bot');
                        setOptions([
                            { label: '📲 Instalar', action: 'install_app' },
                            { label: 'Cerrar', action: 'close' }
                        ]);
                     }, 500);
                } else {
                    addMessage('¡De nada! Buen provecho. 🍔', 'bot');
                    setOptions([{ label: 'Cerrar', action: 'close' }]);
                }
                break;

            case 'close':
                onClose();
                break;
        }
    };

    const triggerConfetti = () => {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
    };

    const renderMessageText = (text: string) => {
        // If regular text without special tokens, return as is (preserves whitespace-pre-wrap)
        if (!text.includes('🔹 Alias:') && !text.includes('🔹 CBU:')) return text;

        return text.split('\n').map((line, idx) => {
            if (line.includes('🔹 Alias:') || line.includes('🔹 CBU:')) {
                const parts = line.split(':');
                const label = parts[0].trim();
                const value = parts.slice(1).join(':').trim();
                if (value) {
                    return <CopyableLine key={idx} label={label.replace('🔹', '').trim()} value={value} />;
                }
            }
            // For normal lines, we render them. If it's an empty line (from \n\n), we render a spacer
            return line === '' ? <div key={idx} className="h-2" /> : <div key={idx}>{line}</div>;
        });
    };

    // Sub-componente para la Tarjeta de Pedido
    const OrderStatusCard = ({ order }: { order: SheetOrder }) => {
        const s = (order.status || 'pending').toLowerCase();
        let color = 'bg-gray-700';
        let text = 'Procesando';
        let icon = '⏳';
        
        if (s === 'pending') { color = 'bg-yellow-600'; text = 'Recibido'; icon = '📨'; }
        else if (s === 'kitchen') { color = 'bg-orange-600'; text = 'En Cocina'; icon = '👨‍🍳'; }
        else if (s === 'ready') { color = 'bg-green-600'; text = 'Listo para Retirar'; icon = '🛍️'; }
        else if (['assigned', 'picked_up'].includes(s)) { color = 'bg-blue-600'; text = 'En Camino'; icon = '🛵'; }
        else if (s === 'delivered') { color = 'bg-green-700'; text = 'Entregado'; icon = '✅'; }

        return (
            <div className="bg-gray-800 rounded-xl p-3 border border-gray-600 shadow-lg mt-2 w-64 animate-fadeIn">
                <div className={`text-white text-xs font-bold uppercase py-1 px-2 rounded w-fit mb-2 flex items-center gap-1 ${color}`}>
                    <span>{icon}</span> {text}
                </div>
                <p className="text-white font-bold text-sm truncate">{order.customerName}</p>
                <p className="text-gray-400 text-xs mb-2">Pedido #{order.id.slice(-4)}</p>
                <div className="border-t border-gray-700 pt-2 flex justify-between items-center text-xs">
                    <span className="text-gray-400 font-mono">Total:</span>
                    <span className="text-green-400 font-bold">${order.total}</span>
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 animate-fadeIn">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

            {showConfetti && (
                <div className="absolute inset-0 pointer-events-none z-50 flex justify-center overflow-hidden">
                    <style>{`
                        @keyframes fall-fast { 0% { transform: translateY(-10vh); opacity:1; } 100% { transform: translateY(110vh); opacity:0; } }
                        .confetti { position: absolute; top: -20px; animation: fall-fast 2.5s linear forwards; font-size: 2rem; }
                    `}</style>
                    {Array.from({length: 30}).map((_, i) => (
                        <div key={i} className="confetti" style={{ left: `${Math.random()*100}%`, animationDelay: `${Math.random()*1}s` }}>
                            {['🛵','🍕','🍔','✨'][Math.floor(Math.random()*4)]}
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-gray-900 w-full sm:max-w-sm h-[85vh] sm:h-[600px] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col relative z-10 border border-gray-700 overflow-hidden">
                {/* Header */}
                <div className="bg-gray-800 p-4 flex justify-between items-center border-b border-gray-700 shadow-md">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-xl border-2 border-gray-600 overflow-hidden">
                            {businessInfo.logoUrl ? <img src={businessInfo.logoUrl} alt="Bot" className="w-full h-full object-cover" /> : <span>🐒</span>}
                        </div>
                        <div>
                            <h3 className="font-bold text-white text-sm">Monkey Bot</h3>
                            <p className="text-[10px] text-green-400 font-medium">● En línea</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white bg-gray-700/50 p-2 rounded-full transition-colors">✕</button>
                </div>

                {/* Messages */}
                <div className="flex-grow p-4 overflow-y-auto space-y-4 bg-gray-900/95 scroll-smooth">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.type === 'order_card' && msg.orderData ? (
                                <OrderStatusCard order={msg.orderData} />
                            ) : (
                                <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm relative animate-slideUp whitespace-pre-wrap ${msg.sender === 'user' ? 'bg-brand-primary text-white rounded-tr-none' : 'bg-gray-800 text-gray-200 rounded-tl-none border border-gray-700'}`}>
                                    {renderMessageText(msg.text)}
                                </div>
                            )}
                        </div>
                    ))}
                    
                    {isTyping && (
                        <div className="flex justify-start animate-fadeIn">
                            <div className="bg-gray-800 border border-gray-700 p-4 rounded-2xl rounded-tl-none flex items-center gap-1 w-16 h-10">
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area (Text + Chips) */}
                <div className="bg-gray-800 border-t border-gray-700">
                    {/* Chips (Wrappable) */}
                    {options.length > 0 && (
                        <div className="flex flex-wrap gap-2 p-3 pb-2 max-h-40 overflow-y-auto">
                            {options.map((opt, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => handleOptionClick(opt.action, opt.label)}
                                    disabled={isTyping}
                                    className={`text-xs font-bold py-2 px-4 rounded-full border transition-all shadow-sm disabled:opacity-50 flex-grow md:flex-grow-0 text-center justify-center ${
                                        opt.label.includes('Cancelar') || opt.label.includes('problema') 
                                        ? 'bg-red-900/50 text-red-200 border-red-700 hover:bg-red-800' 
                                        : 'bg-gray-700 hover:bg-brand-primary hover:text-white text-gray-300 border-gray-600'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Text Input */}
                    <div className="p-3 flex gap-2 items-center">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Escribe un mensaje o tu celular..."
                            className="flex-grow bg-gray-900 text-white text-sm rounded-full px-4 py-3 border border-gray-600 focus:border-brand-primary outline-none"
                        />
                        <button 
                            onClick={handleSend}
                            disabled={!inputValue.trim()}
                            className="bg-brand-primary text-white p-3 rounded-full hover:bg-brand-secondary disabled:bg-gray-600 disabled:opacity-50 transition-colors shadow-lg"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform rotate-90" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatBotModal;
