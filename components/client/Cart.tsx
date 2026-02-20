
import React, { useState, useMemo, useEffect } from 'react';
import { CartItem, BusinessInfo, LoyaltyReward, Product, ClientProfile } from '../../types';
import { getAdjustedCartItems } from '../../utils/calculations';
import LoadingSpinner from '../common/LoadingSpinner';

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (cartItemId: string, quantity: number) => void;
  onCheckout: (deliveryMethod: string, paymentMethod: string, deliveryCost: number, finalTotal: number) => void;
  businessInfo: BusinessInfo;
  products: Product[];
  availableRewards: LoyaltyReward[];
  appliedReward: LoyaltyReward | null;
  onApplyReward: (reward: LoyaltyReward | null) => void;
  isTableMode?: boolean;
  onSendToKitchen?: (total: number) => Promise<void> | void; // Allow async, accepts total
  isDesktopView?: boolean;
  isStoreClosed?: boolean;
  currentUser?: ClientProfile | null;
}

const Cart: React.FC<CartProps> = ({ isOpen, onClose, cartItems, onUpdateQuantity, onCheckout, businessInfo, products, availableRewards, appliedReward, onApplyReward, isTableMode, onSendToKitchen, isDesktopView, isStoreClosed, currentUser }) => {
  // LOGICA REFORZADA: Detectar falso en booleano O en string ("false", "FALSE", "0")
  const isDeliveryEnabled = useMemo(() => {
      const val = businessInfo.deliveryEnabled;
      if (val === false) return false;
      if (String(val).trim().toLowerCase() === 'false') return false;
      if (String(val) === '0') return false;
      return true;
  }, [businessInfo.deliveryEnabled]);
  
  const [deliveryMethod, setDeliveryMethod] = useState(isDeliveryEnabled ? 'delivery' : 'pickup');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [isSending, setIsSending] = useState(false);
  const [showPromoAlert, setShowPromoAlert] = useState(false);
  const [savedAmount, setSavedAmount] = useState(0);
  
  // EFECTO DE AUTO-CORRECCIÓN: 
  // Si el Admin deshabilita el delivery mientras el usuario tiene el carrito abierto,
  // cambiamos automáticamente a Pickup para evitar errores.
  useEffect(() => {
      if (!isDeliveryEnabled && deliveryMethod === 'delivery') {
          setDeliveryMethod('pickup');
      }
  }, [isDeliveryEnabled, deliveryMethod]);

  // FIX: Pass promotions to calculations
  const adjustedCartItems = useMemo(() => 
      getAdjustedCartItems(cartItems, products, businessInfo.promotions), 
  [cartItems, products, businessInfo.promotions]);

  // Detectar y mostrar alerta de ahorro cuando se abre el carrito
  useEffect(() => {
      if (isOpen) {
          const totalOriginal = adjustedCartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
          const totalFinal = adjustedCartItems.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0);
          const savings = totalOriginal - totalFinal;

          if (savings > 0) {
              setSavedAmount(savings);
              setShowPromoAlert(true);
              const timer = setTimeout(() => setShowPromoAlert(false), 5000);
              return () => clearTimeout(timer);
          } else {
              setShowPromoAlert(false);
          }
      } else {
          setShowPromoAlert(false);
      }
  }, [isOpen, adjustedCartItems]);

  // Calculo auxiliar para saber qué productos tienen el mayorista activo (para mostrar el badge)
  const productQuantities = useMemo(() => {
      const counts: {[id: string]: number} = {};
      cartItems.forEach(item => {
          counts[item.id] = (counts[item.id] || 0) + item.quantity;
      });
      return counts;
  }, [cartItems]);

  const currentTier = useMemo(() => {
      if (!currentUser || !businessInfo.loyaltyProgram.isEnabled || !businessInfo.loyaltyProgram.tiers) return 'Novato';
      const points = currentUser.points || 0; 
      const config = businessInfo.loyaltyProgram.tiers;
      
      if (points >= config.goldThreshold) return 'Gold';
      if (points >= config.silverThreshold) return 'Silver';
      if (points >= config.bronzeThreshold) return 'Bronze';
      return 'Novato';
  }, [currentUser, businessInfo.loyaltyProgram]);
  
  const tierNameMap = { Novato: 'Novato', Bronze: 'Bronce', Silver: 'Plata', Gold: 'Oro' };
  const currentTierName = tierNameMap[currentTier as keyof typeof tierNameMap] || 'Novato';

  const calculationResults = useMemo(() => {
    const subtotal = adjustedCartItems.reduce((sum, item) => sum + item.finalPrice * item.quantity, 0);
    
    // LÓGICA DE NO ACUMULACIÓN: 
    // Calcular subtotal de items que NO tienen promoción aplicada.
    // Solo estos items son elegibles para el descuento de nivel.
    const eligibleForTierDiscountSubtotal = adjustedCartItems.reduce((sum, item) => {
        // Si el precio final es menor al precio original, significa que se aplicó una promo (2x1, mayorista, etc.)
        // Por tanto, lo excluimos del descuento de nivel.
        if (item.finalPrice < item.price) {
            return sum;
        }
        return sum + (item.finalPrice * item.quantity);
    }, 0);

    let totalDiscount = 0;
    const appliedDiscounts: { text: string, amount: number }[] = [];
    
    if (appliedReward) {
      if (appliedReward.type === 'discount') {
          const rewardDiscount = appliedReward.value as number;
          totalDiscount += rewardDiscount;
          appliedDiscounts.push({ text: `🏆 Reto: ${appliedReward.description}`, amount: rewardDiscount });
      } else if (appliedReward.type === 'free_product') {
          const freeProductCartItem = adjustedCartItems.find(item => item.id === String(appliedReward.value));
          if (freeProductCartItem) {
              const rewardDiscount = freeProductCartItem.finalPrice;
              totalDiscount += rewardDiscount;
              appliedDiscounts.push({ text: `🏆 Reto: ${freeProductCartItem.name} ¡Gratis!`, amount: rewardDiscount });
          }
      }
    }

    if (currentTier !== 'Novato' && businessInfo.loyaltyProgram.tiers) {
        const tiers = businessInfo.loyaltyProgram.tiers;
        let pct = 0;
        if(currentTier === 'Gold') pct = tiers.goldDiscountPercentage;
        else if(currentTier === 'Silver') pct = tiers.silverDiscountPercentage;
        else if(currentTier === 'Bronze') pct = tiers.bronzeDiscountPercentage;
        
        // Aplicar porcentaje SOLO a productos elegibles (sin otra promo)
        const tierDiscountAmount = eligibleForTierDiscountSubtotal * (pct / 100);
        
        if (tierDiscountAmount > 0) {
            totalDiscount += tierDiscountAmount;
            // Si el subtotal elegible es menor al subtotal real, aclaramos que es parcial
            const isPartial = eligibleForTierDiscountSubtotal < subtotal;
            appliedDiscounts.push({ 
                text: `Beneficio Nivel ${currentTierName} (${pct}%${isPartial ? ' s/promos' : ''})`, 
                amount: tierDiscountAmount 
            });
        }
    }

    // Shipping logic
    const baseDeliveryFee = businessInfo.deliveryFee;
    let finalDeliveryFee = baseDeliveryFee;
    
    if (businessInfo.loyaltyProgram.tiers) {
        if (currentTier === 'Gold') {
             // 100% discount on shipping usually
             const discountPct = businessInfo.loyaltyProgram.tiers.goldShippingDiscountPercentage || 100;
             finalDeliveryFee = baseDeliveryFee * (1 - discountPct / 100);
        } else if (currentTier === 'Silver') {
             const discountPct = businessInfo.loyaltyProgram.tiers.silverShippingDiscountPercentage || 0;
             finalDeliveryFee = baseDeliveryFee * (1 - discountPct / 100);
        }
    }

    if (businessInfo.freeShippingThreshold > 0 && subtotal >= businessInfo.freeShippingThreshold) {
        finalDeliveryFee = 0;
    }

    const deliveryCost = deliveryMethod === 'delivery' ? finalDeliveryFee : 0;
    const total = Math.max(0, subtotal - totalDiscount) + (isTableMode ? 0 : deliveryCost);

    return { subtotal, totalDiscount, appliedDiscounts, deliveryCost, total, finalDeliveryFee };
  }, [adjustedCartItems, appliedReward, currentTier, businessInfo, currentTierName, deliveryMethod, isTableMode]);

  const handleCheckout = () => {
    onCheckout(deliveryMethod, paymentMethod, calculationResults.deliveryCost, calculationResults.total);
  };

  const handleSendToKitchen = async () => {
      if (!onSendToKitchen) return;
      setIsSending(true);
      try {
          await onSendToKitchen(calculationResults.total);
      } catch (e) {
          console.error(e);
      } finally {
          setIsSending(false);
      }
  };

  const hasItems = adjustedCartItems.length > 0;

  const containerClasses = isDesktopView 
    ? "h-full flex flex-col bg-brand-card rounded-lg shadow-lg border border-gray-700"
    : `fixed inset-0 z-50 bg-brand-dark transition-transform duration-300 transform ${isOpen ? 'translate-x-0' : 'translate-x-full'} flex flex-col`;

  return (
    <div className={containerClasses}>
       {!isDesktopView && (
        <div className="p-4 flex justify-between items-center border-b border-gray-700 relative">
          <h2 className="text-xl font-bold text-white">Tu Pedido</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
        </div>
      )}
      
      {isDesktopView && (
         <div className="p-4 border-b border-gray-700">
             <h2 className="text-xl font-bold text-white">Tu Pedido</h2>
         </div>
      )}

      {/* PROMO TOAST NOTIFICATION */}
      {showPromoAlert && (
          <div className="mx-4 mt-4 bg-green-600 text-white p-3 rounded-lg shadow-lg animate-bounce flex items-center justify-center gap-2">
              <span className="text-2xl">🎉</span>
              <div>
                  <p className="font-bold text-sm">¡Promociones Activadas!</p>
                  <p className="text-xs">Estás ahorrando <span className="font-black text-yellow-300">${savedAmount.toFixed(2)}</span> en este pedido.</p>
              </div>
          </div>
      )}

      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        {adjustedCartItems.length === 0 ? (
          <div className="text-center text-gray-500 py-10">
            <p>Tu carrito está vacío.</p>
            <p className="text-sm">¡Agrega algunos productos deliciosos!</p>
          </div>
        ) : (
          adjustedCartItems.map((item) => {
            // Check for wholesale active to show badge
            const product = products.find(p => p.id === item.id);
            const totalQty = productQuantities[item.id] || 0;
            // Also check for promo applied (if finalPrice < original price)
            const isDiscounted = item.finalPrice < item.price;
            
            return (
            <div key={item.cartItemId} className="flex justify-between items-center bg-gray-800 p-3 rounded-lg border border-gray-700">
              <div className="flex-grow">
                 <div className="flex justify-between">
                     <h4 className="font-bold text-white">{item.name}</h4>
                 </div>
                 {item.options && Object.keys(item.options).length > 0 && (
                     <p className="text-xs text-gray-400">
                         {Object.values(item.options).join(', ')}
                     </p>
                 )}
                 <div className="flex items-center gap-2 mt-1">
                    <p className="text-brand-primary font-bold">${item.finalPrice.toFixed(2)}</p>
                    {item.price > item.finalPrice && (
                        <p className="text-xs text-gray-500 line-through">${item.price.toFixed(2)}</p>
                    )}
                 </div>
                 {isDiscounted && (
                     <div className="text-xs text-green-400 font-bold mt-1 flex items-center gap-1 animate-pulse">
                         <span>🏷️</span> Oferta Aplicada
                     </div>
                 )}
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => onUpdateQuantity(item.cartItemId, item.quantity - 1)}
                  className="w-8 h-8 rounded-full bg-gray-700 text-white flex items-center justify-center hover:bg-gray-600"
                >
                  -
                </button>
                <span className="text-white font-bold w-4 text-center">{item.quantity}</span>
                <button 
                  onClick={() => onUpdateQuantity(item.cartItemId, item.quantity + 1)}
                  className="w-8 h-8 rounded-full bg-gray-700 text-white flex items-center justify-center hover:bg-gray-600"
                >
                  +
                </button>
              </div>
            </div>
          )})
        )}
        
        {/* Loyalty Reward Selector */}
        {businessInfo.loyaltyProgram.isEnabled && (
            <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-bold text-gray-300">Billetera de Puntos</p>
                    {currentUser && <span className="text-xs font-bold text-yellow-500">{currentUser.points} pts</span>}
                </div>
                
                {currentUser ? (
                    availableRewards.length > 0 ? (
                        <select 
                            value={appliedReward ? appliedReward.id : ''} 
                            onChange={(e) => {
                                const reward = availableRewards.find(r => r.id === e.target.value) || null;
                                onApplyReward(reward);
                            }}
                            className="w-full bg-gray-800 text-white text-sm p-2 rounded border border-gray-600"
                        >
                            <option value="">-- Canjear Recompensa --</option>
                            {availableRewards.map(reward => (
                                <option key={reward.id} value={reward.id}>
                                    {reward.description} ({reward.pointsRequired} pts)
                                </option>
                            ))}
                        </select>
                    ) : (
                        <p className="text-xs text-gray-500">No hay recompensas disponibles.</p>
                    )
                ) : (
                    <div className="bg-purple-900/30 border border-purple-600 p-2 rounded text-center">
                        <p className="text-xs text-purple-200">¡Ingresa para canjear puntos!</p>
                        <button 
                            onClick={() => window.location.hash = '/client?mode=login'} 
                            className="text-xs underline font-bold text-white mt-1"
                        >
                            Iniciar Sesión
                        </button>
                    </div>
                )}
            </div>
        )}
      </div>

      {hasItems && (
        <div className="p-4 bg-gray-800 border-t border-gray-700">
           {!isTableMode && (
               <div className="mb-4">
                    <div className="flex rounded bg-gray-700 p-1 mb-2">
                        <button 
                            className={`flex-1 py-1 text-sm rounded transition-colors ${deliveryMethod === 'delivery' ? 'bg-brand-primary text-brand-dark font-bold' : 'text-gray-300'} ${!isDeliveryEnabled ? 'opacity-50 cursor-not-allowed bg-gray-800 text-gray-500' : ''}`}
                            onClick={() => isDeliveryEnabled && setDeliveryMethod('delivery')}
                            disabled={!isDeliveryEnabled}
                        >
                            {isDeliveryEnabled ? 'Envío' : 'Sin Envíos'}
                        </button>
                        <button 
                            className={`flex-1 py-1 text-sm rounded transition-colors ${deliveryMethod === 'pickup' ? 'bg-brand-primary text-brand-dark font-bold' : 'text-gray-300'}`}
                            onClick={() => setDeliveryMethod('pickup')}
                        >
                            Retiro
                        </button>
                    </div>
                    {!isDeliveryEnabled && <p className="text-xs text-yellow-500 text-center mb-2 font-bold animate-pulse">⚠️ Envíos pausados temporalmente. Solo Retiro.</p>}
                   
                   <div className="flex rounded bg-gray-700 p-1">
                        <button 
                            className={`flex-1 py-1 text-sm rounded ${paymentMethod === 'cash' ? 'bg-green-600 text-white font-bold' : 'text-gray-300'}`}
                            onClick={() => setPaymentMethod('cash')}
                        >
                            Efectivo
                        </button>
                        <button 
                            className={`flex-1 py-1 text-sm rounded ${paymentMethod === 'transfer' ? 'bg-blue-600 text-white font-bold' : 'text-gray-300'}`}
                            onClick={() => setPaymentMethod('transfer')}
                        >
                            Transferencia
                        </button>
                   </div>
               </div>
           )}

           <div className="space-y-1 mb-4 text-sm">
                <div className="flex justify-between text-gray-400">
                    <span>Subtotal</span>
                    <span>${calculationResults.subtotal.toFixed(2)}</span>
                </div>
                {calculationResults.appliedDiscounts.map((discount, idx) => (
                    <div key={idx} className="flex justify-between text-green-400">
                        <span>{discount.text}</span>
                        <span>-${discount.amount.toFixed(2)}</span>
                    </div>
                ))}
                {!isTableMode && deliveryMethod === 'delivery' && (
                    <div className="flex justify-between text-gray-400">
                        <span>Envío</span>
                        <span>
                            {calculationResults.finalDeliveryFee === 0 && businessInfo.deliveryFee > 0 
                             ? <span className="text-green-400 font-bold">GRATIS</span> 
                             : `$${calculationResults.finalDeliveryFee.toFixed(2)}`}
                        </span>
                    </div>
                )}
                <div className="flex justify-between text-white font-bold text-lg pt-2 border-t border-gray-600 mt-2">
                    <span>Total</span>
                    <span>${calculationResults.total.toFixed(2)}</span>
                </div>
           </div>

           {isStoreClosed ? (
               <button disabled className="w-full bg-gray-600 text-gray-300 font-bold py-3 rounded-lg cursor-not-allowed">
                   Local Cerrado
               </button>
           ) : isTableMode ? (
               <button 
                    onClick={handleSendToKitchen}
                    disabled={isSending}
                    className="w-full bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-3 rounded-lg disabled:bg-gray-600 disabled:text-gray-400 flex justify-center items-center gap-2"
               >
                   {isSending ? <LoadingSpinner size="sm" /> : null}
                   {isSending ? 'Enviando...' : 'Enviar a Cocina'}
               </button>
           ) : (
               <button 
                    onClick={handleCheckout}
                    className="w-full bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-3 rounded-lg disabled:bg-gray-600 disabled:text-gray-400"
               >
                   Iniciar Pedido
               </button>
           )}
        </div>
      )}
    </div>
  );
};

export default Cart;
