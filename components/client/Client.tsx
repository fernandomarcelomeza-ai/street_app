
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useAppState } from '../../hooks/useAppState';
import { Product, CartItem, LoyaltyReward, ClientProfile, Banner, SheetOrder } from '../../types';
import Header from './Header';
import CategoryFilter from '../CategoryFilter';
import ProductCard from './ProductCard';
import ProductSkeleton from './ProductSkeleton'; // NEW IMPORT
import Cart from './Cart';
import ClientDataForm from './ClientDataForm';
import LoadingSpinner from '../common/LoadingSpinner';
import { useClientProfiles } from '../../hooks/useClientProfiles';
import OrderConfirmationModal from './OrderConfirmationModal';
import BannerCarousel from './BannerCarousel';
import ChatBotModal from './ChatBotModal'; 
import { checkIsBusinessOpen } from '../../utils/timeUtils';
import { sendOrderToSheet, checkOrderStatus, addItemsToTable } from '../../services/googleSheetsService';
import ThemeEffectOverlay from '../common/ThemeEffectOverlay';
// OrderTracker import removed
import { useOrderTracking } from '../../hooks/useOrderTracking';
import LoyaltyModal from './LoyaltyModal';
import LoginModal from './LoginModal';
import AIMenuAssistantModal from './AIMenuAssistantModal';

