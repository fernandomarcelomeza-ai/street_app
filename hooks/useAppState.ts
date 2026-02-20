
import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, BusinessInfo, Product, Banner, Promotion, Vendor, ClientProfile, ExpenseType } from '../types';
import { INITIAL_STATE } from '../data/initialState';
import { validateAppState } from '../utils/validation';
import { 
    fetchProducts, 
    saveProductInSheet, 
    deleteProductInSheet, 
    fetchBusinessInfo, 
    saveBusinessInfoToSheet,
    saveBannerToSheet, 
    fetchBanners, 
    fetchPromotions, 
    savePromotionToSheet, 
    deletePromotionFromSheet, 
    deleteBannerFromSheet,
    getDataVersion,
    updateDataVersionInDb
} from '../services/firebaseService';

const STATE_KEY = 'sm_state_v1';

// Helper to safely stringify objects with circular references
const safeStringify = (obj: any) => {
    const cache = new Set();
    return JSON.stringify(obj, (key, value) => {
        if (typeof value === 'object' && value !== null) {
            if (cache.has(value)) {
                // Circular reference found, discard key
                return;
            }
            // Store value in our collection
            cache.add(value);
        }
        return value;
    });
};

const isPlainObject = (item: any): item is object => {
  return (
      item && 
      typeof item === 'object' && 
      !Array.isArray(item) && 
      (item.constructor === Object || item.constructor === undefined)
  );
};

const deepMergeDefaults = <T extends object>(target: T, source: Partial<T>): T => {
    const output: T = { ...target };
    if (isPlainObject(target) && isPlainObject(source)) {
        Object.keys(source).forEach(key => {
            const typedKey = key as keyof T;
            const sourceValue = source[typedKey];
            if (isPlainObject(sourceValue) && typedKey in target && isPlainObject(target[typedKey])) {
                // @ts-ignore
                output[typedKey] = deepMergeDefaults(target[typedKey], sourceValue);
            } else if (sourceValue !== undefined) {
                // @ts-ignore
                output[typedKey] = sourceValue;
            }
        });
    }
    return output;
};

