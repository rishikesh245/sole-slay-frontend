import "./Navbar.css";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth, useCart, useProducts, useUI } from "../../Context/Context.jsx";
import {
  FaSearch,
  FaShoppingCart,
  FaUser,
  FaShoePrints,
  FaBars,
  FaThLarge,
} from "react-icons/fa";

function Navbar({
  setSidebarOpen: propSetSidebarOpen,
  searchTerm: propSearchTerm,
  setSearchTerm: propSetSearchTerm,
  setShowLogin: propSetShowLogin,
  user: propUser,
}) {
  const { user: authUser, logout, openLogin, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const { searchTerm: storeSearchTerm, setSearchTerm: setStoreSearchTerm } =
    useProducts();
  const { setSidebarOpen: setStoreSidebarOpen } = useUI();

  const user = propUser !== undefined ? propUser : authUser;
  const searchTerm =
    propSearchTerm !== undefined ? propSearchTerm : storeSearchTerm;
  const setSearchTerm = propSetSearchTerm || setStoreSearchTerm;
  const handleOpenLogin = propSetShowLogin
    ? () => propSetShowLogin(true)
    : openLogin;
  const handleOpenSidebar = propSetSidebarOpen
    ? () => propSetSidebarOpen(true)
    : () => setStoreSidebarOpen(true);

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (val.trim() && location.pathname !== "/" && location.pathname !== "/shop") {
      navigate("/shop");
    }
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  };

  // If in Admin panel, hide consumer navbar (Admin has its own dedicated luxury header and sidebar)
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav className="navbar">
      {/* LEFT */}
      <div className="navbar-left">
        <button
          type="button"
          className="menu-btn"
          onClick={handleOpenSidebar}
          aria-label="Toggle navigation drawer"
        >
          <FaBars />
        </button>

        <Link to="/" className="logo-link">
          <div className="logo">
            <FaShoePrints className="logo-icon" />
            <h1>𝕊𝕆𝕃𝔼 𝕊𝕃𝔸𝕐</h1>
          </div>
        </Link>
      </div>

      {/* CENTER */}
      <div className="navbar-center">
        <Link to="/" className="nav-item">
          Home
        </Link>

        <Link to="/shop" className="nav-item">
          Shop
        </Link>

        <Link to="/my-orders" className="nav-item">
          My Orders
        </Link>

        <div className="search-box">
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search products in real time..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
          {searchTerm && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchTerm("")}
              title="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* RIGHT */}
      <div className="navbar-actions">
        {/* RETURN TO ADMIN DASHBOARD (When admin is viewing the store) */}
        {isAdmin && (
          <Link
            to="/admin/dashboard"
            className="nav-admin-dashboard-btn"
            title="Return to Admin Dashboard"
          >
            <FaThLarge className="nav-admin-dashboard-icon" />
            <span>Dashboard</span>
          </Link>
        )}

        {/* CART WITH REAL-TIME BADGE */}
        <Link to="/cart" className="cart-link" aria-label="Shopping Cart">
          <div className="cart-icon">
            <FaShoppingCart />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </div>
        </Link>

        {/* USER PROFILE & DROPDOWN */}
        {user ? (
          <div className="user-menu-container">
            <button
              type="button"
              className="logged-user"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
            >
              <FaUser />
              <span>Hi, {user.name}</span>
              <span className="dropdown-arrow">▾</span>
            </button>

            {userMenuOpen && (
              <div className="user-dropdown">
                <div className="dropdown-user-name">
                  <FaUser />
                  <span>{user.name}</span>
                </div>
                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="dropdown-admin-link"
                    onClick={() => setUserMenuOpen(false)}
                    style={{
                      color: "#ea580c",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 14px",
                      textDecoration: "none",
                    }}
                  >
                    👑 Admin Dashboard
                  </Link>
                )}
                <button type="button" onClick={handleLogout}>
                  ↪ Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="user-icon"
            onClick={handleOpenLogin}
            aria-label="Login or Sign up"
          >
            <FaUser />
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
