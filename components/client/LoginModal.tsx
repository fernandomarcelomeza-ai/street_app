
import React, { useState } from 'react';
import { ClientProfile } from '../../types';
import { loginClient, registerClient } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

interface LoginModalProps {
    scriptUrl: string | any; // Supports both string URL and Firebase Config object
    onClose: () => void;
    onLoginSuccess: (profile: ClientProfile) => void;
    isMandatory?: boolean; 
}

const LoginModal: React.FC<LoginModalProps> = ({ scriptUrl, onClose, onLoginSuccess, isMandatory = false }) => {
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [phone, setPhone] = useState('');
    const [pin, setPin] = useState('');
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [locality, setLocality] = useState('');
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const [secretClicks, setSecretClicks] = useState(0);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            // LOGIN SIMULADO (Modo Local)
            if (!scriptUrl) {
                setTimeout(() => {
                    if (phone === '1234' && pin === '1234') {
                        onLoginSuccess({
                            id: 'local-user',
                            name: 'Usuario Local',
                            address: 'Calle Falsa 123',
                            phone: phone,
                            points: 500,
                            lifetimePoints: 500,
                            notes: ''
                        });
                    } else {
                        setError('Usuario no encontrado (Prueba 1234/1234 en modo local)');
                    }
                    setIsLoading(false);
                }, 1000);
                return;
            }

            const result = await loginClient(scriptUrl, phone, pin);
            if (result.success && result.profile) {
                onLoginSuccess(result.profile);
            } else {
                setError(result.message || 'Credenciales inválidas.');
            }
        } catch (err) {
            setError('Error de conexión.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (pin.length < 4) {
            setError('El PIN debe tener al menos 4 dígitos.');
            return;
        }
        setIsLoading(true);
        setError('');

        const newProfile: Partial<ClientProfile> = {
            name, phone, address, locality, pin
        };

        try {
            // REGISTRO SIMULADO (Modo Local)
            if (!scriptUrl) {
                setTimeout(() => {
                    alert("🎉 ¡BIENVENIDO AL CLUB!\n\nTe hemos regalado 500 Puntos de Bienvenida.\n¡Úsalos para obtener descuentos en esta compra!");
                    onLoginSuccess({
                        id: `local-${Date.now()}`,
                        name, phone, address, locality,
                        points: 500, // Bono bienvenida
                        lifetimePoints: 500,
                        notes: ''
                    } as ClientProfile);
                    setIsLoading(false);
                }, 1000);
                return;
            }

            const result = await registerClient(scriptUrl, newProfile);
            if (result.success && result.profile) {
                alert("🎉 ¡BIENVENIDO AL CLUB!\n\nTe hemos regalado 500 Puntos de Bienvenida.\n¡Úsalos para obtener descuentos en esta compra!");
                onLoginSuccess(result.profile);
            } else {
                setError(result.message || 'Error al registrar.');
            }
        } catch (err) {
            setError('Error de conexión.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSecretClick = () => {
        setSecretClicks(p => p + 1);
        if (secretClicks > 5) {
            setError("Modo Debug: " + (typeof scriptUrl === 'string' ? 'Legacy URL' : 'Firebase Config'));
        }
    };

    return (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 animate-fadeIn backdrop-blur-sm">
            <div className="bg-brand-card w-full max-w-sm rounded-2xl border border-gray-700 shadow-2xl overflow-hidden relative max-h-[90vh] overflow-y-auto">
                
                {/* BOTÓN CERRAR SUPERIOR */}
                {!isMandatory && (
                    <button 
                        onClick={onClose} 
                        className="absolute top-3 right-3 text-gray-400 hover:text-white bg-black/20 hover:bg-black/40 rounded-full w-8 h-8 flex items-center justify-center transition-colors z-10"
                    >
                        ✕
                    </button>
                )}

                <div className="bg-gradient-to-br from-brand-primary/20 to-gray-900 p-6 text-center border-b border-gray-700">
                    <div 
                        className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center text-4xl mx-auto mb-3 shadow-lg border-2 border-brand-primary"
                        onClick={handleSecretClick}
                    >
                        🦁
                    </div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                        {mode === 'login' ? 'Bienvenido Guerrero' : 'Únete a la Manada'}
                    </h2>
                    <p className="text-xs text-gray-400 mt-1">
                        {mode === 'register' ? '¡Regístrate y gana 500 pts YA!' : 'Acumula puntos y canjea recompensas.'}
                    </p>
                </div>

                <div className="p-6">
                    {error && (
                        <div className="bg-red-900/30 border border-red-500/50 text-red-200 text-xs p-3 rounded-lg mb-4 text-center animate-pulse break-words select-all">
                            {error}
                        </div>
                    )}

                    {mode === 'login' && (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tu Celular</label>
                                <input 
                                    type="tel" 
                                    value={phone} 
                                    onChange={e => setPhone(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-700 rounded-xl p-3 text-white focus:border-brand-primary outline-none text-center text-lg tracking-wider" 
                                    placeholder="Ej: 11..."
                                    required 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">PIN de Acceso</label>
                                <input 
                                    type="password" 
                                    value={pin} 
                                    onChange={e => setPin(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-700 rounded-xl p-3 text-white focus:border-brand-primary outline-none text-center text-lg tracking-[0.5em]" 
                                    placeholder="****"
                                    maxLength={4}
                                    required 
                                />
                            </div>
                            
                            <button 
                                type="submit" 
                                disabled={isLoading}
                                className="w-full bg-brand-primary hover:bg-brand-secondary text-white font-black py-4 rounded-xl shadow-lg transform active:scale-95 transition-all text-lg"
                            >
                                {isLoading ? <LoadingSpinner size="sm" /> : 'INGRESAR'}
                            </button>

                            <div className="pt-4 text-center border-t border-gray-800">
                                <p className="text-gray-400 text-xs mb-2">¿Primera vez aquí?</p>
                                <button type="button" onClick={() => setMode('register')} className="text-brand-primary font-bold text-sm hover:underline uppercase">
                                    Crear Cuenta Gratis
                                </button>
                            </div>
                        </form>
                    )}

                    {mode === 'register' && (
                        <form onSubmit={handleRegister} className="space-y-3">
                            <input 
                                value={name} onChange={e => setName(e.target.value)} 
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm" 
                                placeholder="Nombre Completo" required 
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <input 
                                    value={address} onChange={e => setAddress(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm" 
                                    placeholder="Dirección" required 
                                />
                                <input 
                                    value={locality} onChange={e => setLocality(e.target.value)} 
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm" 
                                    placeholder="Localidad" required 
                                />
                            </div>
                            <input 
                                type="tel" value={phone} onChange={e => setPhone(e.target.value)} 
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm" 
                                placeholder="Celular (WhatsApp)" required 
                            />
                            <input 
                                type="password" value={pin} onChange={e => setPin(e.target.value)} 
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm text-center tracking-widest" 
                                placeholder="Crea un PIN (4 dígitos)" maxLength={4} required 
                            />
                            
                            <div className="bg-yellow-900/30 p-2 rounded border border-yellow-600/30 text-center mb-2">
                                <p className="text-xs text-yellow-200">🎁 Regalo: <b>500 Puntos</b> al confirmar</p>
                            </div>

                            <button 
                                type="submit" 
                                disabled={isLoading}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-3 rounded-xl shadow-lg mt-1 transform active:scale-95 transition-all"
                            >
                                {isLoading ? <LoadingSpinner size="sm" /> : 'REGISTRARME AHORA'}
                            </button>

                            <button type="button" onClick={() => setMode('login')} className="w-full text-gray-500 text-xs mt-2 hover:text-white">
                                ¿Ya tienes cuenta? Ingresa aquí
                            </button>
                        </form>
                    )}

                    {/* BOTÓN VOLVER INFERIOR */}
                    {!isMandatory && (
                        <button 
                            onClick={onClose}
                            className="w-full mt-4 text-gray-600 font-bold text-xs uppercase tracking-widest hover:text-white transition-colors py-2"
                        >
                            Cancelar / Volver
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LoginModal;
