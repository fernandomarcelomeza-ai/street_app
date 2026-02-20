import { useState, useEffect } from 'react';
import { TableOrder, CartItem } from '../types';

const TABLE_ORDERS_KEY = 'sm_table_orders_v1';

export const useTableOrders = () => {
  const [tableOrders, setTableOrders] = useState<TableOrder[]>(() => {
    try {
      const stored = localStorage.getItem(TABLE_ORDERS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error("Error loading table orders:", error);
      return [];
    }
  });

  // Efecto para GUARDAR los cambios de estado en localStorage
  useEffect(() => {
    try {
        const currentStored = localStorage.getItem(TABLE_ORDERS_KEY);
        const newStateString = JSON.stringify(tableOrders);
        if (currentStored !== newStateString) {
            localStorage.setItem(TABLE_ORDERS_KEY, newStateString);
        }
    } catch (error) {
        console.error("Error saving table orders:", error);
    }
  }, [tableOrders]);

  // Efecto para ESCUCHAR cambios desde otras pestañas/componentes
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === TABLE_ORDERS_KEY) {
        try {
          const newOrders = event.newValue ? JSON.parse(event.newValue) : [];
          setTableOrders(newOrders);
        } catch (error) {
          console.error("Error parsing stored table orders on event:", error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const addItemsToTable = (tableNumber: string, customerName: string, newItems: CartItem[]) => {
    setTableOrders(prevOrders => {
      const orderExists = prevOrders.some(o => o.tableNumber === tableNumber);
      
      if (orderExists) {
        return prevOrders.map(order => {
          if (order.tableNumber === tableNumber) {
            const updatedItems = [...order.items];
            newItems.forEach(newItem => {
              const existingItemIndex = updatedItems.findIndex(i => i.cartItemId === newItem.cartItemId);
              if (existingItemIndex > -1) {
                updatedItems[existingItemIndex] = {
                  ...updatedItems[existingItemIndex],
                  quantity: updatedItems[existingItemIndex].quantity + newItem.quantity
                };
              } else {
                updatedItems.push(newItem);
              }
            });
            return {
              ...order,
              items: updatedItems,
              customerName: order.customerName || customerName,
            };
          }
          return order;
        });
      } else {
        const newOrder: TableOrder = {
          id: tableNumber,
          tableNumber,
          customerName,
          items: newItems,
          createdAt: Date.now(),
        };
        return [...prevOrders, newOrder].sort((a,b) => a.createdAt - b.createdAt);
      }
    });
  };

  const clearTable = (tableNumber: string) => {
    setTableOrders(prevOrders => prevOrders.filter(o => o.tableNumber !== tableNumber));
  };
  
  return { tableOrders, addItemsToTable, clearTable };
};
