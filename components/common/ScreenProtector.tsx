
import React, { useEffect, useState } from 'react';

interface ScreenProtectorProps {
    logoUrl: string;
    onDismiss: () => void;
}

const ScreenProtector: React.FC<ScreenProtectorProps> = ({ logoUrl, onDismiss }) => {
    const [position, setPosition] = useState({ x: 50, y: 50 });
    
    // Generar estrellas estáticas por CSS box-shadow
    const stars = Array.from({ length: 150 }).map(() => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2,
        opacity: Math.random(),
        duration: 2 + Math.random() * 3
    }));

    useEffect(() => {
        // Movimiento aleatorio del logo cada 5 segundos
        const moveInterval = setInterval(() => {
            setPosition({
                x: 10 + Math.random() * 80,
                y: 10 + Math.random() * 80
            });
        }, 5000);

        return () => clearInterval(moveInterval);
    }, []);

    return (
        <div 
            onClick={onDismiss}
            className="fixed inset-0 z-[10000] bg-black overflow-hidden cursor-none flex items-center justify-center animate-fadeIn"
        >
            <style>{`
                @keyframes twinkle {
                    0%, 100% { opacity: 0.3; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.2); }
                }
                @keyframes pulseGlow {
                    0%, 100% { filter: drop-shadow(0 0 15px rgba(255,255,255,0.4)); transform: scale(1); }
                    50% { filter: drop-shadow(0 0 30px var(--brand-primary)); transform: scale(1.05); }
                }
                .star {
                    position: absolute;
                    background: white;
                    border-radius: 50%;
                }
                .logo-container {
                    transition: all 5s ease-in-out;
                    position: absolute;
                }
            `}</style>

            {/* Estrellas */}
            {stars.map((star, i) => (
                <div 
                    key={i}
                    className="star"
                    style={{
                        left: `${star.x}%`,
                        top: `${star.y}%`,
                        width: `${star.size}px`,
                        height: `${star.size}px`,
                        animation: `twinkle ${star.duration}s infinite ease-in-out`,
                        opacity: star.opacity
                    }}
                />
            ))}

            {/* Logo reluciente moviéndose */}
            <div 
                className="logo-container flex flex-col items-center gap-4"
                style={{ 
                    left: `${position.x}%`, 
                    top: `${position.y}%`,
                    transform: 'translate(-50%, -50%)'
                }}
            >
                <div className="w-32 h-32 md:w-48 md:h-48 rounded-full bg-black/40 border-2 border-white/20 flex items-center justify-center p-2 shadow-2xl animate-[pulseGlow_4s_infinite_ease-in-out]">
                    {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="w-full h-full object-contain rounded-full" />
                    ) : (
                        <span className="text-6xl">🍔</span>
                    )}
                </div>
                <p className="text-white/40 font-black text-sm uppercase tracking-[0.5em] italic animate-pulse">Street Monkey</p>
            </div>

            <div className="absolute bottom-8 w-full text-center text-white/20 text-[10px] font-bold uppercase tracking-widest pointer-events-none">
                Toca la pantalla para volver
            </div>
        </div>
    );
};

export default ScreenProtector;
