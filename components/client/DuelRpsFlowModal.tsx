
import React, { useState, useEffect, useRef } from 'react';
import { ClientProfile, Duel, RpsMove } from '../../types';
import { findAndResolveRpsDuel, getDuelStatus, cancelRpsDuel } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

interface DuelRpsFlowModalProps {
    scriptUrl: string;
    currentUser: ClientProfile;
    onClose: () => void;
    onDuelComplete: (duel: Duel) => void;
    initialBet?: number;
}

const MOVE_ICONS: { [key in RpsMove]: string } = { rock: '✊', paper: '✋', scissors: '✌️' };

const DuelRpsFlowModal: React.FC<DuelRpsFlowModalProps> = ({ scriptUrl, currentUser, onClose, onDuelComplete, initialBet }) => {
    const [step, setStep] = useState<'setup' | 'waiting' | 'result'>('setup');
    const [points, setPoints] = useState(initialBet ? initialBet.toString() : '');
    const [moves, setMoves] = useState<RpsMove[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [duel, setDuel] = useState<Duel | null>(null);
    
    const [showLeavePendingOption, setShowLeavePendingOption] = useState(false);

    const pollIntervalRef = useRef<number | null>(null);

    const handleMoveSelect = (move: RpsMove) => {
        if (moves.length < 3) {
            setMoves([...moves, move]);
        }
    };

    const handleClearMoves = () => setMoves([]);

    const startPolling = (duelId: string) => {
        // Show "Leave Pending" option after 5 seconds
        setTimeout(() => setShowLeavePendingOption(true), 5000);

        pollIntervalRef.current = window.setInterval(async () => {
            const result = await getDuelStatus(scriptUrl, duelId);
            if (result.success && result.duel?.status === 'resolved') {
                setDuel(result.duel);
                setStep('result');
                clearInterval(pollIntervalRef.current!);
            }
        }, 5000); // Poll every 5 seconds
    };
    
    useEffect(() => {
        // Cleanup on unmount
        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
            }
        };
    }, []);

    const handleStartDuel = async () => {
        const pointsToBet = parseInt(points, 10);
        if (isNaN(pointsToBet) || pointsToBet <= 0 || moves.length !== 3) {
            setError('Apuesta un monto válido y elige tus 3 jugadas.');
            return;
        }
        if (pointsToBet > currentUser.points) {
            setError('No tienes suficientes puntos para esa apuesta.');
            return;
        }

        setIsLoading(true);
        setError('');

        const result = await findAndResolveRpsDuel(scriptUrl, currentUser, pointsToBet, moves as [RpsMove, RpsMove, RpsMove]);

        if (result.success && result.duel) {
            setDuel(result.duel);
            if (result.duel.status === 'resolved') {
                setStep('result');
            } else {
                setStep('waiting');
                startPolling(result.duel.id);
            }
        } else {
            setError(result.message || 'Error al iniciar el duelo.');
        }
        setIsLoading(false);
    };

    const handleCancelDuel = async () => {
        if (duel) {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            // Actually cancel and refund
            await cancelRpsDuel(scriptUrl, duel.id, currentUser.id);
            onClose();
        }
    };
    
    const handleLeavePending = () => {
        if (duel) {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            // Just close the modal, leave the duel active in the sheet
            alert("¡Desafío publicado! Te notificaremos (y verás el cambio en tu saldo) cuando alguien acepte.");
            onClose();
        }
    };
    
    const handleCloseAndNotify = () => {
        if (duel?.status === 'resolved') {
            onDuelComplete(duel);
        }
        onClose();
    };
    
    const getRoundResultText = (result: 'challenger' | 'opponent' | 'tie', isChallenger: boolean) => {
        if (result === 'tie') return { text: 'EMPATE', color: 'text-gray-400' };
        if ((result === 'challenger' && isChallenger) || (result === 'opponent' && !isChallenger)) {
            return { text: 'GANASTE', color: 'text-green-400' };
        }
        return { text: 'PERDISTE', color: 'text-red-500' };
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
            <div className="bg-brand-card rounded-lg p-6 w-full max-w-md border border-red-500/50 shadow-2xl relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl">&times;</button>
                <h2 className="text-2xl font-bold text-center text-red-500 mb-4">⚔️ Duelo V8 ⚔️</h2>
                
                {error && <p className="text-red-400 text-center text-sm bg-red-900/50 p-2 rounded mb-4">{error}</p>}
                
                {step === 'setup' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm text-gray-300">Puntos a Apostar</label>
                            <input type="number" value={points} onChange={e => setPoints(e.target.value)} className="w-full bg-gray-800 rounded p-2 text-white text-center" placeholder={`Máx: ${currentUser.points}`} />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-300">Elige tus 3 jugadas (en orden)</label>
                            <div className="flex justify-center items-center gap-4 my-2 p-3 bg-gray-900 rounded-lg min-h-[60px]">
                                {moves.map((move, i) => <span key={i} className="text-4xl">{MOVE_ICONS[move]}</span>)}
                                {moves.length < 3 && <div className="w-8 h-8 rounded-full bg-gray-700 animate-pulse"></div>}
                            </div>
                            <div className="flex justify-center gap-4">
                                <button onClick={() => handleMoveSelect('rock')} disabled={moves.length >= 3} className="text-4xl p-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-50">✊</button>
                                <button onClick={() => handleMoveSelect('paper')} disabled={moves.length >= 3} className="text-4xl p-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-50">✋</button>
                                <button onClick={() => handleMoveSelect('scissors')} disabled={moves.length >= 3} className="text-4xl p-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-50">✌️</button>
                                <button onClick={handleClearMoves} className="text-sm p-2 rounded-lg bg-red-800 hover:bg-red-700">Limpiar</button>
                            </div>
                        </div>
                        <button onClick={handleStartDuel} disabled={isLoading} className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-500 disabled:opacity-50">
                            {isLoading ? <LoadingSpinner size="sm" /> : 'Buscar Oponente'}
                        </button>
                    </div>
                )}
                
                {step === 'waiting' && (
                    <div className="text-center">
                        <LoadingSpinner />
                        <p className="mt-4 text-lg text-gray-300">Buscando un oponente digno...</p>
                        <p className="text-sm text-gray-500">Apostando {duel?.points} puntos.</p>
                        
                        <div className="flex flex-col gap-3 mt-6">
                            {showLeavePendingOption && (
                                <button onClick={handleLeavePending} className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-lg shadow-lg animate-fadeIn">
                                    Dejar Desafío Publicado
                                </button>
                            )}
                            
                            <button onClick={handleCancelDuel} className="bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm font-bold py-2 px-4 rounded-lg border border-gray-600">
                                Cancelar y Reembolsar
                            </button>
                        </div>
                        {showLeavePendingOption && <p className="text-xs text-gray-400 mt-2">Puedes dejar el desafío activo. Cuando alguien acepte, verás el resultado.</p>}
                    </div>
                )}
                
                {step === 'result' && duel && (
                    <div className="text-center">
                        {duel.winnerId === currentUser.id ? (
                            <h3 className="text-3xl font-extrabold text-green-400">¡VICTORIA!</h3>
                        ) : duel.winnerId === 'tie' ? (
                            <h3 className="text-3xl font-extrabold text-yellow-400">EMPATE</h3>
                        ) : (
                            <h3 className="text-3xl font-extrabold text-red-500">DERROTA</h3>
                        )}
                         <p className="text-gray-300 mt-2">
                             {duel.winnerId === currentUser.id ? `Has ganado ${duel.points} puntos.` :
                              duel.winnerId === 'tie' ? 'Los puntos han sido devueltos.' :
                              `Has perdido ${duel.points} puntos.`
                             }
                        </p>
                        <div className="space-y-2 my-4 text-left bg-gray-900/50 p-3 rounded-lg">
                           {duel.roundResults?.map((result, i) => {
                               const isChallenger = currentUser.id === duel.challengerId;
                               // SAFETY CHECK: Use optional chaining or fallback
                               const myMove = isChallenger ? duel.challengerMoves?.[i] : duel.opponentMoves?.[i];
                               const opponentMove = isChallenger ? duel.opponentMoves?.[i] : duel.challengerMoves?.[i];
                               
                               if (!myMove || !opponentMove) return null;

                               const roundResult = getRoundResultText(result, isChallenger);
                               return (
                                   <div key={i} className="flex justify-between items-center text-sm border-b border-gray-700 pb-1">
                                       <span>Ronda {i+1}: Tú {MOVE_ICONS[myMove]} vs {MOVE_ICONS[opponentMove]} Oponente</span>
                                       <span className={`font-bold ${roundResult.color}`}>{roundResult.text}</span>
                                   </div>
                               )
                           })}
                        </div>
                        <button onClick={handleCloseAndNotify} className="w-full mt-4 bg-brand-primary text-brand-dark font-bold py-3 rounded-lg hover:bg-brand-secondary">
                            Cerrar
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DuelRpsFlowModal;
