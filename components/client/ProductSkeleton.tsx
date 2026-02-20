
import React from 'react';

const ProductSkeleton: React.FC = () => {
  return (
    <div className="bg-brand-card rounded-xl overflow-hidden flex flex-row h-32 md:h-auto md:flex-col border border-gray-800 relative animate-pulse">
      
      {/* IMAGEN SKELETON */}
      <div className="relative w-32 h-full md:w-full md:h-48 flex-shrink-0 bg-gray-700">
      </div>

      {/* CONTENIDO SKELETON */}
      <div className="p-3 flex flex-col flex-grow justify-between min-w-0 w-full">
        <div className="flex flex-col h-full">
            {/* TITLE */}
            <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
            
            {/* DESCRIPTION */}
            <div className="space-y-1 mb-2">
                <div className="h-2 bg-gray-700 rounded w-full"></div>
                <div className="h-2 bg-gray-700 rounded w-5/6"></div>
            </div>

            <div className="flex items-end justify-between mt-auto">
                <div className="flex flex-col gap-1">
                    {/* PRICE */}
                    <div className="h-5 bg-gray-700 rounded w-16"></div>
                </div>

                {/* BUTTON CIRCLE */}
                <div className="w-8 h-8 rounded-full bg-gray-700"></div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ProductSkeleton;
