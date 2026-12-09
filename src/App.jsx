
import "./App.css";
import { lazy, Suspense } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import Home from "./Pages/Home";
import Login from "./components/Login/Login";
import Footer from "./components/Footer/Footer";
import ToastContainer from "./components/Toast/ToastContainer";
import ChatWidget from "./components/Chatwidget/Chatwidget"; 
import { useAuth } from "./Context/Context";

const ProductDetails = lazy(() =>
  import("./Pages/ProductDetails/ProductDetails")
);
const Cart = lazy(() => import("./components/Cart/Cart"));
const Checkout = lazy(() => import("./Pages/Checkout/Checkout"));
const OrderSuccess = lazy(() => import("./Pages/OrderSuccess/OrderSuccess"));
const MyOrders = lazy(() => import("./Pages/MyOrders/MyOrders"));

const AdminLayout = lazy(() => import("./Pages/Admin/AdminLayout"));
const Addproduct = lazy(() => import("./Pages/Admin/AddProduct"));
const EditProduct = lazy(() => import("./Pages/Admin/EditProduct"));
const AdminProducts = lazy(() => import("./Pages/Admin/AdminProducts"));
const Dashboard = lazy(() => import("./Pages/Admin/Dashboard"));

const AdminChat = lazy(() => import("./Pages/Admin/AdminChat"));


function App() {
  const { user, showLogin, closeLogin } = useAuth();
  const location = useLocation();

  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <>
      <Navbar />

      {showLogin && <Login onClose={closeLogin} />}

      <Sidebar />

      <Suspense
        fallback={
          <div className="page-loader">
            <div className="spinner"></div>
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Home isShop={true} />} />
          <Route path="/cart" element={<Cart />} />

          <Route
            path="/login"
            element={<Login initialRegister={false} isFullPage={true} />}
          />

          <Route
            path="/register"
            element={<Login initialRegister={true} isFullPage={true} />}
          />

          <Route
            path="/checkout"
            element={user ? <Checkout /> : <Login isFullPage={true} />}
          />

          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/product/:id" element={<ProductDetails />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute user={user}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="add-product" element={<Addproduct />} />
            <Route path="edit-product/:id" element={<EditProduct />} />
            <Route path="chat" element={<AdminChat />} />

            <Route
              path="*"
              element={<Navigate to="/admin/dashboard" replace />}
            />
          </Route>
        </Routes>
      </Suspense>

      {!isAdminPage && <Footer />}

      {user?.role === "user" && <ChatWidget user={user} />}

      <ToastContainer />
    </>
  );
}

export default App;
