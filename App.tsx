
import React, { useState, useEffect, Suspense, lazy, ErrorInfo, ReactNode, Component } from 'react';
import LandingPage from './components/LandingPage';
import LoadingSpinner from './components/common/LoadingSpinner';
import { INITIAL_STATE } from './data/initialState';
import { applyTheme } from './components/admin/ThemeSelector'; 
import ScreenProtector from './components/common/ScreenProtector';

const Admin = lazy(() => import('./components/admin/Admin'));
const Client = lazy(() => import('./components/client/Client'));
const Driver = lazy(() => import('./components/driver/Driver'));
const WaiterDashboard = lazy(() => import('./components/waiter/WaiterDashboard'));

const getRoute = () => window.location.hash.substring(1).split('?')[0]; 

const Router: React.FC = () => {
    const [route, setRoute] = useState(getRoute());

    useEffect(() => {
        const handleHashChange = () => {
            setRoute(getRoute());
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    const tableRouteMatch = route.match(/^\/client\/table\/([^/]+)(?:\/(.*))?$/);
    if (tableRouteMatch) {
        const tableNumber = decodeURIComponent(tableRouteMatch[1]);
        const customerName = tableRouteMatch[2] ? decodeURIComponent(tableRouteMatch[2]) : '';
        return <Client tableNumber={tableNumber} customerName={customerName} />;
    }
    
    if (route.startsWith('/admin')) return <Admin />;
    if (route.startsWith('/driver')) return <Driver />;
    if (route.startsWith('/waiter')) return <WaiterDashboard />;
    if (route.startsWith('/client')) return <Client />;
    
    return <LandingPage />;
};

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(_error: any): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("App Crash:", error, errorInfo);
  }

  render() {
    const { hasError } = this.state;
    if (hasError) {
      return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-white text-center">
          <h1 className="text-3xl font-bold mb-4">😵 Algo salió mal</h1>
          <p className="text-gray-400 mb-6">La aplicación encontró un error inesperado.</p>
          <button 
            onClick={() => { localStorage.clear(); window.location.href = '/'; }}
            className="bg-red-600 hover:bg-red-500 text-white font-bold py-3 px-6 rounded-lg"
          >
            Reiniciar Aplicación (Borrar Datos Locales)
          </button>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [splashData, setSplashData] = useState({ name: 'Street Monkey', logo: '' });
  const [isInactive, setIsInactive] = useState(false);

  // 1. CARGAR DATOS INICIALES Y TEMA
  useEffect(() => {
      try {
          const storedState = localStorage.getItem('sm_state_v1');
          if (storedState) {
              const state = JSON.parse(storedState);
              setSplashData({ 
                  name: state.business?.name || 'Street Monkey', 
                  logo: state.business?.logoUrl || '' 
              });
              if (state.business && state.business.theme) {
                  applyTheme(state.business.theme, state.business.customThemeColors, state.business.customThemeBackground, state.business.customThemeFont);
              }
          } else {
              setSplashData({
                  name: INITIAL_STATE.business.name,
                  logo: INITIAL_STATE.business.logoUrl
              });
          }
      } catch (e) {
          console.error("Error aplicando tema al iniciar:", e);
      }
  }, []);

  // 2. MANEJO DEL SPLASH SCREEN (3 SEGUNDOS)
  useEffect(() => {
      const currentHash = window.location.hash;
      if (currentHash.includes('/admin') || currentHash.includes('/waiter') || currentHash.includes('/driver')) {
          setShowSplash(false);
          return;
      }
      // REDUCIDO A 3000ms (3 segundos)
      const timer = setTimeout(() => setShowSplash(false), 3000);
      return () => clearTimeout(timer);
  }, []);

  // 3. LÓGICA DE INACTIVIDAD (SCREEN PROTECTOR) - 2 MINUTOS
  useEffect(() => {
      let timeoutId: number;
      const resetTimer = () => {
          setIsInactive(false);
          window.clearTimeout(timeoutId);
          timeoutId = window.setTimeout(() => {
              // No activar si estamos en el splash
              if (!showSplash) setIsInactive(true);
          }, 120000); // 2 minutos
      };

      window.addEventListener('mousemove', resetTimer);
      window.addEventListener('mousedown', resetTimer);
      window.addEventListener('keypress', resetTimer);
      window.addEventListener('touchstart', resetTimer);
      window.addEventListener('scroll', resetTimer, true);

      resetTimer(); // Iniciar timer

      return () => {
          window.removeEventListener('mousemove', resetTimer);
          window.removeEventListener('mousedown', resetTimer);
          window.removeEventListener('keypress', resetTimer);
          window.removeEventListener('touchstart', resetTimer);
          window.removeEventListener('scroll', resetTimer);
          window.clearTimeout(timeoutId);
      };
  }, [showSplash]);

  useEffect(() => {
    let manifestUrl: string | null = null;
    try {
        const storedState = localStorage.getItem('sm_state_v1');
        const state = storedState ? JSON.parse(storedState) : INITIAL_STATE;
        const businessInfo = state.business;
        const manifest = {
            name: `${businessInfo.name}`,
            short_name: businessInfo.name,
            start_url: "/",
            display: "standalone",
            background_color: "#111827",
            theme_color: "#EA0029",
            icons: [
                { src: businessInfo.logoUrl || "https://assets.aistudio.google.com/experiments/v1/a027a731-032a-45a6-8153-1250119e7a2e.png", sizes: "192x192", type: "image/png" },
                { src: businessInfo.logoUrl || "https://assets.aistudio.google.com/experiments/v1/1592c300-6715-46f3-a794-1a938b814a1c.png", sizes: "512x512", type: "image/png" }
            ]
        };
        const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
        manifestUrl = URL.createObjectURL(manifestBlob);
        let manifestLink = document.querySelector('link[rel="manifest"]');
        if (!manifestLink) {
            manifestLink = document.createElement('link');
            manifestLink.setAttribute('rel', 'manifest');
            document.head.appendChild(manifestLink);
        }
        manifestLink.setAttribute('href', manifestUrl);
    } catch (error) {
      console.error("Error creating dynamic manifest:", error);
    }
    return () => { if (manifestUrl) URL.revokeObjectURL(manifestUrl); };
  }, []);

  if (showSplash) {
      return (
          <div className="fixed inset-0 bg-brand-dark z-[9999] flex flex-col items-center justify-center animate-fadeIn relative">
              <div className="relative mb-8">
                  {splashData.logo ? (
                      <img src={splashData.logo} alt="Logo" className="w-40 h-40 rounded-full object-cover border-4 border-brand-primary shadow-[0_0_30px_var(--brand-primary)] animate-pulse" />
                  ) : (
                      <div className="w-40 h-40 rounded-full bg-gray-800 border-4 border-brand-primary flex items-center justify-center text-6xl animate-pulse shadow-[0_0_30px_var(--brand-primary)]">🍔</div>
                  )}
              </div>
              <h1 className="text-3xl font-black text-white uppercase tracking-tighter mb-2 text-center px-4 drop-shadow-lg">{splashData.name}</h1>
              <div className="mt-8 flex flex-col items-center gap-2">
                  <div className="w-48 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-primary animate-[progress_3s_linear_forwards] w-0"></div>
                  </div>
                  <p className="text-gray-400 text-xs font-bold uppercase tracking-widest animate-pulse mt-2">Bienvenido al menú de Street Monkey</p>
              </div>
              <style>{`@keyframes progress { 0% { width: 0%; } 100% { width: 100%; } }`}</style>
          </div>
      );
  }
  
  return (
    <ErrorBoundary>
        <div className="min-h-screen bg-brand-dark">
            {/* Screen Protector Overlay */}
            {isInactive && (
                <ScreenProtector 
                    logoUrl={splashData.logo} 
                    onDismiss={() => setIsInactive(false)} 
                />
            )}
            
            <main className="w-full">
                <Suspense fallback={<div className="bg-brand-dark min-h-screen flex justify-center items-center"><LoadingSpinner /></div>}>
                <Router />
                </Suspense>
            </main>
        </div>
    </ErrorBoundary>
  );
};

export default App;
