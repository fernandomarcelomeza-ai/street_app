import React, { useState, useMemo, useEffect } from 'react';
import { Product, ProductOptionChoice } from '../../types';

interface ProductOptionsModalProps {
  product: Product;
  onClose: () => void;
  onConfirm: (product: Product, selectedOptions: { [key: string]: string }, finalPrice: number) => void;
}

const ProductOptionsModal: React.FC<ProductOptionsModalProps> = ({ product, onClose, onConfirm }) => {
  // Initialize state with default choices
  const getInitialSelections = () => {
    const initial: { [key: string]: string } = {};
    if (product.options) {
      product.options.forEach(option => {
        const defaultChoice = option.choices.find(c => c.isDefault) || option.choices[0];
        if (defaultChoice) {
          initial[option.name] = defaultChoice.name;
        }
      });
    }
    return initial;
  };
  
  const [selectedOptions, setSelectedOptions] = useState<{ [key: string]: string }>(getInitialSelections());

  const finalPrice = useMemo(() => {
    let price = product.price;
    if (product.options) {
      product.options.forEach(option => {
        const selectedChoiceName = selectedOptions[option.name];
        const choice = option.choices.find(c => c.name === selectedChoiceName);
        if (choice) {
          price += choice.priceModifier;
        }
      });
    }
    return price;
  }, [product, selectedOptions]);

  const handleSelectionChange = (optionName: string, choiceName: string) => {
    setSelectedOptions(prev => ({
      ...prev,
      [optionName]: choiceName
    }));
  };

  const handleConfirmClick = () => {
    onConfirm(product, selectedOptions, finalPrice);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white">{product.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>
        
        <div className="overflow-y-auto flex-grow space-y-6 pr-2">
          {product.options?.map(option => (
            <div key={option.id}>
              <h3 className="text-lg font-semibold text-brand-primary mb-2">{option.name}</h3>
              <div className="space-y-2">
                {option.choices.map(choice => (
                  <label key={choice.id} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg cursor-pointer">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        name={option.id}
                        value={choice.name}
                        checked={selectedOptions[option.name] === choice.name}
                        onChange={() => handleSelectionChange(option.name, choice.name)}
                        className="h-4 w-4 text-brand-primary focus:ring-brand-primary border-gray-500"
                      />
                      <span className="ml-3 text-white">{choice.name}</span>
                    </div>
                    {choice.priceModifier !== 0 && (
                      <span className="text-sm font-medium text-gray-300">
                        {choice.priceModifier > 0 ? `+ $${choice.priceModifier.toFixed(2)}` : `- $${Math.abs(choice.priceModifier).toFixed(2)}`}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-700 flex justify-between items-center">
          <p className="text-2xl font-bold text-brand-primary">
            Total: ${finalPrice.toFixed(2)}
          </p>
          <button
            onClick={handleConfirmClick}
            className="bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-2 px-6 rounded-full transition-colors duration-300"
          >
            Confirmar y Agregar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductOptionsModal;
