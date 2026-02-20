
import React, { useMemo, useState, useEffect } from 'react';
import { ClientProfile, LoyaltyProgram, LoyaltyReward } from '../../types';
import { calculateRPGStats, getEnergyColor } from '../../utils/rpgGameUtils';

interface WarriorProfileProps {
    currentUser: ClientProfile;
    program: LoyaltyProgram;
    onClose: () => void;
    onStartDuel: () => void;
    onApplyReward: (reward: LoyaltyReward) => void;
}

const WarriorProfile: React.FC<WarriorProfileProps> = ({ currentUser, program, onClose, onStartDuel, onApplyReward }) => {
    const stats = useMemo(() => calculateRPGStats(currentUser, program.tiers), [currentUser, program.tiers]);
    
    // Defensive Strategy State (Persisted locally for simulation)
    const [defenseStrategy, setDefenseStrategy] = useState<'turtle' | 'tiger'>(() => {
        return (localStorage.getItem('sm_rpg_def_strategy') as 'turtle' | 'tiger') || 'turtle';
    });

    const handleStrategyChange = (strategy: 'turtle' | 'tiger') => {
        setDefenseStrategy(strategy);
        localStorage.setItem('sm_rpg_def_strategy', strategy);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex justify-center items-center z-50 p-4 overflow-y-auto">
            <div className="bg-gray-900 w-full max-w-md rounded-xl border-2 border-brand-primary/50 shadow-[0_0_20px_rgba(245,158,11,0.3)] flex flex-col max-h-[90vh]">
                
                {/* HEADER */}
                <div className="p-4 border-b border-gray-700 flex justify-between items-start bg-gradient-to-b from-gray-800 to-gray-900 rounded-t-xl">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-black border-2 border-yellow-500 flex items-center justify-center text-4xl shadow-lg relative overflow-hidden">
                            {currentUser.avatar || '👤'}
                            <div className="absolute -bottom-2 -right-2 bg-brand-primary text-black text-xs font-bold px-2 py-1 rounded-full z-10">
                                LVL {stats.level}
                            </div>
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white uppercase tracking-wider">{currentUser.alias || currentUser.name}</h2>
                            <p className="text-xs text-yellow-500 font-bold">{currentUser.points} Puntos de Vida (HP)</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl">&times;</button>
                </div>

                <div className="flex-grow overflow-y-auto p-4 space-y-6">
                    
                    {/* BARRAS DE ESTADO */}
                    <div className="space-y-3">
                        {/* ENERGÍA */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-gray-300 mb-1">
                                <span>⚡ ENERGÍA (Estómago)</span>
                                <span>{stats.energy}%</span>
                            </div>
                            <div className="w-full h-4 bg-gray-800 rounded-full border border-gray-600 overflow-hidden relative">
                                <div 
                                    className={`h-full transition-all duration-1000 ${getEnergyColor(stats.energy)}`} 
                                    style={{ width: `${stats.energy}%` }}
                                ></div>
                                {stats.energy < 30 && (
                                    <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-black animate-pulse">
                                        ¡TIENES HAMBRE!
                                    </div>
                                )}
                            </div>
                            {stats.energy < 50 && (
                                <p className="text-[10px] text-red-400 mt-1 text-center">
                                    ⚠️ Tu defensa está baja. ¡Haz una compra para recargar!
                                </p>
                            )}
                        </div>

                        {/* ARMADURA */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-gray-300 mb-1">
                                <span>🛡️ ARMADURA (Fidelidad)</span>
                                <span>{stats.defenseBase} pts</span>
                            </div>
                            <div className="w-full h-3 bg-gray-800 rounded-full border border-gray-600 overflow-hidden">
                                <div className="h-full bg-blue-600" style={{ width: `${Math.min(100, stats.defenseBase)}%` }}></div>
                            </div>
                        </div>
                    </div>

                    {/* BUFF DEL DÍA */}
                    <div className="bg-gray-800/50 p-3 rounded-lg border border-dashed border-gray-600 flex items-center gap-3">
                        <div className="text-3xl filter drop-shadow-md">{stats.activeBuff?.icon}</div>
                        <div>
                            <p className="text-xs text-gray-400 uppercase font-bold">Efecto del Día</p>
                            <p className="text-sm font-bold text-white">{stats.activeBuff?.name}</p>
                            <p className="text-[10px] text-brand-primary">{stats.activeBuff?.description}</p>
                        </div>
                    </div>

                    {/* ESTRATEGIA DE GUARDIA (NUEVO V14) */}
                    <div>
                        <p className="text-xs font-bold text-gray-400 mb-2 uppercase text-center">Guardia Nocturna (Defensa Automática)</p>
                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                onClick={() => handleStrategyChange('turtle')}
                                className={`p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                                    defenseStrategy === 'turtle' 
                                    ? 'bg-green-900/40 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                                    : 'bg-gray-800 border-gray-700 opacity-60 hover:opacity-100'
                                }`}
                            >
                                <span className="text-2xl">🐢</span>
                                <span className="text-xs font-bold text-white">TORTUGA</span>
                                <span className="text-[8px] text-gray-400 leading-tight text-center">Prioriza Defensa<br/>Protege Puntos</span>
                            </button>

                            <button 
                                onClick={() => handleStrategyChange('tiger')}
                                className={`p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                                    defenseStrategy === 'tiger' 
                                    ? 'bg-orange-900/40 border-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.3)]' 
                                    : 'bg-gray-800 border-gray-700 opacity-60 hover:opacity-100'
                                }`}
                            >
                                <span className="text-2xl">🐅</span>
                                <span className="text-xs font-bold text-white">TIGRE</span>
                                <span className="text-[8px] text-gray-400 leading-tight text-center">Contraataque<br/>Arriesga Vida</span>
                            </button>
                        </div>
                    </div>

                    {/* EQUIPAMIENTO (DADOS) */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-black/30 p-3 rounded-lg text-center border border-gray-700">
                            <p className="text-xs text-gray-400 mb-1">Tu Dado de Ataque</p>
                            <p className="text-2xl font-black text-red-500">{stats.attackDice}</p>
                            <p className="text-[10px] text-gray-500">Sube de nivel para mejorar</p>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg text-center border border-gray-700">
                            <p className="text-xs text-gray-400 mb-1">Historial Combates</p>
                            <div className="flex justify-center gap-2 text-sm font-bold">
                                <span className="text-green-500">V: {currentUser.wins || 0}</span>
                                <span className="text-gray-500">|</span>
                                <span className="text-red-500">D: {currentUser.losses || 0}</span>
                            </div>
                        </div>
                    </div>

                    {/* BOTÓN DE ACCIÓN */}
                    <button 
                        onClick={onStartDuel}
                        className="w-full bg-gradient-to-r from-red-900 to-red-700 hover:from-red-800 hover:to-red-600 text-white font-black py-4 rounded-xl shadow-lg border-b-4 border-red-950 active:border-b-0 active:translate-y-1 transition-all flex flex-col items-center group"
                    >
                        <span className="text-lg flex items-center gap-2">
                            ⚔️ ENTRAR A LA ARENA
                        </span>
                        <span className="text-[10px] font-normal text-red-200 group-hover:text-white">
                            {stats.energy < 30 ? 'Cuidado: Estás débil para pelear' : '¡Estás listo para la batalla!'}
                        </span>
                    </button>

                    {/* RECOMPENSAS (LEGACY) */}
                    <div className="pt-4 border-t border-gray-700">
                        <p className="text-xs font-bold text-gray-400 mb-3 text-center">TESOROS DESBLOQUEABLES</p>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                            {program.rewards.map(reward => (
                                <div key={reward.id} className="flex justify-between items-center bg-gray-800 p-2 rounded border border-gray-700">
                                    <span className="text-xs text-gray-300 truncate w-2/3">{reward.description}</span>
                                    {currentUser.points >= reward.pointsRequired ? (
                                        <button onClick={() => onApplyReward(reward)} className="bg-brand-primary text-black text-[10px] font-bold px-2 py-1 rounded">Canjear</button>
                                    ) : (
                                        <span className="text-xs text-gray-600 font-bold">{reward.pointsRequired} pts</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default WarriorProfile;