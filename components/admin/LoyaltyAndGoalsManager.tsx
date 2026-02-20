
import React, { useState } from 'react';
import { BusinessInfo, LoyaltyReward } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface LoyaltyAndGoalsManagerProps {
    business: BusinessInfo;
    onUpdateBusiness: (data: Partial<BusinessInfo>) => void;
    onSaveToCloud: () => void;
    isSaving: boolean;
}

const LoyaltyAndGoalsManager: React.FC<LoyaltyAndGoalsManagerProps> = ({ business, onUpdateBusiness, onSaveToCloud, isSaving }) => {
    
    // --- ESTADOS LOCALES PARA EDICIÓN ---
    const [newReward, setNewReward] = useState<Partial<LoyaltyReward>>({
        description: '',
        pointsRequired: 500,
        type: 'discount',
        value: 0
    });

    // --- MANEJADORES DE OBJETIVOS FINANCIEROS ---
    const updateFinancialGoals = (field: 'daily' | 'monthly' | 'yearly', value: number) => {
        const currentGoals = business.financialGoals || { daily: 0, monthly: 0, yearly: 0 };
        onUpdateBusiness({
            financialGoals: { ...currentGoals, [field]: value }
        });
    };

    // --- MANEJADORES DE PROGRAMA DE LEALTAD ---
    const toggleLoyalty = (enabled: boolean) => {
        onUpdateBusiness({
            loyaltyProgram: { ...business.loyaltyProgram, isEnabled: enabled }
        });
    };

    const updateEarningRule = (field: 'moneySpent' | 'pointsEarned', value: number) => {
        onUpdateBusiness({
            loyaltyProgram: {
                ...business.loyaltyProgram,
                earningRule: { ...business.loyaltyProgram.earningRule, [field]: value }
            }
        });
    };

    const updateTier = (field: string, value: number) => {
        if (!business.loyaltyProgram.tiers) return;
        onUpdateBusiness({
            loyaltyProgram: {
                ...business.loyaltyProgram,
                tiers: { ...business.loyaltyProgram.tiers, [field]: value }
            }
        });
    };

    // --- MANEJADORES DE PREMIOS ---
    const addReward = () => {
        if (!newReward.description || !newReward.pointsRequired) return alert("Completa la descripción y puntos.");
        
        const reward: LoyaltyReward = {
            id: Date.now().toString(),
            description: newReward.description,
            pointsRequired: Number(newReward.pointsRequired),
            type: newReward.type as 'discount' | 'free_product',
            value: newReward.type === 'discount' ? Number(newReward.value) : String(newReward.value)
        };

        const currentRewards = business.loyaltyProgram.rewards || [];
        onUpdateBusiness({
            loyaltyProgram: {
                ...business.loyaltyProgram,
                rewards: [...currentRewards, reward].sort((a, b) => a.pointsRequired - b.pointsRequired)
            }
        });

        setNewReward({ description: '', pointsRequired: 500, type: 'discount', value: 0 });
    };

    const deleteReward = (id: string) => {
        const currentRewards = business.loyaltyProgram.rewards || [];
        onUpdateBusiness({
            loyaltyProgram: {
                ...business.loyaltyProgram,
                rewards: currentRewards.filter(r => r.id !== id)
            }
        });
    };

    return (
        <div className="space-y-8 animate-fadeIn pb-20">
            
            {/* 1. OBJETIVOS FINANCIEROS */}
            <section className="bg-gray-800 p-6 rounded-xl border border-green-700/50 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                    <span className="text-3xl">🎯</span>
                    <div>
                        <h3 className="text-xl font-bold text-white">Objetivos de Venta</h3>
                        <p className="text-xs text-gray-400">Define tus metas para visualizar el progreso en Finanzas.</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                        <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">Meta Diaria ($)</label>
                        <input 
                            type="number" 
                            value={business.financialGoals?.daily || ''} 
                            onChange={(e) => updateFinancialGoals('daily', parseFloat(e.target.value))} 
                            className="w-full bg-transparent text-2xl font-bold text-green-400 focus:outline-none placeholder-gray-700" 
                            placeholder="0"
                        />
                    </div>
                    <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                        <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">Meta Mensual ($)</label>
                        <input 
                            type="number" 
                            value={business.financialGoals?.monthly || ''} 
                            onChange={(e) => updateFinancialGoals('monthly', parseFloat(e.target.value))} 
                            className="w-full bg-transparent text-2xl font-bold text-yellow-400 focus:outline-none placeholder-gray-700" 
                            placeholder="0"
                        />
                    </div>
                    <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
                        <label className="block text-xs font-bold text-gray-400 mb-1 uppercase">Meta Anual ($)</label>
                        <input 
                            type="number" 
                            value={business.financialGoals?.yearly || ''} 
                            onChange={(e) => updateFinancialGoals('yearly', parseFloat(e.target.value))} 
                            className="w-full bg-transparent text-2xl font-bold text-blue-400 focus:outline-none placeholder-gray-700" 
                            placeholder="0"
                        />
                    </div>
                </div>
            </section>

            {/* 2. PROGRAMA DE LEALTAD (PUNTOS) */}
            <section className="bg-gray-800 p-6 rounded-xl border border-yellow-600/50 shadow-lg">
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">👑</span>
                        <div>
                            <h3 className="text-xl font-bold text-white">Programa de Lealtad</h3>
                            <p className="text-xs text-gray-400">Recompensa a tus clientes fieles.</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={business.loyaltyProgram.isEnabled} onChange={(e) => toggleLoyalty(e.target.checked)} />
                        <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500"></div>
                    </label>
                </div>

                {business.loyaltyProgram.isEnabled && (
                    <div className="space-y-6 animate-fadeIn">
                        
                        {/* REGLA DE PUNTOS */}
                        <div className="bg-gray-900 p-4 rounded-lg flex items-center justify-center gap-4 border border-gray-700">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-300">Por cada</span>
                                <span className="text-green-400 font-bold">$</span>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.earningRule.moneySpent} 
                                    onChange={(e) => updateEarningRule('moneySpent', parseFloat(e.target.value))}
                                    className="w-16 bg-gray-800 border border-gray-600 rounded p-1 text-center text-white font-bold"
                                />
                            </div>
                            <span className="text-gray-500">➡</span>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.earningRule.pointsEarned} 
                                    onChange={(e) => updateEarningRule('pointsEarned', parseFloat(e.target.value))}
                                    className="w-16 bg-gray-800 border border-gray-600 rounded p-1 text-center text-white font-bold"
                                />
                                <span className="text-yellow-400 font-bold">Puntos</span>
                            </div>
                        </div>

                        {/* NIVELES */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-3 bg-gray-900/50 rounded border border-orange-800">
                                <h4 className="text-orange-400 font-bold text-sm mb-2">🥉 Nivel Bronce</h4>
                                <label className="block text-[10px] text-gray-500">Puntos para alcanzar</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.bronzeThreshold || 0}
                                    onChange={(e) => updateTier('bronzeThreshold', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm mb-2"
                                />
                                <label className="block text-[10px] text-gray-500">% Descuento Fijo</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.bronzeDiscountPercentage || 0}
                                    onChange={(e) => updateTier('bronzeDiscountPercentage', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm"
                                />
                            </div>
                            <div className="p-3 bg-gray-900/50 rounded border border-gray-500">
                                <h4 className="text-gray-300 font-bold text-sm mb-2">🥈 Nivel Plata</h4>
                                <label className="block text-[10px] text-gray-500">Puntos para alcanzar</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.silverThreshold || 0}
                                    onChange={(e) => updateTier('silverThreshold', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm mb-2"
                                />
                                <label className="block text-[10px] text-gray-500">% Descuento Fijo</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.silverDiscountPercentage || 0}
                                    onChange={(e) => updateTier('silverDiscountPercentage', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm"
                                />
                            </div>
                            <div className="p-3 bg-gray-900/50 rounded border border-yellow-500">
                                <h4 className="text-yellow-400 font-bold text-sm mb-2">🥇 Nivel Oro</h4>
                                <label className="block text-[10px] text-gray-500">Puntos para alcanzar</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.goldThreshold || 0}
                                    onChange={(e) => updateTier('goldThreshold', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm mb-2"
                                />
                                <label className="block text-[10px] text-gray-500">% Descuento Fijo</label>
                                <input 
                                    type="number" 
                                    value={business.loyaltyProgram.tiers?.goldDiscountPercentage || 0}
                                    onChange={(e) => updateTier('goldDiscountPercentage', parseFloat(e.target.value))}
                                    className="w-full bg-gray-800 rounded p-1 text-white text-sm"
                                />
                            </div>
                        </div>

                    </div>
                )}
            </section>

            {/* 3. PREMIOS CANJEABLES */}
            {business.loyaltyProgram.isEnabled && (
                <section className="bg-gray-800 p-6 rounded-xl border border-purple-600/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                        <span className="text-3xl">🎁</span>
                        <div>
                            <h3 className="text-xl font-bold text-white">Catálogo de Premios</h3>
                            <p className="text-xs text-gray-400">¿Qué pueden canjear tus clientes con sus puntos?</p>
                        </div>
                    </div>

                    {/* FORMULARIO NUEVO PREMIO */}
                    <div className="bg-gray-900 p-4 rounded-lg mb-6 border border-gray-700">
                        <h4 className="text-sm font-bold text-white mb-3">Nuevo Premio</h4>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div className="md:col-span-2">
                                <input 
                                    type="text" 
                                    value={newReward.description} 
                                    onChange={(e) => setNewReward({...newReward, description: e.target.value})} 
                                    placeholder="Descripción (ej: Gaseosa Gratis)" 
                                    className="w-full bg-gray-800 rounded p-2 text-white text-sm border border-gray-600"
                                />
                            </div>
                            <div>
                                <input 
                                    type="number" 
                                    value={newReward.pointsRequired} 
                                    onChange={(e) => setNewReward({...newReward, pointsRequired: parseFloat(e.target.value)})} 
                                    placeholder="Costo Puntos" 
                                    className="w-full bg-gray-800 rounded p-2 text-white text-sm border border-gray-600 text-center"
                                />
                            </div>
                            <div>
                                <select 
                                    value={newReward.type} 
                                    onChange={(e) => setNewReward({...newReward, type: e.target.value as any})} 
                                    className="w-full bg-gray-800 rounded p-2 text-white text-sm border border-gray-600"
                                >
                                    <option value="discount">Descuento ($)</option>
                                    <option value="free_product">Prod. Gratis (ID)</option>
                                </select>
                            </div>
                        </div>
                        <div className="mt-3 flex justify-between items-center">
                            <div className="text-xs text-gray-500">
                                {newReward.type === 'discount' ? 'Valor: Monto en $' : 'Valor: ID del Producto (Ver catálogo)'}
                                <input 
                                    type={newReward.type === 'discount' ? 'number' : 'text'} 
                                    value={newReward.value} 
                                    onChange={(e) => setNewReward({...newReward, value: e.target.value})} 
                                    className="ml-2 w-20 bg-gray-800 rounded p-1 text-white text-xs border border-gray-600"
                                    placeholder="Valor"
                                />
                            </div>
                            <button onClick={addReward} className="bg-green-600 hover:bg-green-500 text-white font-bold py-1.5 px-4 rounded text-sm transition-colors">
                                + Agregar Premio
                            </button>
                        </div>
                    </div>

                    {/* LISTA DE PREMIOS */}
                    <div className="space-y-2">
                        {business.loyaltyProgram.rewards.map(reward => (
                            <div key={reward.id} className="flex justify-between items-center bg-gray-900/50 p-3 rounded border border-gray-700 hover:border-purple-500 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="bg-purple-900/30 text-purple-400 font-bold p-2 rounded text-xs min-w-[50px] text-center">
                                        {reward.pointsRequired} pts
                                    </div>
                                    <div>
                                        <p className="font-bold text-white text-sm">{reward.description}</p>
                                        <p className="text-[10px] text-gray-500">{reward.type === 'discount' ? `Descuento $${reward.value}` : `Producto ID: ${reward.value}`}</p>
                                    </div>
                                </div>
                                <button onClick={() => deleteReward(reward.id)} className="text-red-500 hover:text-red-400 p-2">
                                    🗑️
                                </button>
                            </div>
                        ))}
                        {business.loyaltyProgram.rewards.length === 0 && (
                            <p className="text-center text-gray-500 text-sm py-4">No hay premios configurados.</p>
                        )}
                    </div>
                </section>
            )}

            <button 
                onClick={onSaveToCloud} 
                disabled={isSaving}
                className="w-full bg-brand-primary hover:bg-brand-secondary text-brand-dark font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transform active:scale-95 transition-all text-lg"
            >
                {isSaving ? <LoadingSpinner size="sm"/> : '💾 GUARDAR CAMBIOS EN NUBE'}
            </button>
        </div>
    );
};

export default LoyaltyAndGoalsManager;
