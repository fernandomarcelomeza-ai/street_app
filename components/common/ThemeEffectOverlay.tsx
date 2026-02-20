
import React, { useEffect, useState } from 'react';

interface ThemeEffectOverlayProps {
    theme: string;
    customEmoji?: string;
    customText?: string;
}

const ThemeEffectOverlay: React.FC<ThemeEffectOverlayProps> = ({ theme, customEmoji, customText }) => {
    const [particles, setParticles] = useState<{ id: number; left: number; duration: number; delay: number; size: number }[]>([]);
    const [themeMessage, setThemeMessage] = useState('');
    const [isTextVisible, setIsTextVisible] = useState(false);

    useEffect(() => {
        // 1. GENERACIÓN DE PARTÍCULAS
        const isCustom = theme === 'custom' && !!customEmoji;
        const needsEffect = ['christmas', 'valentine', 'mother', 'father', 'friend', 'halloween', 'worldcup', 'blackfriday'].includes(theme) || isCustom;
        
        if (needsEffect) {
            const count = isCustom ? 30 : 20;
            const newParticles = Array.from({ length: count }).map((_, i) => ({
                id: i,
                left: Math.random() * 100, // Posición horizontal aleatoria
                duration: Math.random() * 5 + 5, // Duración de caída entre 5 y 10s
                delay: Math.random() * 5, // Retraso inicial para que no caigan todas juntas
                size: Math.random() * 1.5 + 0.5 // Tamaño variable entre 0.5rem y 2rem
            }));
            setParticles(newParticles);
        } else {
            setParticles([]);
        }

        // 2. LÓGICA DEL MENSAJE (Prioridad: CustomText > Default por Tema)
        let message = '';
        if (customText) {
            message = customText;
        } else {
            switch (theme) {
                case 'christmas': message = '🎄 ¡Felices Fiestas! 🎅'; break;
                case 'halloween': message = '👻 ¡Dulce o Truco! 🎃'; break;
                case 'valentine': message = '💖 ¡Feliz San Valentín! 💘'; break;
                case 'mother': message = '🌹 ¡Feliz Día Mamá! ❤️'; break;
                case 'father': message = '👔 ¡Feliz Día Papá! 🎩'; break;
                case 'friend': message = '🥂 ¡Feliz Día del Amigo! 🎉'; break;
                case 'worldcup': message = '⚽ ¡Vamos Selección! 🇦🇷'; break;
                case 'blackfriday': message = '🔥 ¡OFERTAS BLACK FRIDAY! 💸'; break;
                default: message = ''; break;
            }
        }
        setThemeMessage(message);

        // 3. TEMPORIZADOR DE VISIBILIDAD (8 Segundos)
        if (message) {
            setIsTextVisible(true);
            const timer = setTimeout(() => {
                setIsTextVisible(false);
            }, 8000); // Desaparece a los 8 segundos
            return () => clearTimeout(timer);
        } else {
            setIsTextVisible(false);
        }

    }, [theme, customEmoji, customText]); 

    // Renderizar null si no hay ni partículas ni mensaje
    if (particles.length === 0 && !themeMessage) return null;

    let icon = '';
    switch (theme) {
        case 'christmas': icon = '❄️'; break;
        case 'valentine':
        case 'mother': icon = '❤️'; break;
        case 'father': icon = '⭐'; break;
        case 'friend': icon = '✨'; break;
        case 'halloween': icon = '🦇'; break;
        case 'worldcup': icon = '🇦🇷'; break;
        case 'blackfriday': icon = '💸'; break;
        case 'custom': icon = customEmoji || '✨'; break;
        default: icon = ''; break;
    }

    return (
        <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden flex flex-col items-center">
            <style>{`
                @keyframes fall {
                    0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
                    10% { opacity: 0.9; }
                    100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
                }
                @-webkit-keyframes fall {
                    0% { -webkit-transform: translateY(-10vh) rotate(0deg); opacity: 0; }
                    10% { opacity: 0.9; }
                    100% { -webkit-transform: translateY(110vh) rotate(360deg); opacity: 0; }
                }
                .theme-particle {
                    position: absolute;
                    top: 0;
                    opacity: 0;
                    text-shadow: 0 2px 4px rgba(0,0,0,0.3);
                    will-change: transform, opacity;
                }
                @keyframes floatText {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-10px); }
                }
                .glass-text-container {
                    margin-top: 15vh; /* Posición superior */
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(5px);
                    -webkit-backdrop-filter: blur(5px);
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    padding: 10px 20px;
                    border-radius: 20px;
                    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
                    animation: floatText 4s ease-in-out infinite;
                    pointer-events: none;
                    transition: opacity 1.5s ease-in-out; /* Transición suave de desaparición */
                }
            `}</style>
            
            {/* TEXTO FESTIVO (Con control de opacidad) */}
            {themeMessage && (
                <div 
                    className="glass-text-container"
                    style={{ opacity: isTextVisible ? 1 : 0 }}
                >
                    <h1 className="text-2xl md:text-4xl font-black text-white text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] uppercase tracking-wide">
                        {themeMessage}
                    </h1>
                </div>
            )}

            {/* PARTÍCULAS (Siempre visibles si el tema está activo) */}
            {particles.map(p => (
                <div
                    key={p.id}
                    className="theme-particle"
                    style={{
                        left: `${p.left}%`,
                        fontSize: `${p.size}rem`,
                        animation: `fall ${p.duration}s linear infinite`,
                        WebkitAnimation: `fall ${p.duration}s linear infinite`, // Soporte iOS
                        animationDelay: `${p.delay}s`,
                        WebkitAnimationDelay: `${p.delay}s`
                    }}
                >
                    {icon}
                </div>
            ))}
        </div>
    );
};

export default ThemeEffectOverlay;
