
import React, { useState, useEffect } from 'react';

const ICONS = {
  home: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>,
  admin: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0L8 7.05a1 1 0 01-1.3-.3L4.34 4.34a1 1 0 00-1.41 1.41l2.38 2.38a1 1 0 01-.3 1.3L1.17 10.51c-1.56.38-1.56 2.6 0 2.98l4.24 1.05a1 1 0 01.3 1.3L4.34 18.23a1 1 0 001.41 1.41l2.38-2.38a1 1 0 011.3.3l.51 3.88c.38 1.56 2.6 1.56 2.98 0l.51-3.88a1 1 0 011.3-.3l2.38 2.38a1 1 0 001.41-1.41l-2.38-2.38a1 1 0 01-1.3-.3L11.49 3.17z" clipRule="evenodd" /></svg>,
  client: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6c0 1.25.363 2.445 1.002 3.515a1 1 0 01-.115 1.196l-2.19 2.189a1 1 0 001.414 1.414l2.19-2.189a1 1 0 011.196-.115A5.967 5.967 0 0010 16a6 6 0 000-12zm0 2a4 4 0 110 8 4 4 0 010-8z" /></svg>,
  driver: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1v1a1 1 0 102 0v-1h1.5a1.5 1.5 0 010 3H17v1a1 1 0 102 0v-1h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a1 1 0 10-2 0v1a1 1 0 001 1h3a3 3 0 003-3v-3a3 3 0 00-3-3h-1V7a3 3 0 00-3-3V3.5zM3.5 10a1.5 1.5 0 010-3H7V6a1 1 0 10-2 0v1H3.5zM10 11a1.5 1.5 0 013 0V9H9.5a1.5 1.5 0 01-3 0V7H5V6a3 3 0 013-3h1.5a1.5 1.5 0 010 3H8v1h2v1z" /></svg>,
  register: (props: any) => <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0 1 1 0 002 0zM16 9a1 1 0 10-2 0 1 1 0 002 0zM13 8.5a.5.5 0 111 0 .5.5 0 01-1 0z" /><path fillRule="evenodd" d="M16 3a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V7h-1a1 1 0 110-2h1V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
};

const NAV_ITEMS = [
  { path: '', label: 'Inicio', icon: 'home' },
  { path: '/register', label: 'Registro', icon: 'register' }, 
  { path: '/admin', label: 'Admin', icon: 'admin' },
  { path: '/client', label: 'Cliente', icon: 'client' },
  { path: '/driver', label: 'Moto', icon: 'driver' },
];

const GlobalNav: React.FC = () => {
    const [activePath, setActivePath] = useState(window.location.hash.substring(1));

    useEffect(() => {
        const handleHashChange = () => {
            setActivePath(window.location.hash.substring(1));
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    const handleNavigate = (e: React.MouseEvent, path: string) => {
        e.preventDefault();
        window.location.hash = path;
    };

    return (
        <nav className="fixed bottom-0 left-0 w-full bg-gray-900 border-t border-gray-700 z-50 md:top-0 md:h-screen md:w-20 md:border-t-0 md:border-r">
            <div className="flex justify-around max-w-lg mx-auto md:flex-col md:h-full md:justify-start md:pt-6 md:gap-4">
                {NAV_ITEMS.map(item => {
                    const isActive = (item.path === '' && (activePath === '' || activePath === '#')) || (item.path !== '' && activePath.startsWith(item.path));
                    const Icon = ICONS[item.icon as keyof typeof ICONS];
                    return (
                        <a 
                            key={item.path}
                            href={`#${item.path}`}
                            onClick={(e) => handleNavigate(e, item.path)}
                            className={`flex flex-col items-center justify-center py-2 px-3 w-full md:py-4 md:px-0 transition-colors duration-200 group ${isActive ? 'text-brand-primary' : 'text-gray-400 hover:text-white'}`}
                            title={item.label + (item.path === '/register' ? ' (Modo Local Disponible)' : '')}
                        >
                            <Icon className={`h-6 w-6 mb-0.5 md:h-8 md:w-8 md:mb-1 transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                            <span className={`text-[10px] font-bold transition-opacity md:text-xs ${isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'}`}>{item.label}</span>
                        </a>
                    );
                })}
            </div>
        </nav>
    );
};

export default GlobalNav;
