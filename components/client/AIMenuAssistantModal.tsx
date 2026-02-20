import React, { useState, useCallback } from 'react';
import { Product } from '../../types';
import { getMenuSuggestions } from '../../services/geminiService';
import LoadingSpinner from '../common/LoadingSpinner';

interface AIMenuAssistantModalProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
}

const PRESET_QUERIES = [
    "¿Qué es lo más popular?",
    "Sorpréndeme con algo vegetariano",
    "Recomiéndame algo para compartir",
    "Busco algo liviano y rápido"
];

const AIMenuAssistantModal: React.FC<AIMenuAssistantModalProps> = ({ products, onSelectProduct, onClose }) => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setHasSearched(true);
    setSuggestedProducts([]);
    setQuery(searchQuery); // Update input field with the query

    try {
      const suggestedIds = await getMenuSuggestions(searchQuery, products);
      const suggested = products.filter(p => suggestedIds.includes(p.id));
      setSuggestedProducts(suggested);
    } catch (error) {
      console.error("Failed to get AI suggestions:", error);
      // Optionally show an error message to the user
    } finally {
      setIsLoading(false);
    }
  }, [products]);

  const handleManualSearch = () => {
      handleSearch(query);
  }

  const handleProductClick = (product: Product) => {
    onSelectProduct(product);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-brand-primary flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5 2a1 1 0 011 1v1.586l4.707-4.707a1 1 0 011.414 0l4.293 4.293a1 1 0 010 1.414L11.707 10l4.707 4.707a1 1 0 01-1.414 1.414L10 11.414l-4.707 4.707a1 1 0 01-1.414-1.414L8.586 10 3.879 5.293A1 1 0 013 4.586V3a1 1 0 011-1H2zm11 11a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L16 16.586V13z" clipRule="evenodd" />
            </svg>
            Asistente de Menú
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>

        <p className="text-gray-300 mb-4 text-sm">
          Dime qué te apetece o prueba una de nuestras sugerencias.
        </p>
        
        <div className="flex items-center gap-2 mb-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleManualSearch()}
            placeholder="¿Qué tienes en mente?"
            className="w-full bg-gray-800 rounded border border-gray-600 p-2 text-white focus:ring-brand-primary focus:border-brand-primary"
          />
          <button
            onClick={handleManualSearch}
            disabled={isLoading}
            className="bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-2 px-4 rounded-lg transition-colors duration-300 disabled:bg-gray-500"
          >
            {isLoading ? <LoadingSpinner size="sm" /> : 'Sugerir'}
          </button>
        </div>

        <div className="overflow-y-auto flex-grow space-y-3 pr-2 border-t border-gray-700 pt-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
                <LoadingSpinner />
            </div>
          ) : hasSearched ? (
            suggestedProducts.length > 0 ? (
              suggestedProducts.map(product => (
                <div key={product.id} className="flex items-center gap-4 bg-gray-800 p-3 rounded-lg hover:bg-gray-700 transition-colors">
                  <img src={product.image || undefined} alt={product.name} className="w-16 h-16 rounded-md object-cover flex-shrink-0" />
                  <div className="flex-grow">
                    <p className="font-semibold text-white">{product.name}</p>
                    <p className="text-xs text-gray-400 line-clamp-2">{product.description}</p>
                    <p className="text-sm text-brand-primary font-bold mt-1">${product.price.toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => handleProductClick(product)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-full transition-colors duration-300 text-sm flex-shrink-0"
                  >
                    Agregar
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-400 py-10">
                <p>No encontré una sugerencia clara para tu búsqueda.</p>
                <p className="text-sm">Intenta ser un poco más específico o prueba con otras palabras.</p>
              </div>
            )
          ) : (
            <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">O prueba con esto:</h4>
                <div className="flex flex-wrap gap-2">
                    {PRESET_QUERIES.map(preset => (
                        <button 
                            key={preset}
                            onClick={() => handleSearch(preset)}
                            className="bg-gray-700 text-gray-200 hover:bg-gray-600 text-sm px-3 py-1.5 rounded-full transition-colors"
                        >
                            {preset}
                        </button>
                    ))}
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIMenuAssistantModal;