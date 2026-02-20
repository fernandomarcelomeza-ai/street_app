
import React, { useState } from 'react';
import { ClientProfile, LoyaltyReward } from '../../types';
import { useClientProfiles } from '../../hooks/useClientProfiles';
import { processManualPurchase, redeemReward } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

interface WarriorPOSProps {
    scriptUrl: string;
    rewards: LoyaltyReward[];
    tiers: any;
}

const WarriorPOS: React.FC<WarriorPOSProps> = ({ scriptUrl, rewards, tiers }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [foundClient, setFoundClient] = useState<ClientProfile | null>(null);
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [purchaseAmount, setPurchaseAmount] = useState('');
    const [processing, setProcessing] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isGuestMode, setIsGuestMode] = useState(false);
    const [isBirthday, setIsBirthday] = useState(false);

    const { profiles } = useClientProfiles(); 

    const handleSearch = () => {
        if (!searchTerm) return;
        setLoadingSearch(true);
        setFoundClient(null);
        setIsGuestMode(false);
        setMessage(null);
        setIsBirthday(false);

        const client = profiles.find(p => 
            p.phone.includes(searchTerm) || 
            (p.alias && p.alias.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        setTimeout(() => {
            if (client) {
                setFoundClient(client);
                // Check Birthday
                if (client.birthdate) {
                    const today = new Date();
                    const bday = new Date(client.birthdate);
                    const bdayParts = client.birthdate.split('-');
                    if (bdayParts.length === 3) {
                        const bMonth = parseInt(bdayParts[1]);
                        const bDay = parseInt(bdayParts[2]);
                        if (today.getMonth() + 1 === bMonth && today.getDate() === bDay) {
                            setIsBirthday(true);
                        }
                    }
                }
            } else {
                setMessage({ type: 'error', text: 'Guerrero no encontrado localmente.' });
            }
            setLoadingSearch(false);
        }, 500);
    };

    const handleGuestModeToggle = () => {
        setIsGuestMode(!isGuestMode);
        setFoundClient(null);
        setSearchTerm('');
        setMessage(null);
        setIsBirthday(false);
    };

    const handleProcessPurchase = async () => {
        const amount = parseFloat(purchaseAmount);
        if (isNaN(amount) || amount <= 0) {
            setMessage({ type: 'error', text: 'Ingresa un monto válido.' });
            return;
        }

        setProcessing(true);
        setMessage(null);

        try {
            if (isGuestMode) {
                const result = await processManualPurchase(scriptUrl, {
                    clientId: 'guest',
                    clientName: 'Cliente de Paso',
                    amount: amount,
                    pointsToEarn: 0, 
                    tierDiscount: 0, 
                    isGuest: true
                });
                
                if (result.success) {
                    setMessage({ type: 'success', text: `✅ Venta de $${amount} registrada en caja.` });
                    setPurchaseAmount('');
                } else {
                    setMessage({ type: 'error', text: result.message || 'Error al procesar.' });
                }

            } else if (foundClient) {
                let discount = 0;
                if (tiers) {
                    if (foundClient.points >= tiers.goldThreshold) discount = tiers.goldDiscountPercentage;
                    else if (foundClient.points >= tiers.silverThreshold) discount = tiers.silverDiscountPercentage;
                    else if (foundClient.points >= tiers.bronzeThreshold) discount = tiers.bronzeDiscountPercentage;
                }

                const finalAmount = amount * (1 - discount / 100);
                const pointsEarned = Math.floor(finalAmount / 1) * 10; 

                const result = await processManualPurchase(scriptUrl, {
                    clientId: foundClient.id,
                    clientName: foundClient.name,
                    amount: finalAmount,
                    pointsToEarn: pointsEarned,
                    tierDiscount: discount,
                    isGuest: false
                });

                if (result.success) {
                    setMessage({ type: 'success', text: `✅ Venta a ${foundClient.alias}: $${finalAmount} (Sumó ${pointsEarned} pts)` });
                    setPurchaseAmount('');
                } else {
                    setMessage({ type: 'error', text: result.message || 'Error al procesar.' });
                }
            }
        } catch (e) {
            setMessage({ type: 'error', text: 'Error de conexión.' });
        } finally {
            setProcessing(false);
        }
    };

    const handleRedeem = async (reward: LoyaltyReward) => {
        if (!foundClient) return;
        if (foundClient.points < reward.pointsRequired) {
            alert("Puntos insuficientes.");
            return;
        }
        if (!confirm(`¿Canjear "${reward.description}" por ${reward.pointsRequired} puntos?`)) return;

        setProcessing(true);
        const result = await redeemReward(scriptUrl, foundClient.id, reward.pointsRequired, reward.description);
        if (result.success) {
             setMessage({ type: 'success', text: `🎁 Canje exitoso: ${reward.description}` });
             setFoundClient({...foundClient, points: foundClient.points - reward.pointsRequired});
        } else {
             setMessage({ type: 'error', text: 'Error al canjear.' });
        }
        setProcessing(false);
    };

    return (
        <div className="bg-brand-card p-4 rounded-lg border border-gray-700 shadow-lg max-w-sm">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                🏪 Caja de Guerreros
            </h3>

            {/* SEARCH */}
            <div className="flex gap-2 mb-4">
                <div className="flex-grow">
                    <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        disabled={isGuestMode}
                        className={`w-full bg-gray-800 rounded p-2 text-white text-sm border ${isGuestMode ? 'border-gray-700 text-gray-500' : 'border-brand-primary'}`}
                        placeholder="Teléfono o Alias"
                    />
                </div>
                <button 
                    onClick={handleSearch} 
                    disabled={loadingSearch || isGuestMode}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 rounded disabled:bg-gray-700"
                >
                    {loadingSearch ? '...' : '🔍'}
                </button>
            </div>

            {/* GUEST TOGGLE */}
            <div className="mb-4 flex items-center gap-2">
                <input 
                    type="checkbox" 
                    id="guestMode" 
                    checked={isGuestMode} 
                    onChange={handleGuestModeToggle}
                    className="w-4 h-4 text-brand-primary rounded"
                />
                <label htmlFor="guestMode" className="text-white text-xs cursor-pointer">
                    Cliente de Paso (Sin Puntos)
                </label>
            </div>

            {isBirthday && (
                <div className="mb-4 p-2 bg-pink-600 text-white text-center font-bold rounded animate-pulse border-2 border-white">
                    🎂 ¡ES SU CUMPLEAÑOS! 🎂
                </div>
            )}

            {message && (
                <div className={`p-2 rounded mb-4 text-center text-xs font-bold ${message.type === 'success' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                    {message.text}
                </div>
            )}

            {/* ACTION AREA */}
            <div className={`p-3 rounded-lg border ${isGuestMode ? 'bg-gray-800 border-gray-600' : (foundClient ? 'bg-gray-800 border-brand-primary' : 'bg-gray-800/50 border-gray-700 opacity-50 pointer-events-none')}`}>
                <h4 className="text-sm font-bold text-white mb-2">
                    {isGuestMode ? 'Venta Anónima' : (foundClient ? foundClient.alias : 'Esperando...')}
                </h4>
                
                {foundClient && !isGuestMode && (
                    <div className="mb-2 text-xs text-gray-300 flex justify-between">
                        <span>{foundClient.points > 30000 ? 'ORO 🥇' : 'GUERRERO'}</span>
                        <span className="font-bold text-brand-primary">{foundClient.points} pts</span>
                    </div>
                )}

                <div className="flex gap-2 mb-2">
                    <input 
                        type="number" 
                        value={purchaseAmount}
                        onChange={(e) => setPurchaseAmount(e.target.value)}
                        className="flex-grow bg-gray-900 rounded p-2 text-white font-bold"
                        placeholder="$ Monto"
                    />
                    <button 
                        onClick={handleProcessPurchase}
                        disabled={processing}
                        className="bg-green-600 hover:bg-green-500 text-white font-bold px-3 rounded shadow disabled:bg-gray-600"
                    >
                        {processing ? '...' : 'Cobrar'}
                    </button>
                </div>
            </div>
            
            {/* REDEEM */}
            {foundClient && !isGuestMode && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                    <p className="text-xs text-gray-400 mb-2">Canjear:</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                        {rewards.map(reward => (
                            <button 
                                key={reward.id}
                                onClick={() => handleRedeem(reward)}
                                disabled={foundClient.points < reward.pointsRequired || processing}
                                className="w-full flex justify-between items-center p-1 rounded hover:bg-gray-700 text-xs text-left disabled:opacity-50"
                            >
                                <span className="text-gray-300 truncate w-2/3">{reward.description}</span>
                                <span className="text-purple-400 font-bold">{reward.pointsRequired}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default WarriorPOS;
