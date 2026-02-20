
import React, { useState, useEffect } from 'react';
import { useClientProfiles } from '../../hooks/useClientProfiles';
import { ClientProfile } from '../../types';
import ProfileSelector from './ProfileSelector';
import LoadingSpinner from '../common/LoadingSpinner';

interface ClientDataFormProps {
  onConfirm: (data: { name: string; address: string; locality: string; phone: string; notes: string; birthdate: string; deliveryOption: string; deliveryTime: string; deliveryMethod: string; profileId: string | null; paymentMethod: string }) => Promise<void> | void;
  onCancel: () => void;
  onProfileChange: (profile: ClientProfile | null) => void;
  deliveryMethod: string;
  paymentMethod: string;
  initialProfileId?: string;
  deliveryCost?: number;
  totalPrice?: number;
  businessName?: string;
  currentUser?: ClientProfile | null;
  referralId?: string | null;
}

const ClientDataForm: React.FC<ClientDataFormProps> = ({ onConfirm, onCancel, onProfileChange, deliveryMethod, paymentMethod, initialProfileId, deliveryCost = 0, totalPrice = 0, businessName, currentUser, referralId }) => {
  const { profiles, deleteProfile } = useClientProfiles();
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialProfileId || (profiles.length > 0 ? profiles[0].id : null));
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [birthdate, setBirthdate] = useState('');
  
  // CAMBIO 1: Checkbox de socio inicia en FALSE por defecto
  const [saveProfileChecked, setSaveProfileChecked] = useState(false); 
  
  const [deliveryOption, setDeliveryOption] = useState('asap');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [currentDeliveryMethod, setCurrentDeliveryMethod] = useState(deliveryMethod);
  
  // ESTADO DE CARGA PARA EL BOTÓN
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // EFECTO: Cargar datos del perfil seleccionado
  useEffect(() => {
    const profileFromSelector = profiles.find(p => p.id === selectedProfileId) || null;
    
    if (profileFromSelector) {
        onProfileChange(profileFromSelector);
        setName(profileFromSelector.name);
        setAddress(profileFromSelector.address);
        setLocality(profileFromSelector.locality || '');
        setPhone(profileFromSelector.phone);
        setNotes(profileFromSelector.notes);
        setBirthdate(profileFromSelector.birthdate || '');
        setSaveProfileChecked(true); // Solo se activa si eligió un perfil existente
    } else if (currentUser) {
        onProfileChange(currentUser);
        setName(currentUser.name);
        setAddress(currentUser.address);
        setLocality(currentUser.locality || '');
        setPhone(currentUser.phone);
        setNotes('');
        setBirthdate(currentUser.birthdate || '');
        setSaveProfileChecked(true);
    } else {
        onProfileChange(null);
        setName(''); setAddress(''); setLocality(''); setPhone(''); setNotes(''); setBirthdate('');
        // Aseguramos que se mantenga en false para nuevos usuarios
        setSaveProfileChecked(false); 
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProfileId, profiles, currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevenir doble click
    
    setIsSubmitting(true);
    
    // CAMBIO 2: Eliminación lógica de "¿Cuándo transferir?".
    // Si el método es transferencia, asumimos "transfer_now" (mostrar datos ya).
    let finalPaymentMethod = paymentMethod;
    if (paymentMethod === 'transfer') {
        finalPaymentMethod = 'transfer_now';
    }

    // SANITIZE PHONE
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '').trim();

    try {
        await onConfirm({
            name,
            address: currentDeliveryMethod === 'delivery' ? address : '',
            locality: currentDeliveryMethod === 'delivery' ? locality : '',
            phone: cleanPhone,
            notes, birthdate, deliveryOption, deliveryTime,
            deliveryMethod: currentDeliveryMethod,
            paymentMethod: finalPaymentMethod,
            profileId: saveProfileChecked ? (selectedProfileId || currentUser?.id || Date.now().toString()) : null,
        });
    } catch (error) {
        console.error(error);
    } finally {
        setIsSubmitting(false);
    }
  };

  const displayTotal = React.useMemo(() => {
      const baseProductTotal = totalPrice - (deliveryMethod === 'delivery' ? deliveryCost : 0);
      return currentDeliveryMethod === 'delivery' ? baseProductTotal + deliveryCost : baseProductTotal;
  }, [totalPrice, deliveryMethod, deliveryCost, currentDeliveryMethod]);

  return (
    <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-brand-dark rounded-xl p-6 sm:p-8 w-full max-w-lg max-h-full overflow-y-auto border border-gray-700 shadow-2xl">
        <h2 className="text-2xl font-black mb-2 text-white uppercase tracking-tighter">Completa tus datos</h2>
        {businessName && <p className="text-sm text-gray-400 mb-6">Pedido en {businessName}</p>}

        {currentUser && (
            <div className="bg-brand-primary/10 border border-brand-primary/30 text-brand-primary p-3 rounded-lg mb-4 text-xs flex items-center gap-2 font-bold uppercase">
                <span>🛡️</span>
                <span>Tus datos de Socio han sido cargados.</span>
            </div>
        )}

        <ProfileSelector profiles={profiles} selectedProfileId={selectedProfileId} onSelectProfile={setSelectedProfileId} onDeleteProfile={deleteProfile} />

        <form onSubmit={handleSubmit} className="space-y-4">
           <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Nombre Completo</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:border-brand-primary outline-none" required />
          </div>

          <div className="mb-2">
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Método de Entrega</label>
                <div className="flex rounded-lg bg-gray-800 p-1 border border-gray-700">
                    <button type="button" onClick={() => deliveryMethod !== 'pickup' && setCurrentDeliveryMethod('delivery')} className={`w-1/2 py-2 text-xs font-bold rounded-md transition-all ${currentDeliveryMethod === 'delivery' ? 'bg-brand-primary text-white' : 'text-gray-400'} ${deliveryMethod === 'pickup' ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={deliveryMethod === 'pickup'}>Envío</button>
                    <button type="button" onClick={() => setCurrentDeliveryMethod('pickup')} className={`w-1/2 py-2 text-xs font-bold rounded-md transition-all ${currentDeliveryMethod === 'pickup' ? 'bg-brand-primary text-white' : 'text-gray-400'}`}>Retiro</button>
                </div>
          </div>

          {currentDeliveryMethod === 'delivery' && (
            <div className="animate-fadeIn grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Calle y Nro</label>
                <input type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white text-sm" required />
              </div>
               <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Localidad/Barrio</label>
                <input type="text" value={locality} onChange={e => setLocality(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white text-sm" required />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Teléfono WhatsApp</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white font-mono" required placeholder="11..." />
          </div>

          {!currentUser && (
              <div className="bg-gradient-to-r from-purple-900/30 to-brand-primary/10 border border-brand-primary/30 p-4 rounded-xl">
                <div className="flex items-start gap-3">
                    <input id="save-profile" type="checkbox" checked={saveProfileChecked} onChange={e => setSaveProfileChecked(e.target.checked)} className="mt-1 h-5 w-5 rounded border-gray-700 text-brand-primary focus:ring-brand-primary bg-gray-900" />
                    <label htmlFor="save-profile" className="cursor-pointer">
                        <p className="text-sm font-black text-white uppercase tracking-tight">¡Quiero ser Socio!</p>
                        <p className="text-[10px] text-gray-400 leading-tight mt-1">Guardar mis datos para sumar puntos en esta compra y canjear premios después.</p>
                    </label>
                </div>
                
                {saveProfileChecked && (
                    <div className="mt-3 animate-fadeIn">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Fecha de Cumpleaños (Para regalos 🎁)</label>
                        <input type="date" value={birthdate} onChange={e => setBirthdate(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white text-sm" />
                    </div>
                )}
              </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Notas / Aclaraciones</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white text-sm h-16 resize-none" placeholder="Ej: Sin mayonesa, el timbre no funciona..." />
          </div>

          <div className={`p-4 rounded-xl border-2 transition-all ${currentDeliveryMethod === 'delivery' ? 'bg-yellow-900/10 border-yellow-600/30' : 'bg-blue-900/10 border-blue-600/30'}`}>
             <div className="flex justify-between items-center text-2xl font-black uppercase tracking-tighter">
                 <span className="text-white">Total Final:</span>
                 <span className="text-brand-primary">${displayTotal.toFixed(2)}</span>
             </div>
          </div>

          <div className="flex flex-col gap-3 pt-4">
            <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full bg-brand-primary text-white font-black py-4 rounded-xl text-lg shadow-lg hover:bg-brand-secondary transform active:scale-95 transition-all flex items-center justify-center gap-2 ${isSubmitting ? 'opacity-70 cursor-wait' : ''}`}
            >
                {isSubmitting ? (
                    <>
                        <LoadingSpinner size="sm" />
                        <span>ENVIANDO...</span>
                    </>
                ) : (
                    'CONFIRMAR PEDIDO'
                )}
            </button>
            <button 
                type="button" 
                onClick={onCancel} 
                disabled={isSubmitting}
                className="w-full text-gray-500 font-bold py-2 text-sm hover:text-white disabled:opacity-50"
            >
                Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientDataForm;
