
import React, { useState } from 'react';
import { Product, Promotion } from '../../types';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  promotions: Promotion[];
  showDietaryTags: boolean;
  isStoreClosed?: boolean;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onSelectProduct, promotions, isStoreClosed }) => {
  const [isAdded, setIsAdded] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false); // STATE FOR IMAGE LOADING
  
  const isOutOfStock = product.stock === 0;
  const isLowStock = product.stock !== null && product.stock > 0 && product.stock <= 5;

  const categoryPromo = promotions?.find(p => 
      p.isEnabled && 
      p.type === 'category_discount' && 
      p.categoryId === product.category &&
      p.categoryDiscount > 0
  );

  const isCategoryPromo = !!categoryPromo;
  const discountedPrice = categoryPromo ? Math.max(0, product.price - categoryPromo.categoryDiscount) : product.price;
  
  const hasWholesale = product.tieredPricing && product.tieredPricing.length > 0;
  const bestTier = hasWholesale ? [...product.tieredPricing!].sort((a, b) => a.price - b.price)[0] : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAdded || !product.isAvailable || isOutOfStock || isStoreClosed) return;

    onSelectProduct(product);

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 1000);
  };
  
  return (
    <div 
        onClick={!isStoreClosed && !isOutOfStock ? () => onSelectProduct(product) : undefined}
        className={`bg-brand-card rounded-xl overflow-hidden flex flex-row h-32 md:h-auto md:flex-col transition-all duration-200 border border-gray-800 relative active:bg-gray-800/50 group
        ${!product.isAvailable || isOutOfStock || isStoreClosed ? 'opacity-60 grayscale' : ''}`}
    >
       <style>{`
        @keyframes popIn {
          0% { transform: scale(0.5); opacity: 0; }
          70% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-pop {
          animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
      `}</style>
      
      {/* IMAGEN DEL PRODUCTO (Izquierda en Móvil, Arriba en Desktop) */}
      <div className={`relative w-32 h-full md:w-full md:h-48 flex-shrink-0 bg-gray-800 ${product.imageBorder ? 'border-r md:border-b md:border-r-0 border-gray-700' : ''}`}>
          {/* Placeholder while loading */}
          {!imageLoaded && (
              <div className="absolute inset-0 bg-gray-700 animate-pulse flex items-center justify-center">
                  <span className="text-gray-600 text-xs">...</span>
              </div>
          )}
          
          <img 
            className={`w-full h-full object-cover transition-opacity duration-700 ease-out ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80"} 
            alt={product.name} 
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.onerror = null; 
                target.src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80"; 
                setImageLoaded(true); // Force show fallback
            }}
          />
          
          {/* Tags Superpuestos - Only show if image loaded to avoid jumping */}
          <div className={`absolute top-1 left-1 flex flex-col gap-1 items-start transition-opacity duration-500 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}>
              {isCategoryPromo && (
                <span className="bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow-sm uppercase tracking-wide">
                  Oferta
                </span>
              )}
              {product.isFeatured && (
                <span className="bg-yellow-400 text-black text-[9px] font-black px-2 py-0.5 rounded-md shadow-sm uppercase tracking-wide">
                  Top
                </span>
              )}
          </div>

          {isLowStock && !isOutOfStock && (
            <div className="absolute bottom-0 w-full bg-red-600/90 text-white text-[9px] font-bold px-1 py-0.5 text-center truncate">
              ¡Últimos {product.stock}!
            </div>
          )}
      </div>

      {/* CONTENIDO (Derecha en Móvil, Abajo en Desktop) */}
      <div className="p-3 flex flex-col flex-grow justify-between min-w-0 relative">
        <div className="flex flex-col h-full">
            <div className="flex justify-between items-start mb-1">
                <h3 className="text-sm md:text-base font-bold text-white leading-tight line-clamp-2 pr-6">
                    {product.name}
                </h3>
            </div>
            
            <p className="text-gray-400 text-[11px] leading-snug line-clamp-2 md:line-clamp-3 mb-2 flex-grow">
                {product.description}
            </p>

            <div className="flex items-end justify-between mt-auto">
                <div className="flex flex-col">
                    {isCategoryPromo ? (
                        <>
                            <span className="text-[10px] text-gray-500 line-through">${product.price.toFixed(2)}</span>
                            <span className="text-base font-black text-white">${discountedPrice.toFixed(2)}</span>
                        </>
                    ) : (
                        <span className="text-base font-black text-white">${product.price.toFixed(2)}</span>
                    )}
                    {hasWholesale && bestTier && (
                        <span className="text-[9px] text-green-400 font-bold">
                            x{bestTier.quantity} = ${bestTier.price} c/u
                        </span>
                    )}
                </div>

                {/* BOTÓN AGREGAR (+) */}
                <button
                    onClick={handleAddToCart}
                    disabled={!product.isAvailable || isOutOfStock || isAdded || isStoreClosed}
                    className={`
                        w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95
                        ${isStoreClosed || !product.isAvailable || isOutOfStock 
                            ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                            : 'bg-brand-primary text-white hover:bg-white hover:text-brand-primary border border-brand-primary'
                        }
                    `}
                >
                    {isAdded ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 animate-pop" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                    )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
