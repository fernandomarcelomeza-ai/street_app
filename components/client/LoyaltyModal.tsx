
import React from 'react';
import { LoyaltyProgram, LoyaltyReward, ClientProfile } from '../../types';

interface LoyaltyModalProps {
    onClose: () => void;
    program: LoyaltyProgram;
    currentProfile: ClientProfile | null;
    onApplyReward: (reward: LoyaltyReward) => void;
    onLoginClick?: () => void; // New prop for login redirection
}

const LoyaltyModal: React.FC<LoyaltyModalProps> = ({ onClose, program, currentProfile, onApplyReward, onLoginClick }) => {
    const currentPoints = currentProfile?.points || 0;
    const sortedRewards = [...program.rewards].sort((a, b) => a.pointsRequired - b.pointsRequired);

    return (
        <div className="fixed inset-0 bg-brand-dark/95 flex justify-center items-center z-50 p-4 backdrop-blur-md">
            <div className="bg-brand-card rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col border border-gray-700 shadow-2xl overflow-hidden">
                
                <div className="bg-gradient-to-r from-gray-900 to-brand-card p-6 border-b border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-black text-white uppercase tracking-tighter leading-none">Club de Socios</h2>
                        <p className="text-brand-primary text-xs font-bold mt-1 uppercase tracking-widest">Beneficios Exclusivos</p>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white text-3xl font-light">&times;</button>
                </div>

                <div className="bg-brand-primary/10 p-6 text-center border-b border-gray-800">
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Tu Saldo Disponible</p>
                    <p className="text-6xl font-black text-white tracking-tighter">{currentPoints} <span className="text-lg text-brand-primary">pts</span></p>
                </div>

                {!currentProfile ? (
                    <div className="text-center p-10 flex-grow flex flex-col justify-center items-center">
                        <div className="text-5xl mb-4">⭐</div>
                        <p className="font-black text-white text-xl uppercase tracking-tighter">¡Únete al Club!</p>
                        <p className="text-gray-400 mt-2 text-sm max-w-xs mx-auto">Regístrate gratis para acumular puntos con cada compra y canjearlos por premios.</p>
                        
                        <button 
                            onClick={() => {
                                if (onLoginClick) onLoginClick();
                            }}
                            className="mt-8 bg-brand-primary text-white font-black py-4 px-10 rounded-xl shadow-lg transform active:scale-95 transition-all uppercase tracking-wide w-full"
                        >
                            QUIERO SER SOCIO / INGRESAR
                        </button>
                    </div>
                ) : (
                    <div className="overflow-y-auto flex-grow p-6 space-y-4 no-scrollbar">
                        <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2">Premios a Desbloquear</h4>
                        {sortedRewards.map(reward => {
                            const isUnlocked = currentPoints >= reward.pointsRequired;
                            const progress = Math.min(100, (currentPoints / reward.pointsRequired) * 100);
                            
                            return (
                                <div key={reward.id} className={`p-4 rounded-xl border transition-all duration-500 ${isUnlocked ? 'bg-gray-800 border-brand-primary/50 shadow-lg' : 'bg-gray-900 border-gray-800 opacity-60'}`}>
                                    <div className="flex justify-between items-start mb-3">
                                        <h3 className={`font-black text-lg uppercase tracking-tight ${isUnlocked ? 'text-white' : 'text-gray-500'}`}>{reward.description}</h3>
                                        <span className="text-2xl">{isUnlocked ? '🎁' : '🔒'}</span>
                                    </div>
                                    <div className="w-full bg-gray-950 rounded-full h-1.5 mb-2 overflow-hidden">
                                        <div className={`h-full transition-all duration-1000 ${isUnlocked ? 'bg-brand-primary' : 'bg-gray-700'}`} style={{ width: `${progress}%` }}></div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{currentPoints} / {reward.pointsRequired} pts</span>
                                        {isUnlocked && (
                                            <button onClick={() => onApplyReward(reward)} className="bg-green-600 text-white font-black text-[10px] px-4 py-2 rounded-full shadow-md transform active:scale-95 transition-all uppercase tracking-widest">Canjear YA</button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default LoyaltyModal;
