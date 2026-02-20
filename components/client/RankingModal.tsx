

import React, { useEffect, useState } from 'react';
import { fetchRanking } from '../../services/googleSheetsService';
import { RankingEntry } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';

interface RankingModalProps {
    scriptUrl: string;
    onClose: () => void;
    currentUserAlias?: string;
}

const RankingModal: React.FC<RankingModalProps> = ({ scriptUrl, onClose, currentUserAlias }) => {
    const [ranking, setRanking] = useState<RankingEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadRanking = async () => {
            setLoading(true);
            const data = await fetchRanking(scriptUrl);
            setRanking(data);
            setLoading(false);
        };
        loadRanking();
    }, [scriptUrl]);

    const getMedal = (rank: number) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return `#${rank}`;
    };

    const getRowStyle = (entry: RankingEntry) => {
        if (entry.alias === currentUserAlias) return 'bg-brand-primary/20 border-brand-primary';
        if (entry.rank === 1) return 'bg-yellow-900/30 border-yellow-600';
        if (entry.rank === 2) return 'bg-gray-700/50 border-gray-500';
        if (entry.rank === 3) return 'bg-orange-900/30 border-orange-700';
        return 'bg-gray-800 border-gray-700';
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
            <div className="bg-brand-card rounded-lg p-6 w-full max-w-md h-[80vh] flex flex-col relative shadow-2xl border border-gray-700">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white text-3xl">&times;</button>
                
                <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-brand-primary uppercase tracking-wider">🏆 Top Guerreros</h2>
                    <p className="text-xs text-gray-400 mt-1">Clasificación basada en los puntos actuales en la billetera</p>
                </div>

                {loading ? (
                    <div className="flex-grow flex items-center justify-center">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <div className="flex-grow overflow-y-auto space-y-3 pr-2">
                        {ranking.length === 0 ? (
                            <p className="text-center text-gray-500 mt-10">Aún no hay guerreros en la arena.</p>
                        ) : (
                            ranking.map((entry) => (
                                <div key={entry.rank} className={`flex items-center p-3 rounded-lg border ${getRowStyle(entry)}`}>
                                    <div className="w-10 text-2xl font-bold text-center">{getMedal(entry.rank)}</div>
                                    <div className="flex-grow pl-3">
                                        <p className={`font-bold ${entry.alias === currentUserAlias ? 'text-brand-primary' : 'text-white'}`}>
                                            {entry.alias}
                                        </p>
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold ${
                                            entry.tier === 'Oro' ? 'bg-yellow-500 text-black' : 
                                            entry.tier === 'Plata' ? 'bg-gray-400 text-black' : 'bg-orange-700 text-white'
                                        }`}>
                                            Nivel {entry.tier}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-bold text-white">{entry.points}</p>
                                        <p className="text-[10px] text-gray-400">pts</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
                
                <div className="mt-4 pt-4 border-t border-gray-700 text-center">
                    <p className="text-sm text-gray-400 italic">
                        "La lealtad se forja con cada batalla."
                    </p>
                </div>
            </div>
        </div>
    );
};

export default RankingModal;