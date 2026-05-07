import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const CartContext = createContext();
const CART_STORAGE_KEY = 'shopping_cart';

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState(() => {
        // Load cart from localStorage on initialization
        try {
            const saved = localStorage.getItem(CART_STORAGE_KEY);
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Error loading cart from localStorage:', error);
            return [];
        }
    });

    // Persist cart to localStorage whenever it changes
    useEffect(() => {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
        } catch (error) {
            console.error('Error saving cart to localStorage:', error);
        }
    }, [cartItems]);

    const addToCart = useCallback((product, quantity) => {
        setCartItems((prevItems) => {
            const existingItem = prevItems.find((item) => item.productId === product.id);
            const stock = Number(product.stock || 0);
            const parsedQuantity = Number(quantity || 1);
            const requestedQuantity = Math.max(Number.isFinite(parsedQuantity) ? parsedQuantity : 1, 1);

            if (existingItem) {
                return prevItems.map((item) =>
                    item.productId === product.id
                        ? { ...item, quantity: stock > 0 ? Math.min(item.quantity + requestedQuantity, stock) : item.quantity + requestedQuantity }
                        : item
                );
            }

            return [...prevItems, {
                productId: product.id,
                productName: product.name,
                price: product.price,
                imageUrl: product.imageUrl,
                quantity: stock > 0 ? Math.min(requestedQuantity, stock) : requestedQuantity,
                stock,
            }];
        });
    }, []);

    const removeFromCart = useCallback((productId) => {
        setCartItems((prevItems) => prevItems.filter((item) => item.productId !== productId));
    }, []);

    const updateQuantity = useCallback((productId, quantity) => {
        const parsedQuantity = Number(quantity || 0);
        const requestedQuantity = Number.isFinite(parsedQuantity) ? parsedQuantity : 0;

        if (requestedQuantity <= 0) {
            removeFromCart(productId);
        } else {
            setCartItems((prevItems) =>
                prevItems.map((item) => {
                    if (item.productId !== productId) return item;

                    const stock = Number(item.stock || 0);
                    const nextQuantity = stock > 0
                        ? Math.min(requestedQuantity, stock)
                        : requestedQuantity;

                    return { ...item, quantity: nextQuantity };
                })
            );
        }
    }, [removeFromCart]);

    const clearCart = useCallback(() => {
        setCartItems([]);
    }, []);

    const getTotalPrice = useCallback(() => {
        return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
    }, [cartItems]);

    const getTotalItems = useCallback(() => {
        return cartItems.reduce((total, item) => total + item.quantity, 0);
    }, [cartItems]);

    const value = {
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotalPrice,
        getTotalItems,
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within CartProvider');
    }
    return context;
};
