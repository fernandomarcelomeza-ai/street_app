
import React, { useState } from 'react';

// Definición de Temas
export const APP_THEMES = [
    // --- CLÁSICOS ---
    {
        id: 'default',
        category: 'classic',
        name: 'Rojo Street (Original)',
        primary: '#EA0029',
        secondary: '#C40023',
        description: 'Ideal para comida rápida y parrilla. Enérgico y apetitoso.',
        icon: '🍔'
    },
    {
        id: 'orange',
        category: 'classic',
        name: 'Naranja Burger',
        primary: '#F59E0B',
        secondary: '#B45309',
        description: 'Perfecto para hamburguesas, tacos y comida callejera. Cálido.',
        icon: '🔥'
    },
    {
        id: 'green',
        category: 'classic',
        name: 'Verde Fresh',
        primary: '#10B981',
        secondary: '#047857',
        description: 'Para comida saludable, ensaladas, vegano o sushi.',
        icon: '🥗'
    },
    {
        id: 'purple',
        category: 'classic',
        name: 'Violeta Night',
        primary: '#8B5CF6',
        secondary: '#6D28D9',
        description: 'Estilo nocturno, premium o postres.',
        icon: '🌙'
    },
    {
        id: 'gold',
        category: 'classic',
        name: 'Gold Luxury',
        primary: '#D4AF37',
        secondary: '#A67C00',
        description: 'Toque gourmet, exclusivo o cafetería.',
        icon: '✨'
    },
    
    // --- FECHAS ESPECIALES ---
    {
        id: 'christmas',
        category: 'seasonal',
        name: 'Modo Navidad',
        primary: '#D42426', // Rojo Navidad
        secondary: '#165B33', // Verde Pino
        description: 'Ideal para Diciembre. Transmite calidez y regalos.',
        icon: '🎄'
    },
    {
        id: 'halloween',
        category: 'seasonal',
        name: 'Noche de Brujas',
        primary: '#F97316', // Naranja Calabaza
        secondary: '#581C87', // Violeta Oscuro
        description: 'Para Octubre. Divertido y llamativo.',
        icon: '🎃'
    },
    {
        id: 'valentine',
        category: 'seasonal',
        name: 'San Valentín',
        primary: '#EC4899', // Rosa Fuerte
        secondary: '#BE185D', // Rosa Oscuro
        description: 'Día de los Enamorados. Romántico.',
        icon: '💘'
    },
    {
        id: 'blackfriday',
        category: 'seasonal',
        name: 'Black Friday',
        primary: '#000000', // Negro (se usará como acento fuerte)
        secondary: '#EAB308', // Amarillo Alerta
        description: 'Urgencia y ofertas extremas.',
        icon: '🏷️'
    },
    
    // --- PERSONALIZADO ---
    {
        id: 'custom',
        category: 'custom',
        name: 'Personalizado',
        primary: '#ffffff', // Placeholder
        secondary: '#000000', // Placeholder
        description: 'Diseño libre. Elige colores, fuentes y fondos a tu gusto.',
        icon: '🎨'
    }
];

const FONTS = [
    { name: 'Inter (Clásico)', value: 'Inter', class: 'font-sans' },
    { name: 'Playfair (Elegante)', value: 'Playfair Display', class: 'font-serif' },
    { name: 'Montserrat (Moderno)', value: 'Montserrat', class: 'font-sans' },
    { name: 'Oswald (Urbano)', value: 'Oswald', class: 'font-sans' },
    { name: 'Lato (Amigable)', value: 'Lato', class: 'font-sans' },
];

const DARK_BACKGROUNDS = [
    { name: 'Gris Original', value: '#111827' },
    { name: 'Negro Puro', value: '#000000' },
    { name: 'Azul Profundo', value: '#0f172a' },
    { name: 'Carbón', value: '#18181b' },
    { name: 'Bosque Nocturno', value: '#022c22' },
    { name: 'Vino Oscuro', value: '#450a0a' },
];

// Función Helper para aplicar estilos
export const applyTheme = (
    themeId: string, 
    customColors?: { primary: string; secondary: string },
    customBackground?: string,
    customFont?: string
) => {
    const root = document.documentElement;
    
    if (themeId === 'custom' && customColors) {
        root.style.setProperty('--brand-primary', customColors.primary);
        root.style.setProperty('--brand-secondary', customColors.secondary);
    } else {
        const theme = APP_THEMES.find(t => t.id === themeId) || APP_THEMES[0];
        root.style.setProperty('--brand-primary', theme.primary);
        root.style.setProperty('--brand-secondary', theme.secondary);
    }

    if (customBackground) {
        root.style.setProperty('--brand-bg', customBackground);
    } else {
        root.style.setProperty('--brand-bg', '#111827'); // Default
    }

    if (customFont) {
        root.style.setProperty('--brand-font', customFont);
    } else {
        root.style.setProperty('--brand-font', 'Inter'); // Default
    }
};

