
import React, { useState } from 'react';
import { AppState } from '../../types';

// Función para codificar la URL del script de forma segura y limpia
function encodeScriptUrl(url: string): string {
    return btoa(url).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

interface ShareLinkModalProps {
  onClose: () => void;
  currentState: AppState;
}

const ShareLinkModal: React.FC<ShareLinkModalProps> = ({ onClose, currentState }) => {
  const [activeTab, setActiveTab] = useState<'clients' | 'staff' | 'vendors' | 'drivers'>('clients');
  const [generatedLink, setGeneratedLink] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCopyingImage, setIsCopyingImage] = useState(false);

  // Verificamos si hay configuración válida (Firebase o Google Sheets)
  const isConfigured = !!currentState.business.firebaseConfig || (!!currentState.business.googleSheetUrl && currentState.business.googleSheetUrl.length > 10);

  // Generador de Links Genérico
  const generateLink = (path: string) => {
    setIsGenerating(true);
    setTimeout(() => {
        try {
            const scriptUrl = currentState.business.googleSheetUrl;
            const baseUrl = window.location.origin + window.location.pathname;
            let url = `${baseUrl}#${path}`;

            // Solo agregamos parámetro ?s= si estamos usando Legacy Google Sheets
            if (scriptUrl && !currentState.business.firebaseConfig && scriptUrl.length > 10) {
                const encodedId = encodeScriptUrl(scriptUrl);
                url = `${baseUrl}?s=${encodedId}#${path}`;
            }
            
            setGeneratedLink(url);
        } catch (e) {
            alert("Error al generar: " + e);
        } finally {
            setIsGenerating(false);
        }
    }, 300);
  };

  const copyToClipboard = (text: string) => {
      navigator.clipboard.writeText(text);
      alert("¡Enlace copiado con éxito!");
  };

  const copyQrImage = async (url: string) => {
    setIsCopyingImage(true);
    try {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(url)}`;
        const response = await fetch(qrUrl);
        const blob = await response.blob();
        
        await navigator.clipboard.write([
            new ClipboardItem({
                [blob.type]: blob
            })
        ]);
        alert("✅ ¡Imagen del QR copiada! Ya puedes pegarla en WhatsApp.");
    } catch (err) {
        console.error(err);
        alert("No se pudo copiar la imagen automáticamente. Prueba descargándola.");
    } finally {
        setIsCopyingImage(false);
    }
  };

  const downloadQr = (url: string) => {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&data=${encodeURIComponent(url)}`;
      const link = document.createElement('a');
      link.href = qrUrl;
      link.download = `QR_Street_Monkey_${activeTab}.png`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const shareViaWhatsApp = (link: string, message: string) => {
    const text = encodeURIComponent(`${message} ${link}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleTabChange = (tab: 'clients' | 'staff' | 'vendors' | 'drivers') => {
      setActiveTab(tab);
      setGeneratedLink(''); // Resetear link al cambiar pestaña
      // Auto-generar para pestañas simples
      if (tab === 'vendors') generateLink('/vendor');
      if (tab === 'drivers') generateLink('/driver');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-brand-card rounded-lg w-full max-w-md border border-gray-600 shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* HEADER */}
        <div className="flex justify-between items-center p-4 border-b border-gray-700 bg-gray-900 rounded-t-lg">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                🔗 Compartir App
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
        </div>

        {/* TABS */}
        <div className="flex border-b border-gray-700 bg-gray-800 overflow-x-auto">
            <button onClick={() => handleTabChange('clients')} className={`flex-1 py-3 px-2 text-xs font-bold transition-colors border-b-2 ${activeTab === 'clients' ? 'bg-brand-primary text-white border-brand-primary' : 'text-gray-400 border-transparent'}`}>
                🍔 Clientes
            </button>
            <button onClick={() => handleTabChange('staff')} className={`flex-1 py-3 px-2 text-xs font-bold transition-colors border-b-2 ${activeTab === 'staff' ? 'bg-purple-600 text-white border-purple-400' : 'text-gray-400 border-transparent'}`}>
                🤵 Staff
            </button>
            <button onClick={() => handleTabChange('drivers')} className={`flex-1 py-3 px-2 text-xs font-bold transition-colors border-b-2 ${activeTab === 'drivers' ? 'bg-cyan-700 text-white border-cyan-400' : 'text-gray-400 border-transparent'}`}>
                🛵 Motos
            </button>
            <button onClick={() => handleTabChange('vendors')} className={`flex-1 py-3 px-2 text-xs font-bold transition-colors border-b-2 ${activeTab === 'vendors' ? 'bg-orange-600 text-white border-orange-400' : 'text-gray-400 border-transparent'}`}>
                🏪 Aliados
            </button>
        </div>
        
        {/* CONTENT */}
        <div className="p-6 flex-grow overflow-y-auto">
            
            {!isConfigured ? (
                <div className="bg-red-900/30 border border-red-500 p-4 rounded text-center">
                    <p className="text-red-300 font-bold mb-2">⚠️ Configuración Pendiente</p>
                    <p className="text-gray-300 text-xs">Primero conecta tu Base de Datos en la pestaña "Config".</p>
                </div>
            ) : (
                <div className="space-y-4 animate-fadeIn">
                    
                    {/* Header específico por Tab */}
                    {activeTab === 'clients' && (
                        <div className="bg-green-900/20 p-3 rounded border border-green-700 text-center">
                            <p className="text-green-400 font-bold text-sm">Menú Digital Público</p>
                            <p className="text-gray-400 text-xs mt-1">Comparte este QR para que tus clientes hagan pedidos.</p>
                        </div>
                    )}
                    {activeTab === 'staff' && (
                        <div className="bg-purple-900/20 p-3 rounded border border-purple-700 text-center">
                            <p className="text-purple-400 font-bold text-sm">Acceso Camareros</p>
                            <p className="text-gray-400 text-xs mt-1">Enlace directo para que tus empleados gestionen mesas.</p>
                        </div>
                    )}
                    {activeTab === 'drivers' && (
                        <div className="bg-cyan-900/20 p-3 rounded border border-cyan-700 text-center">
                            <p className="text-cyan-400 font-bold text-sm">App Repartidores</p>
                            <p className="text-gray-400 text-xs mt-1">Para que tus motos reciban pedidos y vean el mapa.</p>
                        </div>
                    )}
                    {activeTab === 'vendors' && (
                        <div className="bg-orange-900/20 p-3 rounded border border-orange-700 text-center">
                            <p className="text-orange-400 font-bold text-sm">Portal de Kioscos</p>
                            <p className="text-gray-400 text-xs mt-1">Para aliados que venden tus productos.</p>
                        </div>
                    )}

                    {/* Botón Generar (si no hay link aún) */}
                    {!generatedLink && (
                        <button 
                            onClick={() => generateLink(activeTab === 'clients' ? '/client' : activeTab === 'staff' ? '/waiter' : activeTab === 'drivers' ? '/driver' : '/vendor')} 
                            disabled={isGenerating}
                            className="w-full bg-brand-primary text-white font-bold py-4 rounded-lg shadow-lg flex justify-center items-center gap-2 transform active:scale-95 transition-all"
                        >
                            {isGenerating ? 'Generando...' : '✨ CREAR LINK Y QR'}
                        </button>
                    )}

                    {/* Mostrar Link y QR una vez generado */}
                    {generatedLink && (
                        <div className="space-y-4">
                            <div className="bg-white p-4 rounded-xl shadow-inner flex flex-col items-center">
                                <img 
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(generatedLink)}`} 
                                    alt={`QR ${activeTab}`} 
                                    className="w-48 h-48"
                                />
                                <p className="text-black text-[10px] font-black mt-2 uppercase tracking-widest">{currentState.business.name} - {activeTab.toUpperCase()}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button 
                                    onClick={() => copyQrImage(generatedLink)} 
                                    disabled={isCopyingImage}
                                    className="bg-purple-600 hover:bg-purple-500 text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1"
                                >
                                    {isCopyingImage ? 'Copiando...' : '🖼️ Copiar Imagen'}
                                </button>
                                <button 
                                    onClick={() => downloadQr(generatedLink)} 
                                    className="bg-blue-600 hover:bg-blue-500 text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1"
                                >
                                    📥 Descargar QR
                                </button>
                            </div>

                            <div className="bg-black p-3 rounded break-all text-[10px] text-green-400 font-mono border border-gray-700 select-all">
                                {generatedLink}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => copyToClipboard(generatedLink)} className="bg-gray-700 hover:bg-gray-600 text-white py-3 rounded font-bold text-sm">Copiar Link</button>
                                <button onClick={() => shareViaWhatsApp(generatedLink, `¡Hola! Aquí tienes el acceso para ${activeTab === 'clients' ? 'hacer pedidos' : activeTab}:`)} className="bg-green-600 hover:bg-green-500 text-white py-3 rounded font-bold text-sm flex justify-center items-center gap-1">
                                    WhatsApp
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

        </div>
      </div>
    </div>
  );
};

export default ShareLinkModal;
