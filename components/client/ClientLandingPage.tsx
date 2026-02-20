import React from 'react';
import { BusinessInfo } from '../../types';

interface ClientLandingPageProps {
  business: BusinessInfo;
  onEnter: () => void;
}

const ClientLandingPage: React.FC<ClientLandingPageProps> = ({ business, onEnter }) => {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col justify-center items-center text-center p-4 animate-fadeIn">
      <div className="flex flex-col items-center justify-center gap-4 mb-8">
        {business.logoUrl && (
          <img 
            src={business.logoUrl} 
            alt="Logo del negocio" 
            className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover border-2 border-gray-700 shadow-lg"
          />
        )}
        <div>
            <h1 className="text-4xl sm:text-5xl font-bold text-brand-primary">
              {business.name}
            </h1>
            <h2 className="text-xl sm:text-2xl text-gray-300 mt-2">
              Tu Menú Digital Interactivo
            </h2>
        </div>
      </div>
      
      <button 
        onClick={onEnter}
        className="bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-4 px-12 rounded-lg transition-all duration-300 text-xl shadow-lg transform hover:scale-105 active:scale-100"
      >
        Ver Menú
      </button>

      {/* FIX: Removed unsupported 'jsx' prop from <style> tag. The 'jsx' prop is specific to libraries like Next.js's styled-jsx and is not a standard React prop, which caused a type error. */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-in-out forwards;
        }
      `}</style>
    </div>
  );
};

export default ClientLandingPage;