interface ThemeSelectorProps {
    currentTheme: string;
    customColors?: { primary: string; secondary: string };
    customBackground?: string;
    customFont?: string;
    customEmoji?: string;
    customText?: string;
    onSelectTheme: (themeId: string) => void;
    onUpdateCustomColors: (colors: { primary: string; secondary: string }) => void;
    onUpdateCustomBackground?: (color: string) => void;
    onUpdateCustomFont?: (font: string) => void;
    onUpdateCustomEmoji: (emoji: string) => void;
    onUpdateCustomText: (text: string) => void;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({ 
    currentTheme, customColors, customBackground, customFont, customEmoji, customText, 
    onSelectTheme, onUpdateCustomColors, onUpdateCustomBackground, onUpdateCustomFont, onUpdateCustomEmoji, onUpdateCustomText 
}) => {
    
    const [tempCustom, setTempCustom] = useState(customColors || { primary: '#EA0029', secondary: '#C40023' });
    const [tempBg, setTempBg] = useState(customBackground || '#111827');
    const [tempFont, setTempFont] = useState(customFont || 'Inter');
    const [tempEmoji, setTempEmoji] = useState(customEmoji || '🎈');
    const [tempText, setTempText] = useState(customText || '');

    const handleThemeChange = (themeId: string) => {
        onSelectTheme(themeId);
        if (themeId === 'custom') {
            applyTheme('custom', tempCustom, tempBg, tempFont);
        } else {
            // Apply standard theme colors, but keep custom BG/Font if user wants? 
            // Usually standard themes imply a reset, but let's keep custom bg/font persistence if previously set
            applyTheme(themeId, undefined, tempBg, tempFont);
        }
    };

    const handleCustomColorChange = (key: 'primary' | 'secondary', value: string) => {
        const newColors = { ...tempCustom, [key]: value };
        setTempCustom(newColors);
        onUpdateCustomColors(newColors);
        if (currentTheme === 'custom') {
            applyTheme('custom', newColors, tempBg, tempFont);
        }
    };

    const handleBgChange = (color: string) => {
        setTempBg(color);
        if (onUpdateCustomBackground) onUpdateCustomBackground(color);
        applyTheme(currentTheme, tempCustom, color, tempFont);
    };

    const handleFontChange = (font: string) => {
        setTempFont(font);
        if (onUpdateCustomFont) onUpdateCustomFont(font);
        applyTheme(currentTheme, tempCustom, tempBg, font);
    };

    const handleCustomEmojiChange = (value: string) => {
        setTempEmoji(value);
        onUpdateCustomEmoji(value);
    };

    const handleCustomTextChange = (value: string) => {
        setTempText(value);
        onUpdateCustomText(value);
    };

    const renderThemeCard = (theme: typeof APP_THEMES[0]) => {
        const isSelected = currentTheme === theme.id;
        const isCustom = theme.id === 'custom';

        return (
            <div 
                key={theme.id}
                onClick={() => !isCustom && handleThemeChange(theme.id)}
                className={`relative p-4 rounded-xl border-2 transition-all group overflow-hidden cursor-pointer flex flex-col justify-between ${
                    isSelected 
                    ? 'border-brand-primary bg-gray-800 shadow-[0_0_15px_rgba(255,255,255,0.1)]' 
                    : 'border-gray-700 bg-gray-900 hover:border-gray-500'
                }`}
            >
                <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-white flex items-center gap-2 text-sm">
                        <span className="text-xl">{theme.icon}</span> {theme.name}
                    </span>
                    {isSelected && <span className="text-green-400 text-xl">✓</span>}
                </div>
                
                {isCustom ? (
                    <div className="space-y-4 mt-2 cursor-default" onClick={e => e.stopPropagation()}>
                        {/* COLOR PICKERS */}
                        <div className="grid grid-cols-2 gap-2">
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Primario</span>
                                <input 
                                    type="color" 
                                    value={tempCustom.primary}
                                    onChange={(e) => handleCustomColorChange('primary', e.target.value)}
                                    className="w-full h-10 rounded cursor-pointer border-none bg-transparent"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Secundario</span>
                                <input 
                                    type="color" 
                                    value={tempCustom.secondary}
                                    onChange={(e) => handleCustomColorChange('secondary', e.target.value)}
                                    className="w-full h-10 rounded cursor-pointer border-none bg-transparent"
                                />
                            </div>
                        </div>
                        
                        {/* EFECTOS */}
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Emoji Lluvia</label>
                                <input 
                                    type="text"
                                    value={tempEmoji}
                                    onChange={(e) => handleCustomEmojiChange(e.target.value)}
                                    className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-center text-xl"
                                    placeholder="Ej: 🍕"
                                    maxLength={2}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Texto Flotante</label>
                                <input 
                                    type="text"
                                    value={tempText}
                                    onChange={(e) => handleCustomTextChange(e.target.value)}
                                    className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white text-xs"
                                    placeholder="Ej: ¡Bienvenidos!"
                                />
                            </div>
                        </div>

                        <button 
                            onClick={() => handleThemeChange('custom')}
                            className={`w-full mt-2 py-3 rounded-lg text-xs font-black transition-colors shadow-lg ${isSelected ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                        >
                            {isSelected ? 'ACTIVADO' : 'APLICAR COLORES'}
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex gap-2 mb-3">
                            <div className="h-8 w-16 rounded shadow-md" style={{ backgroundColor: theme.primary }}></div>
                            <div className="h-8 w-8 rounded shadow-md" style={{ backgroundColor: theme.secondary }}></div>
                        </div>
                        <p className="text-xs text-gray-400 line-clamp-2">{theme.description}</p>
                    </>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-fadeIn pb-20">
            {/* SECCIÓN FONDO Y TIPOGRAFÍA GLOBAL */}
            <div className="bg-brand-card p-6 rounded-xl border border-gray-700 shadow-xl">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <span className="text-2xl">🖌️</span> Estilo Global Pro
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* FONDO OSCURO */}
                    <div>
                        <label className="block text-xs font-black text-brand-primary uppercase tracking-widest mb-3">Fondo de Aplicación</label>
                        <div className="grid grid-cols-3 gap-2 mb-3">
                            {DARK_BACKGROUNDS.map((bg) => (
                                <button
                                    key={bg.value}
                                    onClick={() => handleBgChange(bg.value)}
                                    className={`h-12 rounded-lg border-2 transition-all flex items-center justify-center ${tempBg === bg.value ? 'border-brand-primary ring-2 ring-brand-primary/30 scale-105' : 'border-gray-600 hover:border-gray-400'}`}
                                    style={{ backgroundColor: bg.value }}
                                    title={bg.name}
                                >
                                    {tempBg === bg.value && <span className="text-white text-xs">✓</span>}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 bg-gray-900 p-2 rounded-lg border border-gray-700">
                            <input 
                                type="color" 
                                value={tempBg} 
                                onChange={(e) => handleBgChange(e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border-none bg-transparent"
                            />
                            <span className="text-xs text-gray-400 font-mono">{tempBg}</span>
                            <span className="text-[10px] text-gray-500 uppercase ml-auto">Personalizado</span>
                        </div>
                    </div>

                    {/* TIPOGRAFÍA */}
                    <div>
                        <label className="block text-xs font-black text-brand-primary uppercase tracking-widest mb-3">Tipografía Profesional</label>
                        <div className="space-y-2">
                            {FONTS.map((font) => (
                                <button
                                    key={font.value}
                                    onClick={() => handleFontChange(font.value)}
                                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all flex justify-between items-center ${tempFont === font.value ? 'bg-gray-800 border-brand-primary text-white' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'}`}
                                    style={{ fontFamily: font.value }}
                                >
                                    <span className="text-sm">{font.name}</span>
                                    {tempFont === font.value && <span className="text-brand-primary font-bold">✓</span>}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* SELECCIÓN DE TEMA (COLORES) */}
            <div className="bg-brand-card p-6 rounded-xl border border-gray-700 shadow-xl">
                <h3 className="text-xl font-bold text-white mb-2">🎨 Paleta de Colores</h3>
                <p className="text-sm text-gray-400 mb-6">Elige la combinación que mejor represente a tu marca.</p>
                
                <h4 className="text-sm font-bold text-brand-primary uppercase tracking-widest mb-4 border-b border-gray-700 pb-2">Clásicos</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {APP_THEMES.filter(t => t.category === 'classic').map(renderThemeCard)}
                </div>

                <h4 className="text-sm font-bold text-brand-primary uppercase tracking-widest mb-4 border-b border-gray-700 pb-2">Fechas Especiales (Calendario)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {APP_THEMES.filter(t => t.category === 'seasonal').map(renderThemeCard)}
                </div>

                <h4 className="text-sm font-bold text-brand-primary uppercase tracking-widest mb-4 border-b border-gray-700 pb-2">A Medida</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {APP_THEMES.filter(t => t.category === 'custom').map(renderThemeCard)}
                </div>
            </div>
        </div>
    );
};

export default ThemeSelector;
