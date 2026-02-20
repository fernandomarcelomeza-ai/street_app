import React, { useState } from 'react';
import { Product } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface FoodRouletteModalProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
}

const FoodRouletteModal: React.FC<FoodRouletteModalProps> = ({ products, onSelectProduct, onClose }) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<Product | null>(null);

  const handleSpin = () => {
    if (products.length === 0 || isSpinning) return;

    setIsSpinning(true);
    setResult(null);

    setTimeout(() => {
      const winnerIndex = Math.floor(Math.random() * products.length);
      const targetProduct = products[winnerIndex];
      setResult(targetProduct);
      setIsSpinning(false);
    }, 2000); // Simulate a 2-second spin
  };

  const handleAddToCart = () => {
    if (result) {
      onSelectProduct(result);
      onClose();
    }
  };

  const handleReset = () => {
    setResult(null);
    handleSpin();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-md max-h-[90vh] flex flex-col text-center">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-xl sm:text-2xl font-bold text-brand-primary">Ruleta de Sabores</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>
        <p className="text-gray-300 mb-6 text-sm">¿No sabes qué pedir? ¡Deja que el destino elija por ti! Gira la ruleta y descubre tu próxima comida.</p>

        <div className="min-h-[180px] flex items-center justify-center">
          {isSpinning ? (
            <div>
              <LoadingSpinner />
              <p className="mt-4 text-gray-400">Eligiendo tu suerte...</p>
            </div>
          ) : result ? (
            <div className="animate-fadeIn w-full">
              <div className="bg-gray-800 p-4 rounded-lg text-left flex items-center gap-4">
                <img src={result.image || undefined} alt={result.name} className="w-24 h-24 rounded-md object-cover flex-shrink-0" />
                <div>
                  <p className="font-bold text-lg text-brand-primary">{result.name}</p>
                  <p className="text-sm text-gray-400 line-clamp-2">{result.description}</p>
                  <p className="text-lg font-bold text-white mt-2">${result.price.toFixed(2)}</p>
                </div>
              </div>
            </div>
          ) : (
             <div className="text-center text-gray-400">Presiona "GIRAR" para empezar</div>
          )}
        </div>

        <div className="mt-6">
          {!result ? (
            <button
              onClick={handleSpin}
              disabled={isSpinning}
              className="w-full bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-3 px-6 rounded-lg transition-all duration-300 text-xl shadow-lg transform active:scale-95 disabled:bg-gray-500"
            >
              {isSpinning ? '...' : '¡GIRAR!'}
            </button>
          ) : (
            <div className="animate-fadeIn flex gap-4">
              <button onClick={handleReset} className="w-1/2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 rounded-lg">Girar de Nuevo</button>
              <button onClick={handleAddToCart} className="w-1/2 bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-3 rounded-lg">Agregar al Carrito</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodRouletteModal;