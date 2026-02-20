
import React, { useState, useEffect, useRef } from 'react';
import { Banner } from '../../types';

const BannerContent: React.FC<{ banner: Banner }> = ({ banner }) => {
    const isActionable = !!banner.linkUrl || !!banner.promotionId;

    return (
    <>
        <img src={banner.imageUrl || undefined} alt={banner.title || "Promocion"} className="w-full h-full object-cover rounded-2xl" />
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent rounded-2xl pointer-events-none"></div>
        
        <div className={`absolute bottom-0 left-0 p-5 w-full flex justify-between items-end`}>
            <div className="max-w-[70%] text-white">
                {banner.title && <h3 className="text-xl md:text-3xl font-black drop-shadow-2xl leading-none uppercase tracking-tighter italic">{banner.title}</h3>}
                {banner.subtitle && <p className="text-xs md:text-sm mt-1 font-bold opacity-90 drop-shadow-lg">{banner.subtitle}</p>}
            </div>
            
            {isActionable && (
                <div className="bg-brand-primary text-white text-[9px] md:text-[10px] font-black py-2.5 px-4 md:px-5 rounded-full shadow-[0_0_20px_rgba(234,0,41,0.5)] animate-pulse whitespace-nowrap transform hover:scale-110 active:scale-95 transition-all">
                    🛒 CARGAR EN CARRITO
                </div>
            )}
        </div>
    </>
)};

const BannerCarousel: React.FC<BannerCarouselProps> = ({ banners, onBannerClick }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const timeoutRef = useRef<number | null>(null);

  const resetTimeout = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  useEffect(() => {
    resetTimeout();
    if (banners.length > 1) {
      timeoutRef.current = window.setTimeout(
        () => setCurrentIndex((prevIndex) => prevIndex === banners.length - 1 ? 0 : prevIndex + 1),
        6000
      );
    }
    return () => resetTimeout();
  }, [currentIndex, banners.length]);

  if (banners.length === 0) return null;

  return (
    <div className="w-full max-w-6xl mx-auto py-4 relative h-52 md:h-72 group select-none px-4">
      <div className="w-full h-full rounded-2xl overflow-hidden relative shadow-2xl border border-gray-800">
        {banners.map((banner, index) => (
            <div key={banner.id} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
               <div onClick={() => onBannerClick(banner)} className={`w-full h-full relative cursor-pointer`}>
                  <BannerContent banner={banner} />
               </div>
            </div>
        ))}
      </div>
      
      {banners.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
          {banners.map((_, idx) => (
            <div key={idx} onClick={() => setCurrentIndex(idx)} className={`h-1.5 rounded-full cursor-pointer transition-all ${currentIndex === idx ? 'bg-brand-primary w-6' : 'bg-white/30 w-1.5 hover:bg-white/50'}`}></div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BannerCarousel;
interface BannerCarouselProps {
  banners: Banner[];
  onBannerClick: (banner: Banner) => void;
}
