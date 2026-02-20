import React from 'react';

interface GenericInstallModalProps {
  onClose: () => void;
}

const GenericInstallModal: React.FC<GenericInstallModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Instalar Aplicación</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>
        <div className="text-gray-300 space-y-4">
          <p>Para la mejor experiencia, puedes instalar esta aplicación en tu dispositivo.</p>
          <p className="text-sm bg-gray-800 p-4 rounded-lg">
            Busca el ícono de instalación <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block -mt-1" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg> o la opción "Añadir a pantalla de inicio" en el menú de tu navegador.
          </p>
        </div>
         <div className="mt-6 text-center">
            <button
                onClick={onClose}
                className="bg-brand-primary text-brand-dark hover:bg-brand-secondary font-bold py-2 px-6 rounded-lg"
            >
                Entendido
            </button>
        </div>
      </div>
    </div>
  );
};

export default GenericInstallModal;
