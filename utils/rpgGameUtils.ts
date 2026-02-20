
import { ClientProfile, RPGStats, LoyaltyTierConfig } from '../types';

export const calculateRPGStats = (profile: ClientProfile, tierConfig?: LoyaltyTierConfig): RPGStats => {
    // 1. ENERGY (Estómago)
    // Logic: Drops 20% every 24h since last visit. Reset to 100 on purchase.
    let energy = 100;
    if (profile.lastVisit) {
        const lastVisitDate = new Date(profile.lastVisit);
        const now = new Date();
        const diffHours = Math.abs(now.getTime() - lastVisitDate.getTime()) / 36e5;
        const daysPassed = Math.floor(diffHours / 24);
        
        // Deduct 20% per day
        energy = Math.max(0, 100 - (daysPassed * 20));
    } else {
        // New user or no data
        energy = 100; 
    }

    // 2. DEFENSE BONUS (Resistencia - Historial de Compras)
    // Logic: Based on spending in the current window (Last Month + Current Month).
    // Since we don't have detailed history populated yet, we use 'lifetimePoints' as a proxy 
    // assuming 1 point ~= $1 spent/value for this simulation.
    
    const spendingProxy = profile.lifetimePoints || 0;
    let defenseBonus = 0;

    if (spendingProxy > 100000) {
        defenseBonus = 10; // Legend
    } else if (spendingProxy > 50000) {
        defenseBonus = 5; // Veteran
    } else if (spendingProxy > 20000) {
        defenseBonus = 2; // Habitual
    } else {
        defenseBonus = 0; // Novice
    }

    // 3. ATTACK BONUS (Fuerza - Nivel de Guerrero)
    // Base is always D20. Bonus depends on Tier.
    let attackBonus = 0; // Bronze / Novice
    if (tierConfig) {
        const points = profile.points || 0;
        if (points >= tierConfig.goldThreshold) attackBonus = 5; // Gold
        else if (points >= tierConfig.silverThreshold) attackBonus = 2; // Silver
    }

    // 4. ACTIVE BUFF (Roulette Style)
    const buffs = [
        { name: 'Hambriento', effect: 'Ninguno', icon: '😫', description: 'Sin bonus. ¡Come algo!' },
        { name: 'Piel de Espinas', effect: 'Reflect 10%', icon: '🥩', description: 'Comiste Carne. Devuelves daño.' },
        { name: 'Esquiva Dulce', effect: 'Dodge 15%', icon: '🍰', description: 'Comiste Postre. Eres ágil.' },
        { name: 'Furia Cafeína', effect: '+1 Dado Def', icon: '☕', description: 'Tomaste Bebida. Estás alerta.' },
    ];
    
    // Pure random roulette every time
    let activeBuff = buffs[0];
    if (energy > 30) {
        const randomIndex = Math.floor(Math.random() * (buffs.length - 1)) + 1;
        activeBuff = buffs[randomIndex];
    }

    return {
        level: Math.floor((profile.gloryPoints || 1000) / 100), 
        maxHp: profile.points || 0,
        energy,
        defenseBase: defenseBonus, // Mapping for compatibility, but UI should use defenseBonus
        defenseBonus,
        attackDice: 'D20',
        attackBonus,
        activeBuff
    };
};

export const getEnergyColor = (energy: number) => {
    if (energy > 70) return 'bg-green-500';
    if (energy > 30) return 'bg-yellow-500';
    return 'bg-red-600';
};