const Client: React.FC<{ tableNumber?: string; customerName?: string }> = ({ tableNumber, customerName }) => {
  const { state, isLoading } = useAppState();
  
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckout, setIsCheckout] = useState(false);
  const [cartFlash, setCartFlash] = useState(false); 
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  
  // CHATBOT & AI STATE
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  
  // BOT BUBBLE STATE
  const [botMessage, setBotMessage] = useState('');
  const [isBotMessageVisible, setIsBotMessageVisible] = useState(false);
  
  // SCROLL TRANSPARENCY STATE
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeout = useRef<number | null>(null);
  
  const [checkoutData, setCheckoutData] = useState({ deliveryMethod: 'pickup', paymentMethod: 'cash', deliveryCost: 0, total: 0 });
  const [currentProfile, setCurrentProfile] = useState<ClientProfile | null>(() => {
      const stored = localStorage.getItem('sm_current_profile');
      return stored ? JSON.parse(stored) : null;
  });
  const [appliedReward, setAppliedReward] = useState<LoyaltyReward | null>(null);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [isStoreClosed, setIsStoreClosed] = useState(false);
  const [lastPointsEarned, setLastPointsEarned] = useState<number>(0);
  
  const config = state.business.firebaseConfig || state.business.googleSheetUrl;
  
  // startTracking ahora solo guarda el teléfono localmente, no inicia un intervalo.
  const { activeOrder, setActiveOrder, startTracking } = useOrderTracking(config);
  const { finalizeOrderForProfile } = useClientProfiles();

  const isTableMode = !!tableNumber;
  const cartItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0);

  const activeBanners = useMemo(() => {
    const today = new Date().getDay(); 
    return state.banners.filter(b => 
        b.isActive && 
        (!b.activeDays || b.activeDays.length === 0 || b.activeDays.includes(today))
    );
  }, [state.banners]);

  // Filter products or create dummies for skeleton
  const displayedProducts = useMemo(() => {
      return state.products.filter(p => selectedCategory === 'all' || p.category === selectedCategory);
  }, [state.products, selectedCategory]);

  useEffect(() => {
      const checkTime = () => {
          const { isOpen } = checkIsBusinessOpen(state.business);
          setIsStoreClosed(!isOpen);
      };
      checkTime();
      const interval = setInterval(checkTime, 60000);
      return () => clearInterval(interval);
  }, [state.business]);
  
  useEffect(() => {
      const params = new URLSearchParams(window.location.hash.split('?')[1]);
      const trackPhone = params.get('track');
      if (trackPhone) {
          startTracking(trackPhone);
      }
      if (params.get('mode') === 'login') {
          setIsLoginOpen(true);
      }
  }, []);

  // DETECCIÓN DE SCROLL PARA TRANSPARENCIA
  useEffect(() => {
      const handleScroll = () => {
          setIsScrolling(true);
          // Ocultar burbuja inmediatamente al scrollear
          setIsBotMessageVisible(false);
          
          if (scrollTimeout.current) window.clearTimeout(scrollTimeout.current);
          
          scrollTimeout.current = window.setTimeout(() => {
              setIsScrolling(false);
          }, 1500); // Volver a visible 1.5s después de dejar de scrollear
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => {
          window.removeEventListener('scroll', handleScroll);
          if (scrollTimeout.current) window.clearTimeout(scrollTimeout.current);
      };
  }, []);

  // EFECTO PARA MENSAJES ROTATIVOS DEL ROBOT
  useEffect(() => {
      if (isChatOpen || isScrolling) {
          setIsBotMessageVisible(false);
          return;
      }

      // El primer mensaje es el de bienvenida/ayuda
      const welcomeMsg = "Hola, soy Monkey Bot 🐒 estoy para ayudarte.";
      
      const tips = [
          welcomeMsg,
          "¿Necesitas ayuda para pedir? Tócame 👆",
          "¿No sabes cómo transferir? Yo te explico 💸",
          "¿Dónde está mi pedido? 🛵"
      ];
      let tipIndex = 0;

      const showTip = () => {
          if (isChatOpen) return;
          
          setBotMessage(tips[tipIndex % tips.length]);
          setIsBotMessageVisible(true);
          tipIndex++;

          // Ocultar después de unos segundos
          setTimeout(() => {
              setIsBotMessageVisible(false);
          }, 8000); 
      };

      // Iniciar el ciclo: Muestra a los 3s de cargar (un poco más lento para que la gente vea la UI primero)
      const startTimeout = setTimeout(() => {
          showTip();
          // Repetir cada 25 segundos
          const interval = setInterval(showTip, 25000);
          return () => clearInterval(interval);
      }, 3000);

      return () => clearTimeout(startTimeout);
  }, [isChatOpen, isScrolling]);

  const handleAddToCart = (product: Product) => {
      setCartItems(prev => {
          const cartItemId = product.id;
          const existing = prev.find(item => item.cartItemId === cartItemId);
          if (existing) return prev.map(item => item.cartItemId === cartItemId ? { ...item, quantity: item.quantity + 1 } : item);
          
          // Remove options from product to match CartItem type
          const { options, ...restProduct } = product;
          
          return [...prev, { ...restProduct, cartItemId, quantity: 1, finalPrice: product.price, vendorId: 'main' }];
      });
      setCartFlash(true);
      setTimeout(() => setCartFlash(false), 500);
  };

  const handleBannerClick = (banner: Banner) => {
      if (banner.linkUrl) {
          window.open(banner.linkUrl, '_blank');
          return;
      }
      if (banner.promotionId) {
          const promo = state.business.promotions.find(p => p.id === banner.promotionId);
          if (promo && promo.productId) {
              const product = state.products.find(p => p.id === promo.productId);
              if (product && product.isAvailable && (product.stock === null || product.stock > 0)) {
                  handleAddToCart(product);
                  setIsCartOpen(true); 
              }
          }
      }
  };

  const handleLoginSuccess = (profile: ClientProfile) => {
      setCurrentProfile(profile);
      localStorage.setItem('sm_current_profile', JSON.stringify(profile));
      setIsLoginOpen(false); 
      setIsLoyaltyOpen(true);
      // Auto-start tracking orders for this user
      if (profile.phone) {
          startTracking(profile.phone);
      }
  };

  const handleSendWhatsApp = () => {
        if (!activeOrder) return;
        
        let message = '';
        if (isTableMode) {
            message = `¡Hola! Soy ${activeOrder.customerName} de la Mesa ${tableNumber}. Mi pedido es:\n\n${activeOrder.orderDetails}\n\nTotal: $${activeOrder.total}\nPago: ${activeOrder.paymentMethod === 'cash' ? 'Efectivo' : 'Transferencia'}\nNotas: ${activeOrder.notes || '-'}`;
        } else {
            message = `¡Hola! Soy ${activeOrder.customerName}. Te envío mi pedido #${activeOrder.id.slice(-4)}:\n\n${activeOrder.orderDetails}\n\nTotal: $${activeOrder.total}\nEntrega: ${activeOrder.deliveryMethod === 'delivery' ? `Envío a ${activeOrder.address}` : 'Retiro en Local'}\nPago: ${activeOrder.paymentMethod === 'cash' ? 'Efectivo' : 'Transferencia'}\nNotas: ${activeOrder.notes || '-'}`;
        }

        window.open(`https://wa.me/${state.business.whatsapp}?text=${encodeURIComponent(message)}`, '_blank');
        setIsConfirmationModalOpen(false);
        setCartItems([]);
  };

  // Función para buscar pedido desde el ChatBot
  const handleCheckOrderForBot = async (phone: string) => {
      const result = await checkOrderStatus(config, phone);
      if (result.success && result.order) {
          // Si encuentra, actualizamos el estado para que el botón del bot muestre el punto rojo (opcional)
          startTracking(phone);
          setActiveOrder(result.order); 
          return result.order;
      }
      return null;
  };

  const handleSendToKitchen = async (total: number) => {
      if (!tableNumber) return;

      const newItemsText = cartItems.map(item => {
          let line = `- ${item.quantity}x ${item.name}`;
          if (item.options && Object.keys(item.options).length > 0) {
              line += ` (${Object.values(item.options).join(', ')})`;
          }
          return line;
      }).join('\n');

      // ACTUALIZACIÓN: Ya no enviamos la orden directa a cocina (SheetOrder).
      // Solo actualizamos la mesa para que el camarero lo revise en el Radar.
      
      const tableResult = await addItemsToTable(config, tableNumber, newItemsText, total);
       
      if (tableResult) {
           // Creamos un objeto orden dummy para el modal de confirmación visual
           const dummyOrder = {
              id: 'local-update',
              customerName: `Mesa ${tableNumber} ${customerName ? `(${customerName})` : ''}`,
              address: `Mesa ${tableNumber}`,
              phone: '',
              orderDetails: newItemsText,
              total: total,
              paymentMethod: 'cash',
              deliveryMethod: 'table',
              notes: 'Items agregados a mesa',
              status: 'pending' as const
           };

           setCartItems([]);
           setIsCartOpen(false);
           setActiveOrder(dummyOrder as SheetOrder);
           setIsConfirmationModalOpen(true);
      } else {
           alert("Error al actualizar la mesa. Revisa tu conexión.");
      }
  };

  // NOTE: Removed global isLoading block. Now we handle loading inside the UI.

  return (
    <div className="min-h-screen bg-brand-dark pb-32 relative">
        <ThemeEffectOverlay theme={state.business.theme || 'default'} customEmoji={state.business.customThemeEmoji} customText={state.business.customThemeText} />
        
        <Header 
            businessName={state.business.name} logoUrl={state.business.logoUrl} tableNumber={tableNumber} customerName={customerName}
            onSimulateDelivery={() => {}} isSimulating={false} hours1={state.business.hours1} hours2={state.business.hours2}
            onOpenWallet={() => setIsLoyaltyOpen(true)}
            currentUser={currentProfile} onCartClick={() => setIsCartOpen(true)} cartItemCount={cartItemCount} triggerCartFlash={cartFlash}
        />

        {/* --- BARRA DE CARGA VISUAL (PARA FEEDBACK INMEDIATO) --- */}
        {isLoading && (
            <div className="sticky top-20 z-40 bg-gray-900 border-b border-gray-800 px-4 py-2 flex items-center justify-center gap-3 animate-slideDown">
                <LoadingSpinner size="sm" />
                <span className="text-xs text-brand-primary font-bold uppercase tracking-widest animate-pulse">
                    Cargando imágenes...
                </span>
                <div className="w-24 h-1 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-primary animate-[progress_2s_infinite_linear] w-full"></div>
                </div>
            </div>
        )}

        {/* --- BANNER DE DEMORA GLOBAL --- */}
        {state.business.delayMinutes && state.business.delayMinutes > 0 ? (
            <div className="bg-red-600 text-white text-center py-2 px-4 animate-pulse shadow-lg sticky top-20 z-30">
                <p className="text-xs md:text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2">
                    <span>⚠️ ALTA DEMANDA:</span>
                    <span>Demora aprox. {state.business.delayMinutes} min</span>
                </p>
            </div>
        ) : null}

        <div className="container mx-auto px-0 sm:px-4 pt-4">
            {/* If loading banners, maybe show a skeleton banner? For now we just wait */}
            {activeBanners.length > 0 && <BannerCarousel banners={activeBanners} onBannerClick={handleBannerClick} />}
            
            <div className="px-4 mt-4 sticky top-20 z-10 bg-brand-dark py-2 -mx-4 sm:mx-0 sm:bg-transparent">
                <CategoryFilter categories={state.categories} selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 px-4 pb-20">
                {isLoading ? (
                    // SHOW SKELETONS WHILE LOADING
                    Array.from({ length: 6 }).map((_, i) => (
                        <ProductSkeleton key={i} />
                    ))
                ) : (
                    // SHOW REAL PRODUCTS ONCE LOADED
                    displayedProducts.map(product => (
                        <ProductCard key={product.id} product={product} onSelectProduct={handleAddToCart} promotions={state.business.promotions} showDietaryTags={state.business.showDietaryTagsFilter} isStoreClosed={isStoreClosed} />
                    ))
                )}
                
                {!isLoading && displayedProducts.length === 0 && (
                    <div className="col-span-full text-center py-10 text-gray-500">
                        <p>No se encontraron productos en esta categoría.</p>
                    </div>
                )}
            </div>
        </div>

        {/* STICKY FOOTER CART BAR */}
        {cartItems.length > 0 && !isCartOpen && (
            <div className="fixed bottom-0 left-0 w-full z-40 p-4 animate-slideUp">
                <button 
                    onClick={() => setIsCartOpen(true)}
                    className="w-full bg-brand-primary text-white rounded-lg shadow-2xl flex justify-between items-center p-4 hover:bg-brand-secondary transition-all transform active:scale-95 border-2 border-white/10"
                >
                    <div className="flex items-center gap-3">
                        <span className="bg-white text-brand-primary font-black w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-sm">
                            {cartItemCount}
                        </span>
                        <div className="text-left">
                            <p className="text-[10px] uppercase font-bold text-white/80 tracking-widest">Total</p>
                            <p className="text-lg font-black leading-none">${cartTotal.toFixed(2)}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wide">
                        Ver Pedido 
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                    </div>
                </button>
            </div>
        )}

        <Cart 
            isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} cartItems={cartItems} 
            onUpdateQuantity={(id, q) => {
                if (q <= 0) setCartItems(prev => prev.filter(i => i.cartItemId !== id));
                else setCartItems(prev => prev.map(i => i.cartItemId === id ? { ...i, quantity: q } : i));
            }}
            onCheckout={(dm, pm, dc, total) => {
                setCheckoutData({ deliveryMethod: dm, paymentMethod: pm, deliveryCost: dc, total });
                setIsCheckout(true);
                setIsCartOpen(false);
            }} 
            onSendToKitchen={handleSendToKitchen}
            businessInfo={state.business} products={state.products}
            availableRewards={state.business.loyaltyProgram.rewards} appliedReward={appliedReward}
            onApplyReward={setAppliedReward} isTableMode={isTableMode} isStoreClosed={isStoreClosed} currentUser={currentProfile}
        />

        {isCheckout && (
            <ClientDataForm 
                onConfirm={async (formData) => {
                    let orderDetailsText = cartItems.map(item => {
                        let line = `- ${item.quantity}x ${item.name} ($${item.finalPrice})`;
                        if (item.options && Object.keys(item.options).length > 0) {
                            line += `\n  • ${Object.values(item.options).join(', ')}`;
                        }
                        return line;
                    }).join('\n');

                    if (appliedReward) {
                        orderDetailsText += `\n\n*Reto Canjeado:* ${appliedReward.description}`;
                        if (appliedReward.type === 'discount') orderDetailsText += ` (-$${appliedReward.value})`;
                    }

                    let pointsToEarn = 0;
                    const pointsSpent = appliedReward ? appliedReward.pointsRequired : 0;
                    if (state.business.loyaltyProgram.isEnabled && formData.profileId) {
                        pointsToEarn = Math.floor(checkoutData.total / state.business.loyaltyProgram.earningRule.moneySpent) * state.business.loyaltyProgram.earningRule.pointsEarned;
                    }
                    setLastPointsEarned(pointsToEarn);

                    const newOrder = {
                        id: '', 
                        customerName: formData.name,
                        address: formData.deliveryMethod === 'delivery' ? `${formData.address}, ${formData.locality}` : 'Retiro en Local',
                        phone: formData.phone,
                        orderDetails: orderDetailsText,
                        total: checkoutData.total,
                        paymentMethod: formData.paymentMethod,
                        notes: formData.notes,
                        deliveryMethod: formData.deliveryMethod,
                        status: 'pending' as const
                    };

                    // Pass cartItems to handle automatic stock management
                    const result = await sendOrderToSheet(config, newOrder, formData.profileId, pointsToEarn, pointsSpent, cartItems);
                    
                    if (result.success) {
                        setIsCheckout(false);
                        setCartItems([]); // Clear cart items on successful order
                        setIsConfirmationModalOpen(true);
                        
                        const tempOrder = { ...newOrder, id: result.message || `temp-${Date.now()}` }; 
                        setActiveOrder(tempOrder as any);
                        if (!isTableMode) startTracking(formData.phone);

                        if (formData.profileId) {
                            finalizeOrderForProfile({
                                id: formData.profileId,
                                name: formData.name,
                                address: formData.address,
                                locality: formData.locality,
                                phone: formData.phone,
                                notes: formData.notes,
                                birthdate: formData.birthdate
                            }, pointsToEarn, pointsSpent);
                            
                            if (currentProfile) {
                                setCurrentProfile(prev => prev ? {
                                    ...prev,
                                    points: Math.max(0, prev.points + pointsToEarn - pointsSpent)
                                } : null);
                            }
                        }
                    } else {
                        alert("Error al enviar el pedido. Por favor verifica tu conexión.");
                    }
                }}
                onCancel={() => setIsCheckout(false)}
                onProfileChange={() => {}}
                deliveryMethod={checkoutData.deliveryMethod}
                paymentMethod={checkoutData.paymentMethod}
                totalPrice={checkoutData.total}
                businessName={state.business.name}
                currentUser={currentProfile}
                initialProfileId={currentProfile?.id}
                deliveryCost={checkoutData.deliveryCost}
            />
        )}

        {isConfirmationModalOpen && activeOrder && (
            <OrderConfirmationModal 
                onClose={() => setIsConfirmationModalOpen(false)}
                isTableMode={isTableMode}
                businessInfo={state.business}
                total={activeOrder.total}
                onSendWhatsApp={handleSendWhatsApp}
                lastPointsEarned={lastPointsEarned}
                unlockedReward={null} 
            />
        )}

        {isLoyaltyOpen && state.business.loyaltyProgram && (
            <LoyaltyModal 
                onClose={() => setIsLoyaltyOpen(false)}
                program={state.business.loyaltyProgram}
                currentProfile={currentProfile}
                onApplyReward={(reward) => {
                    setAppliedReward(reward);
                    setIsLoyaltyOpen(false);
                    alert(`¡Genial! Has seleccionado: ${reward.description}. Se aplicará en tu próximo pedido.`);
                }}
                onLoginClick={() => { setIsLoyaltyOpen(false); setIsLoginOpen(true); }}
            />
        )}

        {isLoginOpen && (
            <LoginModal 
                scriptUrl={config} 
                onClose={() => setIsLoginOpen(false)} 
                onLoginSuccess={handleLoginSuccess} 
            />
        )}

        {isAiAssistantOpen && (
            <AIMenuAssistantModal 
                products={state.products}
                onClose={() => setIsAiAssistantOpen(false)}
                onSelectProduct={handleAddToCart}
            />
        )}

        {/* CHATBOT FLOATING ACTION BUTTON CONTAINER */}
        {!isCartOpen && !isCheckout && (
            <div 
                onClick={() => setIsChatOpen(true)}
                className={`fixed bottom-24 right-4 z-[90] flex flex-row items-center gap-2 cursor-pointer transition-all duration-500 ease-in-out ${isScrolling ? 'opacity-20 pointer-events-none blur-[1px]' : 'opacity-100'}`}
            >
                {/* Mensaje Burbuja Rotativo (Solo si no scrollea y está activo) */}
                {isBotMessageVisible && !isScrolling && (
                    <div className="bg-white text-black text-xs font-bold py-2 px-3 rounded-xl rounded-br-none shadow-lg animate-fadeIn border border-gray-200 relative max-w-[150px] text-center">
                        {botMessage}
                        <div className="absolute -right-1 bottom-0 w-3 h-3 bg-white transform rotate-45 border-b border-r border-gray-200"></div>
                    </div>
                )}

                <button
                    className="bg-brand-primary hover:bg-white text-white hover:text-brand-primary rounded-full p-1.5 shadow-xl transition-all duration-300 transform hover:scale-110 active:scale-95 border-2 border-white/20 relative animate-[float_4s_ease-in-out_infinite]"
                    aria-label="Monkey Bot"
                >
                    <style>{`
                        @keyframes float {
                            0% { transform: translateY(0px); }
                            50% { transform: translateY(-10px); }
                            100% { transform: translateY(0px); }
                        }
                    `}</style>
                    
                    {state.business.logoUrl ? (
                        <img 
                            src={state.business.logoUrl} 
                            alt="Monkey Bot" 
                            className="w-12 h-12 rounded-full object-cover" 
                        />
                    ) : (
                        <span className="text-3xl p-2 block">🐒</span>
                    )}
                    
                    {activeOrder && activeOrder.status === 'pending' && (
                        <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border border-white animate-ping"></span>
                    )}
                </button>
            </div>
        )}

        {isChatOpen && (
            <ChatBotModal 
                onClose={() => setIsChatOpen(false)}
                activeOrder={activeOrder}
                businessInfo={state.business}
                onCheckOrder={handleCheckOrderForBot}
                onOpenLogin={() => {
                    setIsChatOpen(false);
                    setIsLoginOpen(true);
                }}
            />
        )}
    </div>
  );
};

export default Client;
