
import React, { useState } from 'react';
import { BusinessHours, ClientProfile } from '../../types';

interface HeaderProps {
  businessName: string;
  logoUrl: string;
  tableNumber?: string;
  customerName?: string;
  onSimulateDelivery: () => void;
  isSimulating: boolean;
  hours1?: BusinessHours;
  hours2?: BusinessHours;
  isLiveMode?: boolean; 
  onOpenWallet?: () => void; 
  currentUser?: ClientProfile | null; 
  onBack?: () => void;
  showBack?: boolean;
  onInstallClick?: () => void;
  
  // NUEVAS PROPS PARA CARRITO HEADER
  onCartClick?: () => void;
  cartItemCount?: number;
  triggerCartFlash?: boolean;
}

const Header: React.FC<HeaderProps> = ({ businessName, logoUrl, tableNumber, customerName, onSimulateDelivery, isSimulating, hours1, hours2, isLiveMode, onOpenWallet, currentUser, onBack, showBack, onInstallClick, onCartClick, cartItemCount = 0, triggerCartFlash }) => {
  
  const [secretClicks, setSecretClicks] = useState(0);

  const handleSecretClick = () => {
      setSecretClicks(prev => prev + 1);
  };

  const formatSingleTime = (timeStr: string) => {
    if (!timeStr || typeof timeStr !== 'string') return '';
    if (timeStr.includes('T')) {
        try {
            const date = new Date(timeStr);
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `${hours}:${minutes}`;
        } catch (e) {
            return timeStr; 
        }
    }
    return timeStr;
  };

  const formatHours = () => {
      const parts = [];
      if (hours1 && hours1.enabled) parts.push(`${formatSingleTime(hours1.open)} - ${formatSingleTime(hours1.close)}`);
      if (hours2 && hours2.enabled) parts.push(`${formatSingleTime(hours2.open)} - ${formatSingleTime(hours2.close)}`);
      return parts.join(' / ');
  };

  const hoursText = formatHours();
  const shouldShowBack = showBack || !!tableNumber;

  const handleExit = () => {
      if (onBack) {
          onBack();
      } else {
          window.location.hash = ''; 
      }
  };

  return (
    <header className="sticky top-0 z-30 bg-brand-dark/95 backdrop-blur-md border-b border-gray-800 shadow-md">
      {/* MENU SECRETO */}
      {secretClicks >= 25 && (
          <div className="absolute top-full left-0 w-full bg-gray-900 border-b border-gray-700 p-2 flex justify-center gap-4 z-50 animate-fadeIn shadow-xl">
              <button onClick={() => window.location.hash = '/admin'} className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold px-4 py-2 rounded border border-gray-500">
                  ADMIN
              </button>
              <button onClick={() => window.location.hash = '/driver'} className="bg-cyan-900 hover:bg-cyan-800 text-cyan-200 text-xs font-bold px-4 py-2 rounded border border-cyan-700">
                  MOTO
              </button>
              <button onClick={() => setSecretClicks(0)} className="text-gray-400 text-xs px-2 hover:text-white">
                  Cerrar
              </button>
          </div>
      )}

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-3">
            {shouldShowBack && (
                <button 
                    onClick={handleExit}
                    className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
                    title={showBack ? "Volver a Tiendas" : "Salir"}
                >
                    {showBack ? (
                        <div className="flex items-center gap-1 text-brand-primary font-bold text-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            TIENDAS
                        </div>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    )}
                </button>
            )}

            {logoUrl && (
                <img 
                    src={logoUrl} 
                    alt="Logo" 
                    className="h-10 w-10 md:h-12 md:w-12 rounded-full object-cover border border-gray-700 active:scale-95 transition-transform cursor-default" 
                    onClick={handleSecretClick}
                />
            )}
            <div className="flex flex-col">
                <h1 className="text-lg md:text-xl font-bold text-white tracking-wide leading-none truncate max-w-[140px] sm:max-w-none">
                {businessName}
                </h1>
                {!showBack && hoursText && (
                    <span className="text-[10px] text-gray-400 mt-1 font-medium hidden sm:inline-block">
                        🕒 {hoursText} hs
                    </span>
                )}
                {showBack && (
                    <span className="text-[10px] text-green-400 mt-0.5 font-bold">
                        ● Abierto
                    </span>
                )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
              
              {/* BOTÓN PREMIOS / PUNTOS (DESTACADO) */}
              {onOpenWallet && (
                  <button 
                    onClick={onOpenWallet}
                    className={`flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full font-bold text-xs shadow-lg transform hover:scale-105 transition-all border ${
                        currentUser 
                        ? 'bg-gradient-to-r from-yellow-600 to-yellow-400 text-black border-yellow-200 animate-pulse-slow shadow-yellow-500/20' 
                        : 'bg-brand-primary text-white border-brand-secondary'
                    }`}
                  >
                      {currentUser ? (
                          <>
                            <span className="text-sm">👑</span>
                            <div className="flex flex-col items-start leading-none">
                                <span className="text-[8px] md:text-[9px] uppercase font-black opacity-80">Mis Puntos</span>
                                <span className="text-xs md:text-sm font-black">{currentUser.points}</span>
                            </div>
                          </>
                      ) : (
                          <div className="flex items-center gap-1">
                              <span className="text-lg">🎁</span>
                              <div className="flex flex-col items-start leading-none">
                                <span className="text-[9px] font-black uppercase">Club</span>
                                <span className="text-[8px]">Premios</span>
                              </div>
                          </div>
                      )}
                  </button>
              )}

              {/* BOTÓN CARRITO HEADER */}
              {onCartClick && (
                  <button 
                    onClick={onCartClick}
                    className={`relative p-2 rounded-full transition-all duration-300 ${triggerCartFlash ? 'bg-yellow-400 scale-110 shadow-[0_0_20px_rgba(250,204,21,0.8)]' : 'bg-gray-800 text-gray-300 hover:text-white border border-gray-600 hover:bg-gray-700'}`}
                    title="Ver Carrito"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${triggerCartFlash ? 'text-black' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      {cartItemCount > 0 && (
                          <span className={`absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-[10px] font-bold rounded-full ${triggerCartFlash ? 'bg-white text-black scale-110' : 'bg-brand-primary text-white'}`}>
                              {cartItemCount}
                          </span>
                      )}
                  </button>
              )}
          </div>
        </div>
        {tableNumber && (
          <div className="text-center pb-2 border-b border-gray-700 -mt-2 mb-2">
            <span className="text-sm font-semibold text-white">Mesa: </span>
            <span className="text-base font-bold text-brand-primary">{tableNumber}</span>
            {customerName && <span className="text-sm text-gray-300"> ({customerName})</span>}
          </div>
        )}
      </div>
      <style>{`
        @keyframes pulse-slow {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.02); opacity: 0.9; }
        }
        .animate-pulse-slow {
            animation: pulse-slow 3s infinite;
        }
      `}</style>
    </header>
  );
};

export default Header;
