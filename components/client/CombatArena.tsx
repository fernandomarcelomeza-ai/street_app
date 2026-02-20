
import React, { useState, useEffect, useRef } from 'react';
import { ClientProfile } from '../../types';
import { calculateRPGStats } from '../../utils/rpgGameUtils';

interface CombatArenaProps {
    currentUser: ClientProfile;
    onClose: () => void;
    onConfirmStrategy: (attack: number, defense: number, magic: number) => void;
}

const CHARACTERS = [
    { id: 'knight', name: 'Caballero', icon: '🛡️', color: 'text-blue-400', bg: 'bg-blue-900/30', border: 'border-blue-500' },
    { id: 'ninja', name: 'Ninja', icon: '🥷', color: 'text-red-400', bg: 'bg-red-900/30', border: 'border-red-500' },
    { id: 'mage', name: 'Hechicero', icon: '🧙', color: 'text-purple-400', bg: 'bg-purple-900/30', border: 'border-purple-500' },
    { id: 'cyborg', name: 'Cyborg', icon: '🤖', color: 'text-yellow-400', bg: 'bg-yellow-900/30', border: 'border-yellow-500' },
];

const CombatArena: React.FC<CombatArenaProps> = ({ currentUser, onClose, onConfirmStrategy }) => {
    const stats = calculateRPGStats(currentUser);
    
    const [step, setStep] = useState<'char_select' | 'strategy' | 'simulation'>('char_select');
    const [selectedChar, setSelectedChar] = useState(CHARACTERS[0]);

    const TOTAL_POINTS = 3;
    const [attack, setAttack] = useState(1);
    const [defense, setDefense] = useState(1);
    const magic = TOTAL_POINTS - (attack + defense);

    // SIMULATION STATE
    const [simStage, setSimStage] = useState<'rolling' | 'impact' | 'result'>('rolling');
    const [simLog, setSimLog] = useState<string[]>([]);
    const [myRoll, setMyRoll] = useState<number | null>(null);
    const [enemyDefenseValue, setEnemyDefenseValue] = useState<number | null>(null);
    const [shake, setShake] = useState(false);
    const [playerShake, setPlayerShake] = useState(false);
    
    // ASYNC ENEMY STATE
    const [enemyStrategy, setEnemyStrategy] = useState<'turtle' | 'tiger'>('turtle');
    
    // DYNAMIC ROUND LOGIC
    const [currentRound, setCurrentRound] = useState(1);
    const [totalRounds, setTotalRounds] = useState(3); // Set by D6
    
    const [enemyMaxHp] = useState(50); 
    const [enemyCurrentHp, setEnemyCurrentHp] = useState(50);
    
    // Player HP only for visual feedback of counter-attacks in simulation
    const [playerMaxHp] = useState(50);
    const [playerCurrentHp, setPlayerCurrentHp] = useState(50);

    const [damageDealtLastHit, setDamageDealtLastHit] = useState(0); // Positive = Dmg to Enemy, Negative = Dmg to Player
    const [winner, setWinner] = useState<'ko' | 'decision' | 'draw' | 'loss' | null>(null);

    useEffect(() => {
        const saved = localStorage.getItem('sm_rpg_character');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                const found = CHARACTERS.find(c => c.id === parsed.id);
                if (found) {
                    setSelectedChar(found);
                    setStep('strategy'); 
                }
            } catch (e) {}
        }
    }, []);

    const handleCharSelect = (char: typeof CHARACTERS[0]) => {
        setSelectedChar(char);
        localStorage.setItem('sm_rpg_character', JSON.stringify(char));
        setStep('strategy');
    };

    const handleChangeChar = () => {
        setStep('char_select');
    }

    const handleSliderChange = (type: 'atk' | 'def', val: number) => {
        if (type === 'atk') {
            if (val < 0 || val > 3) return;
            setAttack(val);
            if (val + defense > 3) setDefense(3 - val);
        } else {
            if (val < 0 || val > 3) return;
            setDefense(val);
            if (attack + val > 3) setAttack(3 - val);
        }
    };

    const triggerVibration = (pattern: number | number[]) => {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    };

    const executeRound = (round: number, maxRounds: number, currentEnemyHp: number, currentPlayerHp: number, strat: 'turtle' | 'tiger') => {
        setCurrentRound(round);
        setSimStage('rolling');
        setDamageDealtLastHit(0);
        setMyRoll(null);
        setEnemyDefenseValue(null);
        
        if(round > 1) setSimLog(prev => [...prev, `--- RONDA ${round} / ${maxRounds} ---`]);

        // 1. ROLLING PHASE (1.2s)
        triggerVibration([20, 50, 20]);

        setTimeout(() => {
            // V14: ALWAYS D20
            
            // Player Rolls: D20 + Attack Bonus (Strength)
            const d20Roll = Math.floor(Math.random() * 20) + 1;
            const playerBase = d20Roll + stats.attackBonus;
            // Multiplier based on energy allocation (1 die = 1x, 2 dice = 1.5x approx sim)
            // Simulating the strategy: More dice = more chances or better focus. 
            // For simplicity in V14 simulation: We add +5 per extra Attack Die allocated.
            const strategyBonus = (attack - 1) * 5; 
            const playerTotal = playerBase + Math.max(0, strategyBonus);
            
            // Enemy Defense (Simulated)
            // Base Defense (from hypothetical level) + Strategy
            let enemyBaseDef = 10; // Average base
            if (strat === 'turtle') {
                enemyBaseDef = 18; // High defense
            } else {
                enemyBaseDef = 8; // Low defense
            }
            // Random variation (D20 equivalent)
            const enemyRoll = Math.floor(Math.random() * 20) + 1;
            const enemyTotal = enemyBaseDef + enemyRoll;

            setMyRoll(playerTotal);
            setEnemyDefenseValue(enemyTotal);
            
            // 2. IMPACT PHASE (CLASH SYSTEM)
            setTimeout(() => {
                setSimStage('impact');
                
                // CLASH LOGIC: Difference determines outcome
                const clashDiff = playerTotal - enemyTotal;
                setDamageDealtLastHit(clashDiff); 
                
                let nextEnemyHp = currentEnemyHp;
                let nextPlayerHp = currentPlayerHp;

                if (clashDiff > 0) {
                    // PLAYER WINS CLASH
                    const dmg = clashDiff;
                    setShake(true);
                    triggerVibration([100, 50, 100]);
                    nextEnemyHp = Math.max(0, currentEnemyHp - dmg);
                    setEnemyCurrentHp(nextEnemyHp);
                    setSimLog(prev => [...prev, `⚔️ ¡Impacto! (D20: ${d20Roll}+${stats.attackBonus}) vs ${enemyTotal} => -${dmg} HP`]);
                    setTimeout(() => setShake(false), 500);
                } else if (clashDiff < 0) {
                    // ENEMY WINS CLASH (COUNTER ATTACK - STUN)
                    // V14 Modified: Guard Break / Stun instead of massive damage
                    const stunDmg = 5; // Small chip damage on counter
                    setPlayerShake(true);
                    triggerVibration([50, 100, 50]);
                    nextPlayerHp = Math.max(0, currentPlayerHp - stunDmg);
                    setPlayerCurrentHp(nextPlayerHp);
                    setSimLog(prev => [...prev, `🛡️ ¡Bloqueo! Tu guardia se rompió. -${stunDmg} HP.`]);
                    setTimeout(() => setPlayerShake(false), 500);
                } else {
                    // TIE
                    setSimLog(prev => [...prev, `😐 Choque de fuerzas igualado.`]);
                }

                // Check for KO (Theft Complete)
                if (nextEnemyHp <= 0) {
                    setTimeout(() => {
                        setWinner('ko');
                        setSimStage('result');
                        triggerVibration([200, 100, 200, 100, 500]);
                    }, 1500);
                    return;
                }
                
                // Check for Player KO (Failed Raid)
                if (nextPlayerHp <= 0) {
                    setTimeout(() => {
                        setWinner('loss');
                        setSimStage('result');
                        triggerVibration([500, 500]);
                    }, 1500);
                    return;
                }

                // 3. NEXT ROUND OR FINISH
                setTimeout(() => {
                    if (round < maxRounds) {
                        executeRound(round + 1, maxRounds, nextEnemyHp, nextPlayerHp, strat);
                    } else {
                        // End of Battle Decision
                        const damageDealt = 50 - nextEnemyHp;
                        const damageTaken = 50 - nextPlayerHp;
                        
                        if (damageDealt > damageTaken) {
                            setWinner('decision'); // Partial Theft
                        } else if (damageTaken > damageDealt) {
                            setWinner('loss'); // You lost more than you took
                        } else {
                            setWinner('draw'); // Nothing happened
                        }
                        setSimStage('result');
                    }
                }, 1500);

            }, 600);

        }, 1000);
    };

    const runSimulation = () => {
        const randomStrat = Math.random() > 0.5 ? 'turtle' : 'tiger';
        setEnemyStrategy(randomStrat);
        setStep('simulation');
        setEnemyCurrentHp(50);
        setPlayerCurrentHp(50);
        setWinner(null);
        
        // ROLL DURATION DIE (D6)
        const duration = Math.floor(Math.random() * 6) + 1;
        setTotalRounds(duration);
        
        setSimLog([`🎲 Dado de Tiempo: ¡${duration} RONDAS!`, `Estrategia Rival: ${randomStrat === 'turtle' ? 'TORTUGA' : 'TIGRE'}`]);

        // Start Round 1
        setTimeout(() => executeRound(1, duration, 50, 50, randomStrat), 1000);
    };

    const handleFinishSim = () => {
        onConfirmStrategy(attack, defense, magic);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-95 flex justify-center items-center z-50 p-4">
            <div className="w-full max-w-md relative">
                
                {/* ANIMATED BACKGROUND */}
                <div className={`absolute inset-0 bg-gradient-to-br from-gray-900 via-purple-900/20 to-black rounded-xl transition-all duration-500 ${simStage === 'impact' ? (damageDealtLastHit > 0 ? 'bg-green-900/20' : damageDealtLastHit < 0 ? 'bg-red-900/20' : '') : ''}`}></div>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30"></div>

                <div className={`relative bg-gray-900/90 border-2 ${selectedChar.border} p-6 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden min-h-[550px] flex flex-col ${playerShake ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}>
                    
                    <style>{`
                        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
                        @keyframes float { 0%, 100% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-20px); opacity: 0; } }
                    `}</style>

                    <button onClick={onClose} className="absolute top-2 right-4 text-gray-500 hover:text-white text-2xl z-20">&times;</button>
                    
                    <h2 className="text-2xl font-black text-center text-white mb-1 italic tracking-widest uppercase drop-shadow-md">
                        {step === 'char_select' ? 'ELIGE TU GUERRERO' : 'ARENA V14.6 - SISTEMA D20'}
                    </h2>

                    {/* STEP 1: CHARACTER SELECTION */}
                    {step === 'char_select' && (
                        <div className="flex flex-col flex-grow animate-fadeIn">
                            <p className="text-center text-gray-400 text-xs mb-6">Tu avatar te representará en la batalla.</p>
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                {CHARACTERS.map(char => (
                                    <button 
                                        key={char.id}
                                        onClick={() => handleCharSelect(char)}
                                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all transform hover:scale-105 hover:shadow-lg ${char.bg} ${char.border} ${selectedChar.id === char.id ? 'ring-2 ring-white' : 'opacity-70 hover:opacity-100'}`}
                                    >
                                        <span className="text-4xl filter drop-shadow-lg">{char.icon}</span>
                                        <span className={`text-xs font-bold ${char.color}`}>{char.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* STEP 2: STRATEGY */}
                    {step === 'strategy' && (
                        <div className="flex flex-col flex-grow animate-fadeIn">
                            <div className="flex justify-center mb-6 relative">
                                <div className={`w-24 h-24 rounded-full border-4 ${selectedChar.border} bg-gray-800 flex items-center justify-center text-5xl shadow-[0_0_20px_rgba(255,255,255,0.1)]`}>
                                    {selectedChar.icon}
                                </div>
                                <button onClick={handleChangeChar} className="absolute bottom-0 text-xs text-gray-400 bg-black/50 px-2 rounded hover:text-white">Cambiar</button>
                            </div>

                            <div className="space-y-6 mb-8 flex-grow">
                                {/* ATTACK SLIDER */}
                                <div>
                                    <div className="flex justify-between text-white font-bold mb-2">
                                        <span className="text-red-500 flex items-center gap-2">⚔️ ATAQUE <span className="text-[10px] text-yellow-400 font-black">(D20 +{stats.attackBonus})</span></span>
                                        <span>{attack} Dados</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="3" step="1" 
                                        value={attack}
                                        onChange={(e) => handleSliderChange('atk', parseInt(e.target.value))}
                                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-500"
                                    />
                                </div>

                                {/* DEFENSE SLIDER */}
                                <div>
                                    <div className="flex justify-between text-white font-bold mb-2">
                                        <span className="text-blue-500">🛡️ DEFENSA <span className="text-[10px] text-green-400 font-black">(+{stats.defenseBonus})</span></span>
                                        <span>{defense} Dados</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="3" step="1" 
                                        value={defense}
                                        onChange={(e) => handleSliderChange('def', parseInt(e.target.value))}
                                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                </div>

                                {/* MAGIC */}
                                <div className="bg-purple-900/30 p-3 rounded border border-purple-700/50 text-center">
                                    <p className="text-xs text-purple-300 font-bold uppercase">Magia / Reserva</p>
                                    <p className="text-xl text-white font-bold">{magic} Dados</p>
                                </div>
                            </div>

                            <button 
                                onClick={runSimulation}
                                className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white font-black py-4 rounded-lg shadow-lg transform active:scale-95 transition-all border-b-4 border-orange-800 active:border-b-0 active:translate-y-1"
                            >
                                ¡ASALTAR BASE RIVAL!
                            </button>
                        </div>
                    )}

                    {/* STEP 3: SIMULATION (ASYNC RAID) */}
                    {step === 'simulation' && (
                        <div className="flex flex-col h-full justify-between animate-fadeIn">
                            
                            <div className="flex justify-between items-center mb-2 bg-black/40 p-2 rounded-lg border border-gray-700">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-gray-400 font-bold">RIVAL:</span>
                                    <span className={`text-xs font-black px-2 py-0.5 rounded ${enemyStrategy === 'turtle' ? 'bg-green-900 text-green-400' : 'bg-orange-900 text-orange-400'}`}>
                                        {enemyStrategy === 'turtle' ? '🐢 TORTUGA' : '🐅 TIGRE'}
                                    </span>
                                </div>
                                <span className="text-xs font-bold text-yellow-500 bg-yellow-900/30 px-2 py-0.5 rounded border border-yellow-700">
                                    RONDA {currentRound}/{totalRounds}
                                </span>
                            </div>

                            {/* BATTLE VISUALS */}
                            <div className="flex justify-between items-end mb-4 px-2 mt-2 h-32">
                                {/* PLAYER (ATTACKER) */}
                                <div className="flex flex-col items-center w-1/3 relative">
                                    {damageDealtLastHit < 0 && simStage === 'impact' && (
                                        <div className="absolute -top-10 text-4xl font-black text-red-500 animate-[float_1s_ease-out] z-20">
                                            {damageDealtLastHit} {/* Negative number */}
                                        </div>
                                    )}
                                    <div className={`text-6xl mb-2 filter drop-shadow-lg transition-transform duration-200 ${simStage === 'rolling' ? 'animate-bounce' : ''}`}>
                                        {selectedChar.icon}
                                    </div>
                                    {/* PLAYER HP BAR */}
                                    <div className="w-full bg-gray-800 h-2 rounded-full mt-2 overflow-hidden border border-gray-600 relative">
                                        <div 
                                            className={`h-full transition-all duration-500 absolute top-0 left-0 ${
                                                (playerCurrentHp / playerMaxHp) > 0.5 ? 'bg-green-500' : 'bg-red-600'
                                            }`} 
                                            style={{ width: `${(playerCurrentHp / playerMaxHp) * 100}%` }}
                                        ></div>
                                    </div>
                                    <p className={`text-xs font-bold mt-1 ${selectedChar.color}`}>TÚ</p>
                                </div>

                                {/* VS / DICE AREA */}
                                <div className="w-1/3 flex flex-col items-center justify-center pb-4">
                                    {simStage === 'rolling' ? (
                                        <div className="text-4xl animate-spin">🎲</div>
                                    ) : (
                                        <div className="text-2xl text-gray-500 font-black italic">VS</div>
                                    )}
                                </div>

                                {/* ENEMY (PASSIVE DEFENDER) */}
                                <div className="flex flex-col items-center w-1/3 relative">
                                    {damageDealtLastHit > 0 && simStage === 'impact' && (
                                        <div className="absolute -top-12 text-4xl font-black text-red-500 animate-[float_0.5s_ease-out] z-20">
                                            -{damageDealtLastHit}
                                        </div>
                                    )}
                                    <div className={`text-6xl mb-2 filter drop-shadow-lg grayscale opacity-80 ${shake ? 'translate-x-1' : ''}`}>
                                        {enemyStrategy === 'turtle' ? '🛡️' : '🐅'}
                                    </div>
                                    {/* ENEMY HP BAR */}
                                    <div className="w-full bg-gray-800 h-2 rounded-full mt-2 overflow-hidden border border-gray-600 relative">
                                        <div 
                                            className={`h-full transition-all duration-500 absolute top-0 left-0 ${
                                                (enemyCurrentHp / enemyMaxHp) > 0.5 ? 'bg-green-500' :
                                                (enemyCurrentHp / enemyMaxHp) > 0.2 ? 'bg-yellow-500' : 'bg-red-600'
                                            }`} 
                                            style={{ width: `${(enemyCurrentHp / enemyMaxHp) * 100}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-[10px] font-bold text-gray-400 mt-1">RIVAL</p>
                                </div>
                            </div>

                            {/* RESULTS AREA */}
                            {simStage === 'result' ? (
                                <div className="flex-grow flex flex-col items-center justify-center animate-fadeIn bg-black/50 rounded-lg p-4 backdrop-blur-sm border border-gray-600">
                                    {winner === 'ko' ? (
                                        <>
                                            <h3 className="text-3xl font-black text-yellow-400 mb-2">¡SAQUEO TOTAL!</h3>
                                            <p className="text-gray-300 text-sm text-center">Rompiste su defensa y vaciaste su apuesta.</p>
                                            <p className="text-green-400 font-bold text-xl mt-2">+{50} Puntos Robados</p>
                                        </>
                                    ) : winner === 'decision' ? (
                                        <>
                                            <h3 className="text-2xl font-black text-green-400 mb-2">ROBO PARCIAL</h3>
                                            <p className="text-gray-300 text-sm text-center">Hiciste más daño del que recibiste.</p>
                                            <p className="text-green-400 font-bold text-lg mt-2">+{50 - enemyCurrentHp} Puntos</p>
                                        </>
                                    ) : winner === 'loss' ? (
                                        <>
                                            <h3 className="text-2xl font-black text-red-500 mb-2">ASALTO FALLIDO</h3>
                                            <p className="text-gray-300 text-sm text-center">Su contraataque fue más fuerte.</p>
                                            <p className="text-red-400 font-bold text-lg mt-2">Perdiste {50 - playerCurrentHp} Puntos</p>
                                        </>
                                    ) : (
                                        <>
                                            <h3 className="text-2xl font-bold text-white mb-2">EMPATE</h3>
                                            <p className="text-gray-400 text-sm text-center">Nadie logró sacar ventaja.</p>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div className="flex justify-between px-6 mb-4 text-center">
                                        <div>
                                            <p className="text-[10px] text-gray-400 uppercase">Tu Ataque</p>
                                            <p className={`text-3xl font-black ${simStage === 'rolling' ? 'opacity-50' : 'text-white'}`}>
                                                {myRoll !== null ? myRoll : '?'}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-gray-400 uppercase">Defensa Rival</p>
                                            <p className={`text-3xl font-black ${simStage === 'rolling' ? 'opacity-50' : 'text-white'}`}>
                                                {enemyDefenseValue !== null ? enemyDefenseValue : '?'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="bg-black/60 rounded-lg p-3 h-32 overflow-y-auto font-mono text-xs text-green-400 border border-green-900/50 mb-4 shadow-inner">
                                        {simLog.map((log, i) => (
                                            <p key={i} className="mb-1 border-b border-green-900/30 pb-1 last:border-0">{log}</p>
                                        ))}
                                        <div id="log-end"></div>
                                    </div>
                                </>
                            )}

                            {simStage === 'result' && (
                                <div className="text-center animate-fadeIn mt-4">
                                    <button 
                                        onClick={handleFinishSim}
                                        className="w-full bg-brand-primary hover:bg-brand-secondary text-black font-black py-4 rounded-lg shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse text-lg"
                                    >
                                        BUSCAR DUELO REAL
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CombatArena;
