// ============================================================
// CartContext.jsx — Global Shopping Cart State
// ============================================================
//
// Cart is stored in localStorage so it persists across page reloads.
// Each cart item: { _id, name, image, price, quantity }
// ============================================================

import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  // Read straight from localStorage in the initializer. Doing this here (rather
  // than in a mount effect) avoids a race where the save-effect below would
  // write the initial empty [] back over the saved cart — which, under React
  // StrictMode's double-mount in dev, wiped the cart on every reload.
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ecom_cart")) || []; }
    catch { return []; }
  });

  // Save to localStorage whenever cart changes
  useEffect(() => {
    localStorage.setItem("ecom_cart", JSON.stringify(cart));
  }, [cart]);

  // Add item or increase quantity if already in cart
  const addToCart = (product, qty = 1) => {
    setCart((prev) => {
      const exists = prev.find((i) => i._id === product._id);
      if (exists) {
        // Update quantity — don't exceed stock
        return prev.map((i) =>
          i._id === product._id
            ? { ...i, quantity: Math.min(i.quantity + qty, product.stock) }
            : i
        );
      }
      // Add new item
      return [...prev, { ...product, quantity: qty }];
    });
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i._id !== productId));
  };

  // Update specific item quantity
  const updateQuantity = (productId, qty) => {
    if (qty <= 0) return removeFromCart(productId);
    setCart((prev) =>
      prev.map((i) => (i._id === productId ? { ...i, quantity: qty } : i))
    );
  };

  // Clear entire cart (called after order placed)
  const clearCart = () => setCart([]);

  // Derived values
  const itemCount    = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount  = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, itemCount, totalAmount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
