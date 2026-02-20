
import { useState, useEffect, useCallback } from 'react';
import { SaleRecord, ExpenseRecord } from '../types';
import { useAppState } from './useAppState';
import { saveSaleToDb, saveExpenseToDb, fetchFinanceSummary } from '../services/googleSheetsService'; // Updated imports

const FINANCE_KEY = 'sm_finance_v1';

interface FinanceData {
    sales: SaleRecord[];
    expenses: ExpenseRecord[];
}

const INITIAL_FINANCE: FinanceData = {
    sales: [],
    expenses: []
};

export const useFinance = () => {
    const { state } = useAppState();
    const config = state.business.firebaseConfig || state.business.googleSheetUrl;
    
    const [data, setData] = useState<FinanceData>(INITIAL_FINANCE);
    const [stats, setStats] = useState({
        today: { sales: 0, cost: 0, expenses: 0, profit: 0 },
        month: { sales: 0, cost: 0, expenses: 0, profit: 0 },
        year: { sales: 0, cost: 0, expenses: 0, profit: 0 } 
    });

    // Load initial state from cloud if available
    useEffect(() => {
        if (config) {
            const loadFinance = async () => {
                try {
                    const cloudStats = await fetchFinanceSummary(config);
                    if (cloudStats) {
                        setStats({
                            today: { ...cloudStats.today, cost: cloudStats.today.cost || 0 },
                            month: { ...cloudStats.month, cost: cloudStats.month.cost || 0 },
                            year: { ...cloudStats.year, cost: cloudStats.year.cost || 0 }
                        });
                        // Update local lists with recent items from cloud
                        setData({
                            sales: cloudStats.recentSales || [],
                            expenses: cloudStats.recentExpenses || []
                        });
                    }
                } catch (e) {
                    console.error("Failed to load finance stats from cloud", e);
                }
            };
            loadFinance();
        }
    }, [config]);

    const addSale = useCallback(async (sale: Omit<SaleRecord, 'id' | 'date' | 'timestamp'>) => {
        const saleCost = sale.cost || 0;

        // ACTUALIZACIÓN OPTIMISTA LOCAL
        setStats(prev => ({
            ...prev,
            today: {
                ...prev.today,
                sales: prev.today.sales + sale.total,
                cost: prev.today.cost + saleCost,
                profit: prev.today.profit + sale.total - saleCost
            },
            month: {
                ...prev.month,
                sales: prev.month.sales + sale.total,
                cost: prev.month.cost + saleCost,
                profit: prev.month.profit + sale.total - saleCost
            },
            year: {
                ...prev.year,
                sales: prev.year.sales + sale.total,
                cost: prev.year.cost + saleCost,
                profit: prev.year.profit + sale.total - saleCost
            }
        }));

        const newSale: SaleRecord = {
            ...sale,
            id: Date.now().toString(),
            date: new Date().toISOString().split('T')[0],
            timestamp: Date.now()
        };

        setData(prev => ({ ...prev, sales: [newSale, ...prev.sales] }));

        // SAVE TO FIREBASE
        if (config) {
            try {
                await saveSaleToDb(config, newSale);
            } catch (e) {
                console.error("Error saving sale to DB:", e);
            }
        }
    }, [config]);

    const addExpense = useCallback(async (expense: Omit<ExpenseRecord, 'id' | 'date' | 'timestamp'>) => {
        const newExpense: ExpenseRecord = {
            ...expense,
            id: Date.now().toString(),
            date: new Date().toISOString().split('T')[0],
            timestamp: Date.now(),
        };
        
        // Optimistic update
        setData(prev => ({ ...prev, expenses: [newExpense, ...prev.expenses] }));
        
        setStats(prev => ({
            ...prev,
            today: {
                ...prev.today,
                expenses: prev.today.expenses + expense.amount,
                profit: prev.today.profit - expense.amount
            },
            month: {
                ...prev.month,
                expenses: prev.month.expenses + expense.amount,
                profit: prev.month.profit - expense.amount
            },
            year: {
                ...prev.year,
                expenses: prev.year.expenses + expense.amount,
                profit: prev.year.profit - expense.amount
            }
        }));

        // SAVE TO FIREBASE
        if (config) {
            try {
                await saveExpenseToDb(config, newExpense);
            } catch (e) {
                console.error("Error saving expense to DB:", e);
            }
        }
    }, [config]);

    const updateExpense = useCallback(async (updatedExpense: ExpenseRecord) => {
        // Optimistic update
        setData(prev => ({
            ...prev,
            expenses: prev.expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e)
        }));

        // Recalculate stats (This is a simplified recalculation, ideally we should fetch or be more precise)
        // For now, we just update the local list. The stats might be slightly off until reload, 
        // but since we are changing categories mostly, the total profit usually stays the same 
        // unless we change the amount.
        
        // If amount changed, we need to adjust stats
        const oldExpense = data.expenses.find(e => e.id === updatedExpense.id);
        if (oldExpense && oldExpense.amount !== updatedExpense.amount) {
            const diff = updatedExpense.amount - oldExpense.amount;
            setStats(prev => ({
                ...prev,
                today: { ...prev.today, expenses: prev.today.expenses + diff, profit: prev.today.profit - diff },
                month: { ...prev.month, expenses: prev.month.expenses + diff, profit: prev.month.profit - diff },
                year: { ...prev.year, expenses: prev.year.expenses + diff, profit: prev.year.profit - diff }
            }));
        }

        // SAVE TO FIREBASE (Update)
        if (config) {
            try {
                await saveExpenseToDb(config, updatedExpense);
            } catch (e) {
                console.error("Error updating expense in DB:", e);
            }
        }
    }, [config, data.expenses]);

    const deleteSale = useCallback((id: string) => {
       // Future: Deletion from Cloud
    }, []);

    const deleteExpense = useCallback((id: string) => {
       // Future: Deletion from Cloud
    }, []);

    const getStats = useCallback(() => {
        return stats;
    }, [stats]);

    return {
        stats,
        sales: data.sales,
        expenses: data.expenses,
        addSale,
        addExpense,
        updateExpense,
        deleteSale,
        deleteExpense,
        getStats
    };
};
