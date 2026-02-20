import React from 'react';

interface IosInstallModalProps {
  onClose: () => void;
}

const IosInstallModal: React.FC<IosInstallModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-brand-card rounded-lg p-6 sm:p-8 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Instalar Aplicación en iOS</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
        </div>
        <div className="text-gray-300 space-y-4">
          <p>Para instalar la aplicación en tu iPhone o iPad, sigue estos pasos:</p>
          <ol className="list-decimal list-inside bg-gray-800 p-4 rounded-lg text-sm">
            <li>Toca el botón de <strong>Compartir</strong> en la barra de herramientas de Safari.<br/>(Es el ícono de un cuadrado con una flecha hacia arriba).</li>
            <li>Desplázate hacia abajo y selecciona <strong>"Agregar a la pantalla de inicio"</strong>.</li>
            <li>Confirma tocando <strong>"Agregar"</strong> en la esquina superior derecha.</li>
          </ol>
          <p className="text-sm">¡Y listo! Tendrás un ícono de la app en tu pantalla para un acceso rápido.</p>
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

export default IosInstallModal;