export const useAppState = () => {
  const [state, setState] = useState<AppState>(() => {
    try {
      const storedState = localStorage.getItem(STATE_KEY);
      let baseState = INITIAL_STATE;
      
      if (storedState) {
        const parsed = JSON.parse(storedState);
        baseState = deepMergeDefaults(INITIAL_STATE, parsed);
      }
      return baseState;
    } catch (error) {
      return INITIAL_STATE;
    }
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ref to access current state inside useEffect closure
  const stateRef = useRef(state);
  stateRef.current = state;

  // Use a ref to prevent multiple fetches overlap
  const isFetchingRef = useRef(false);
  // Use a ref to track if we have successfully fetched at least once
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    const config = stateRef.current.business.firebaseConfig;
    
    // Si no hay configuración de Firebase, no cargamos nada de la nube
    if (!config || !config.apiKey) {
        return;
    }

    // 1. CHEQUEO DE VERSIÓN (SMART CACHE & POLLING)
    const checkAndLoad = async () => {
        if (isFetchingRef.current) return;
        
        try {
            isFetchingRef.current = true;
            
            // Solo leemos el ID de versión (1 lectura pequeña)
            const cloudVersion = await getDataVersion(config);
            const localVersion = stateRef.current.dataVersion || 0; // Use ref to get fresh state

            // LOGIC TO STOP LOOP:
            // 1. If versions match, we are up to date.
            // 2. If cloud version is 0 (error or new DB) and we already fetched once, don't fetch again to avoid loops.
            if ((cloudVersion === localVersion || cloudVersion === 0) && hasFetchedRef.current) {
                isFetchingRef.current = false;
                return;
            }

            console.log('📥 Downloading fresh data from Firebase...', { cloud: cloudVersion, local: localVersion });
            
            // Show spinner only on fresh load (if we have no products locally)
            if (stateRef.current.products.length === 0 && !hasFetchedRef.current) {
                setIsLoading(true);
            }
            
            const results = await Promise.allSettled([
                fetchProducts(config),
                fetchBusinessInfo(config),
                fetchBanners(config),
                fetchPromotions(config)
            ]);
            
            const products = results[0].status === 'fulfilled' ? results[0].value : [];
            const businessInfo = results[1].status === 'fulfilled' ? results[1].value : null;
            const banners = results[2].status === 'fulfilled' ? results[2].value : [];
            const promotions = results[3].status === 'fulfilled' ? results[3].value : [];

            setState(prevState => {
                const cleanBusinessInfo = businessInfo ? JSON.parse(safeStringify(businessInfo)) : null;
                const finalBusiness = cleanBusinessInfo ? deepMergeDefaults(prevState.business, cleanBusinessInfo) : prevState.business;
                
                if (!finalBusiness.firebaseConfig && prevState.business.firebaseConfig) {
                    finalBusiness.firebaseConfig = prevState.business.firebaseConfig;
                }

                const productCategories = new Set(products.map((p: any) => p.category).filter((c: any) => c && String(c).trim() !== ''));
                const mergedCategories = Array.from(new Set([...prevState.categories, ...productCategories]));

                const nextState = {
                    ...prevState,
                    dataVersion: cloudVersion > 0 ? cloudVersion : (prevState.dataVersion || Date.now()), // Keep local version advancing if cloud is 0
                    products: products.length > 0 ? products : prevState.products,
                    categories: mergedCategories.length > 0 ? mergedCategories : prevState.categories,
                    business: {
                        ...finalBusiness,
                        promotions: promotions.length > 0 ? promotions : (finalBusiness.promotions || prevState.business.promotions)
                    },
                    banners: banners.length > 0 ? banners : prevState.banners
                };

                // Evitar re-render si el estado no cambió realmente
                if (safeStringify(prevState) === safeStringify(nextState)) {
                    return prevState;
                }

                return nextState;
            });
            
            hasFetchedRef.current = true;
            setError(null);
        } catch (e) {
            console.error(e);
            if (stateRef.current.dataVersion === 0) setError("Error al conectar con Firebase.");
        } finally {
            isFetchingRef.current = false;
            setIsLoading(false);
        }
    };
    
    // Initial Load
    checkAndLoad();

    // Polling Interval (every 10 seconds)
    const interval = setInterval(checkAndLoad, 10000);

    return () => {
        clearInterval(interval);
        isFetchingRef.current = false;
    };
  }, [state.business.firebaseConfig?.apiKey]); // Dependencia en la API Key

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, safeStringify(state));
    } catch (error) {
      console.error("Error saving state:", error);
    }
  }, [state]);

  const bumpVersion = async () => {
      const newVersion = Date.now();
      setState(prev => ({ ...prev, dataVersion: newVersion }));
      if (state.business.firebaseConfig) {
          await updateDataVersionInDb(state.business.firebaseConfig);
      }
  };

  const updateBusiness = useCallback(async (newBusinessInfo: Partial<BusinessInfo>) => {
    setState(prevState => ({ ...prevState, business: { ...prevState.business, ...newBusinessInfo } }));
  }, []);

  const addCategory = useCallback((newCategory: string) => {
    if (newCategory && !state.categories.includes(newCategory)) {
      setState(prevState => ({ ...prevState, categories: [...state.categories, newCategory] }));
    }
  }, [state.categories]);

  const deleteCategory = useCallback((categoryToDelete: string) => {
      setState(prevState => ({
        ...prevState,
        categories: prevState.categories.filter(c => c !== categoryToDelete),
        products: prevState.products.map(p => p.category === categoryToDelete ? {...p, category: ''} : p)
      }));
  }, []);
  
  const saveProduct = useCallback(async (productToSave: Product) => {
    setState(prevState => {
        const exists = prevState.products.some(p => p.id === productToSave.id);
        const newProducts = exists
          ? prevState.products.map(p => p.id === productToSave.id ? productToSave : p)
          : [...prevState.products, productToSave];
        return { ...prevState, products: newProducts };
    });
    if (state.business.firebaseConfig) {
        await saveProductInSheet(state.business.firebaseConfig, productToSave);
        await bumpVersion();
    }
  }, [state.business.firebaseConfig]);

  const deleteProduct = useCallback(async (productId: string) => {
      setState(prevState => ({ ...prevState, products: prevState.products.filter(p => p.id !== productId) }));
      if (state.business.firebaseConfig) {
          await deleteProductInSheet(state.business.firebaseConfig, productId);
          await bumpVersion();
      }
  }, [state.business.firebaseConfig]);

  const addPromotion = useCallback(async (promo: Promotion) => {
      setState(prevState => ({
          ...prevState,
          business: { ...prevState.business, promotions: [...prevState.business.promotions, promo] }
      }));
      if (state.business.firebaseConfig) {
          await savePromotionToSheet(state.business.firebaseConfig, promo);
          await bumpVersion();
      }
  }, [state.business.firebaseConfig]);

  const togglePromotion = useCallback(async (id: string) => {
      const promo = state.business.promotions.find(p => p.id === id);
      if (!promo) return;
      const updatedPromo = { ...promo, isEnabled: !promo.isEnabled };
      
      setState(prevState => ({
          ...prevState,
          business: { 
              ...prevState.business, 
              promotions: prevState.business.promotions.map(p => p.id === id ? updatedPromo : p) 
          }
      }));
      
      if (state.business.firebaseConfig) {
          await savePromotionToSheet(state.business.firebaseConfig, updatedPromo);
          await bumpVersion();
      }
  }, [state.business.promotions, state.business.firebaseConfig]);

  const deletePromotion = useCallback(async (id: string) => {
      setState(prevState => ({
          ...prevState,
          business: { ...prevState.business, promotions: prevState.business.promotions.filter(p => p.id !== id) }
      }));
      if (state.business.firebaseConfig) {
          await deletePromotionFromSheet(state.business.firebaseConfig, id);
          await bumpVersion();
      }
  }, [state.business.firebaseConfig]);

  const saveBanner = useCallback(async (bannerToSave: Banner) => {
    setState(prevState => {
      const exists = prevState.banners.some(b => b.id === bannerToSave.id);
      if (exists) return { ...prevState, banners: prevState.banners.map(b => b.id === bannerToSave.id ? bannerToSave : b) };
      return { ...prevState, banners: [...prevState.banners, bannerToSave] };
    });
    if (state.business.firebaseConfig) {
        await saveBannerToSheet(state.business.firebaseConfig, bannerToSave);
        await bumpVersion();
    }
  }, [state.business.firebaseConfig]);

  const deleteBanner = useCallback(async (bannerId: string) => {
    setState(prevState => ({ ...prevState, banners: prevState.banners.filter(b => b.id !== bannerId) }));
    if (state.business.firebaseConfig) {
        await deleteBannerFromSheet(state.business.firebaseConfig, bannerId);
        await bumpVersion();
    }
  }, [state.business.firebaseConfig]);

  const saveVendor = useCallback((vendorToSave: Vendor) => {
    setState(prevState => {
      const exists = prevState.vendors.some(v => v.id === vendorToSave.id);
      if (exists) return { ...prevState, vendors: prevState.vendors.map(v => v.id === vendorToSave.id ? vendorToSave : v) };
      return { ...prevState, vendors: [...prevState.vendors, vendorToSave] };
    });
  }, []);

  const deleteVendor = useCallback((vendorId: string) => {
    setState(prevState => ({ ...prevState, vendors: prevState.vendors.filter(v => v.id !== vendorId) }));
  }, []);

  const addExpenseCategory = useCallback(async (category: string, type: ExpenseType = 'fixed', monthlyAmount?: number) => {
    if (!category) return;
    const updatedCategories = [...(state.business.expenseCategories || []), category];
    const updatedMetadata = {
        ...(state.business.expenseCategoryMetadata || {}),
        [category]: { type, monthlyAmount }
    };
    
    setState(prevState => ({
      ...prevState,
      business: { 
          ...prevState.business, 
          expenseCategories: updatedCategories,
          expenseCategoryMetadata: updatedMetadata
      }
    }));

    if (state.business.firebaseConfig) {
        await saveBusinessInfoToSheet(state.business.firebaseConfig, {
            ...state.business,
            expenseCategories: updatedCategories,
            expenseCategoryMetadata: updatedMetadata
        });
        // saveBusinessInfoToSheet ya llama internamente a bumpVersion/updateDataVersion
    }
  }, [state.business]);

  const deleteExpenseCategory = useCallback(async (categoryToDelete: string) => {
    const updatedCategories = (state.business.expenseCategories || []).filter(c => c !== categoryToDelete);
    
    setState(prevState => ({
      ...prevState,
      business: { ...prevState.business, expenseCategories: updatedCategories }
    }));

    if (state.business.firebaseConfig) {
        await saveBusinessInfoToSheet(state.business.firebaseConfig, {
            ...state.business,
            expenseCategories: updatedCategories
        });
    }
  }, [state.business]);

  const updateProductStock = useCallback((productId: string, newStock: number | null) => {
    setState(prevState => ({
      ...prevState,
      products: prevState.products.map(p => p.id === productId ? { ...p, stock: newStock } : p)
    }));
  }, []);

  const importState = useCallback((jsonContent: string) => {
    try {
      const data = JSON.parse(jsonContent);
      const validation = validateAppState(data);
      if (validation.isValid) {
        setState(data);
        return { success: true };
      } else {
        return { success: false, error: validation.error };
      }
    } catch (e) {
      return { success: false, error: "JSON inválido" };
    }
  }, []);

  const exportState = useCallback(() => {
    return safeStringify(state); 
  }, [state]);

  const resetState = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  return { 
      state, isLoading, error, 
      updateBusiness, addCategory, deleteCategory,
      saveProduct, deleteProduct,
      addPromotion, togglePromotion, deletePromotion,
      saveBanner, deleteBanner,
      saveVendor, deleteVendor,
      updateProductStock, importState, exportState, resetState,
      addExpenseCategory, deleteExpenseCategory
  };
};
