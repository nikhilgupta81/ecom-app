// ============================================================
// App.jsx — Root Component with React Router
// ============================================================
//
// React Router v6 structure:
//   <BrowserRouter>  → enables URL-based navigation
//     <Routes>       → matches current URL to a route
//       <Route>      → renders component when URL matches
//
// ProtectedRoute wraps any page that needs auth.
// ============================================================

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar        from "./components/layout/Navbar";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ChatWidget    from "./components/chat/ChatWidget";

// Pages
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import { Login, Register }   from "./pages/Auth";
import { Cart, Checkout }    from "./pages/CartCheckout";
import { Orders, AdminDashboard, AdminProducts } from "./pages/OrdersAdmin";

export default function App() {
  return (
    // AuthProvider → CartProvider → Router (order matters — auth first)
    <AuthProvider>
      <CartProvider>
        <ToastProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            {/* Public routes */}
            <Route path="/"            element={<Home />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/login"       element={<Login />} />
            <Route path="/register"    element={<Register />} />
            <Route path="/cart"        element={<Cart />} />

            {/* Protected routes — must be logged in */}
            <Route path="/checkout" element={
              <ProtectedRoute><Checkout /></ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute><Orders /></ProtectedRoute>
            } />

            {/* Admin routes — must be admin */}
            <Route path="/admin" element={
              <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
            } />
            <Route path="/admin/products" element={
              <ProtectedRoute adminOnly><AdminProducts /></ProtectedRoute>
            } />

            {/* 404 fallback */}
            <Route path="*" element={
              <div style={{ textAlign: "center", padding: "100px 20px" }}>
                <h1 style={{ fontSize: 60 }}>404</h1>
                <p style={{ color: "#6b7280", marginTop: 8 }}>Page not found</p>
              </div>
            } />
          </Routes>
          <ChatWidget />
        </BrowserRouter>
        </ToastProvider>
      </CartProvider>
    </AuthProvider>
  );
}
