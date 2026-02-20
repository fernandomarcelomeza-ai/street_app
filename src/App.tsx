
import React, { useState, useEffect, Suspense, lazy, ErrorInfo, ReactNode, Component } from 'react';
import LandingPage from './components/LandingPage';
import LoadingSpinner from './components/common/LoadingSpinner';
import { INITIAL_STATE } from './data/initialState';
import { applyTheme } from './components/admin/ThemeSelector'; 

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

    // Prioridad para rutas específicas como la de mesas
    const tableRouteMatch = route.match(/^\/client\/table\/([^/]+)(?:\/(.*))?$/);
    if (tableRouteMatch) {
        const tableNumber = decodeURIComponent(tableRouteMatch[1]);
        const customerName = tableRouteMatch[2] ? decodeURIComponent(tableRouteMatch[2]) : '';
        return <Client tableNumber={tableNumber} customerName={customerName} />;
    }
    
    // Rutas principales
    if (route.startsWith('/admin')) return <Admin />;
    if (route.startsWith('/driver')) return <Driver />;
    if (route.startsWith('/waiter')) return <WaiterDashboard />;
    if (route.startsWith('/client')) return <Client />;
    
    // Landing Page por defecto (Root)
    return <LandingPage />;
};

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

// Error Boundary para capturar errores de renderizado
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // Explicitly declare state to avoid TS errors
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
  // EFECTO PARA APLICAR TEMA GLOBALMENTE AL INICIO
  useEffect(() => {
      try {
          const storedState = localStorage.getItem('sm_state_v1');
          if (storedState) {
              const state = JSON.parse(storedState);
              if (state.business) {
                  // Aplicar tema completo: colores, fondo y fuente
                  applyTheme(
                      state.business.theme || 'default', 
                      state.business.customThemeColors,
                      state.business.customThemeBackground,
                      state.business.customThemeFont
                  );
              }
          }
      } catch (e) {
          console.error("Error aplicando tema al iniciar:", e);
      }
  }, []);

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
    
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').catch(error => {
          console.log('ServiceWorker registration failed: ', error);
        });
      });
    }
    
    return () => {
        if (manifestUrl) URL.revokeObjectURL(manifestUrl);
    };
  }, []);

  const FullPageLoader = () => (
    <div className="bg-brand-dark min-h-screen flex justify-center items-center">
      <LoadingSpinner />
    </div>
  );
  
  return (
    <ErrorBoundary>
        <div className="min-h-screen bg-brand-dark">
        <main className="w-full">
            <Suspense fallback={<FullPageLoader />}>
            <Router />
            </Suspense>
        </main>
        </div>
    </ErrorBoundary>
  );
};

export default App;
