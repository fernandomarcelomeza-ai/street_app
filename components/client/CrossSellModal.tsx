import React from 'react';
import { Product, CartItem } from '../../types';

interface CrossSellModalProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onClose: () => void;
  cartItems: CartItem[];
}

const CrossSellModal: React.FC<CrossSellModalProps> = ({ products, onAddToCart, onClose, cartItems }) => {

  const handleAddClick = (product: Product) => {
    onAddToCart(product);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-brand-primary">¡Completa tu pedido!</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>
        <p className="text-gray-300 mb-6">Te sugerimos alguno de estos productos para acompañar tu elección:</p>
        <div className="overflow-y-auto flex-grow space-y-4 pr-2">
          {products.map(product => {
            const isAdded = cartItems.some(item => item.id === product.id);
            return (
              <div key={product.id} className="flex items-center gap-4 bg-gray-800 p-3 rounded-lg">
                <img src={product.image || undefined} alt={product.name} className="w-16 h-16 rounded-md object-cover" />
                <div className="flex-grow">
                  <p className="font-semibold text-white">{product.name}</p>
                  <p className="text-sm text-brand-primary font-bold">${product.price.toFixed(2)}</p>
                </div>
                <button
                  onClick={() => handleAddClick(product)}
                  disabled={isAdded}
                  className={`font-bold py-2 px-4 rounded-full transition-colors duration-300 text-sm w-32 text-center
                    ${isAdded 
                      ? 'bg-green-600 text-white cursor-not-allowed' 
                      : 'bg-brand-primary hover:bg-brand-secondary text-brand-dark'
                    }`}
                >
                  {isAdded ? 'Agregado ✔' : 'Agregar'}
                </button>
              </div>
            );
          })}
        </div>
        <div className="mt-6 text-center">
            <button
                onClick={onClose}
                className="text-gray-400 hover:text-white underline"
            >
                No, gracias
            </button>
        </div>
      </div>
    </div>
  );
};

export default CrossSellModal;