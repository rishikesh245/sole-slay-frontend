import { useState, useEffect,useCallback, createContext, useContext } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import useNotifications from "./useNotifications";
import { useAuth, useToast } from "../../Context/Context";
import {
  getAdminStats,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
} from "../../api/orderApi";
import {
  FaThLarge,
  FaBoxes,
  FaShoppingCart,
  FaUsers,
  FaChartLine,
  FaCog,
  FaBars,
  FaSearch,
  FaBell,
  FaCrown,
  FaTimes,
  FaStore,
  FaSignOutAlt,
  FaChevronDown,
  FaComments,
} from "react-icons/fa";

import sidebarSneakerImg from "../../assets/image/admin/sidebar-sneaker.png";
import adminAvatarImg from "../../assets/image/admin/admin-avatar.png";
import "./AdminLayout.css";

// Admin Context to share stats and modal actions with nested admin pages
const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

export default function AdminLayout() {
  const { user, token, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  // Modals
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showCustomersModal, setShowCustomersModal] = useState(false);
  const [showSalesModal, setShowSalesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Data States
  const [stats, setStats] = useState({
    productCount: 0,
    orderCount: 0,
    customerCount: 0,
    totalSales: 0,
    recentOrders: [],
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [allOrders, setAllOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await getAdminStats();
      if (res && res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error("ADMIN STATS FETCH ERROR:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

useEffect(() => {

    fetchStats(); 
}, [fetchStats]);

// Real-time admin order notifications.
const {
  notifications,
  unreadCount,
  connected,
  loading: notificationsLoading,
  error: notificationError,
  soundEnabled,
  enableSound,
  markAsRead,
  markAllAsRead,
  reconnect,
} = useNotifications(
  user?.role === "admin" ? token : "",
  (notification) => {
    // Display existing Sole Slay toast.
    showToast(notification.message, "success", 5000);

    // Refresh dashboard statistics.
    fetchStats();

    // Refresh order data if an associated modal is open.
    if (showOrdersModal || showCustomersModal) {
      getAllOrdersAdmin()
        .then((res) => {
          setAllOrders(res.data || []);
        })
        .catch((err) => {
          console.error("LIVE ORDER REFRESH ERROR:", err);
        });
    }
  }
);

// Access connected AFTER initializing the hook.
  useEffect(() => {
    if (connected) {
    fetchStats();
    }
  }, [connected, fetchStats]);




  const openOrdersModal = () => {
    setShowOrdersModal(true);
    setOrdersLoading(true);
    getAllOrdersAdmin()
      .then((res) => {
        setAllOrders(res.data || []);
      })
      .catch((err) => {
        console.error("FETCH ALL ORDERS ERROR:", err);
      })
      .finally(() => {
        setOrdersLoading(false);
      });
  };

  const openCustomersModal = () => {
    setShowCustomersModal(true);
    if (allOrders.length === 0) {
      setOrdersLoading(true);
      getAllOrdersAdmin()
        .then((res) => {
          setAllOrders(res.data || []);
        })
        .catch((err) => {
          console.error("FETCH ORDERS FOR CUSTOMERS ERROR:", err);
        })
        .finally(() => {
          setOrdersLoading(false);
        });
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Extract unique customers from orders + registered accounts
  const uniqueCustomers = Array.from(
    new Map(
      allOrders
        .filter((ord) => ord.email)
        .map((ord) => [
          ord.email,
          {
            name: ord.name,
            email: ord.email,
            mobile: ord.mobile,
            address: ord.address,
            ordersCount: allOrders.filter((o) => o.email === ord.email).length,
            totalSpent: allOrders
              .filter((o) => o.email === ord.email)
              .reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
          },
        ])
    ).values()
  );

  const isCurrent = (path) => {
    if (path === "/admin/dashboard") {
      return (
        location.pathname === "/admin/dashboard" ||
        location.pathname === "/admin"
      );
    }
    return location.pathname.startsWith(path);
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setStatusUpdatingId(orderId);
    try {
      await updateOrderStatusAdmin(orderId, newStatus);
      setAllOrders((prevOrders) =>
        prevOrders.map((ord) =>
          ord.id === orderId ? { ...ord, status: newStatus } : ord
        )
      );
      setStats((prevStats) => ({
        ...prevStats,
        recentOrders: (prevStats.recentOrders || []).map((ord) =>
          ord.id === orderId ? { ...ord, status: newStatus } : ord
        ),
      }));
      showToast(`Order #${orderId} status changed to ${newStatus}!`, "success");
    } catch (err) {
      console.error("STATUS UPDATE ERROR:", err);
      showToast(
        err.response?.data?.message || "Failed to update order status.",
        "error"
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const adminContextValue = {
    stats,
    statsLoading,
    refreshStats: fetchStats,
    openOrdersModal,
    openCustomersModal,
    openSalesModal: () => setShowSalesModal(true),
    openSettingsModal: () => setShowSettingsModal(true),
    searchTerm,
    setSearchTerm,
    allOrders,
    ordersLoading,
    handleStatusChange,
    statusUpdatingId,
  };

  const adminDisplayName = user?.name || "Rishikesh S";

  return (
    <AdminContext.Provider value={adminContextValue}>
      <div className={`admin-app-container ${sidebarOpen ? "sidebar-expanded" : "sidebar-compact"}`}>
        {/* =========================================
            LEFT SIDEBAR
        ========================================= */}
        <aside className="admin-sidebar">
          {/* BRAND LOGO */}
          <div className="admin-sidebar-brand" onClick={() => navigate("/admin/dashboard")}>
            <div className="admin-brand-icon-wrapper">
              <FaCrown className="admin-crown-icon" />
              <div className="admin-brand-letter">S</div>
            </div>
            <div className="admin-brand-text">
              <h2>SOLE SLAY</h2>
              <span className="admin-brand-tagline">Step in Style</span>
            </div>
          </div>

          {/* NAVIGATION MENU */}
          <nav className="admin-sidebar-nav">
            <Link
              to="/admin/dashboard"
              className={`admin-nav-item ${isCurrent("/admin/dashboard") ? "active" : ""}`}
            >
              <div className="admin-nav-icon">
                <FaThLarge />
              </div>
              <span className="admin-nav-label">Dashboard</span>
            </Link>

            <Link
              to="/admin/products"
              className={`admin-nav-item ${
                isCurrent("/admin/products") ||
                isCurrent("/admin/add-product") ||
                isCurrent("/admin/edit-product")
                  ? "active"
                  : ""
              }`}
            >
              <div className="admin-nav-icon">
                <FaBoxes />
              </div>
              <span className="admin-nav-label">Products</span>
            </Link>

            <button
              type="button"
              className="admin-nav-item"
              onClick={openOrdersModal}
            >
              <div className="admin-nav-icon">
                <FaShoppingCart />
              </div>
              <span className="admin-nav-label">Orders</span>
              {stats.orderCount > 0 && (
                <span className="admin-nav-badge">{stats.orderCount}</span>
              )}
            </button>

            <button
              type="button"
              className="admin-nav-item"
              onClick={openCustomersModal}
            >
              <div className="admin-nav-icon">
                <FaUsers />
              </div>
              <span className="admin-nav-label">Customers</span>
            </button>

            <Link
             to="/admin/chat"
            className={`admin-nav-item ${
            isCurrent("/admin/chat") ? "active" : ""
            }`}
            >
            <div className="admin-nav-icon">
              <FaComments />
            </div>
            <span className="admin-nav-label">Customer Chat</span>
            </Link>

            <button
              type="button"
              className="admin-nav-item"
              onClick={() => setShowSalesModal(true)}
            >
              <div className="admin-nav-icon">
                <FaChartLine />
              </div>
              <span className="admin-nav-label">Sales</span>
            </button>

            <button
              type="button"
              className="admin-nav-item"
              onClick={() => setShowSettingsModal(true)}
            >
              <div className="admin-nav-icon">
                <FaCog />
              </div>
              <span className="admin-nav-label">Settings</span>
            </button>
          </nav>

          {/* BOTTOM SNEAKER CARD */}
          <div className="admin-sidebar-showcase-card">
            <div className="admin-showcase-image-wrapper">
              <img
                src={sidebarSneakerImg}
                alt="Sole Slay High-Top Sneaker"
                className="admin-sidebar-sneaker"
              />
            </div>
            <p className="admin-showcase-caption">Dream · Shop · Slay</p>
          </div>
        </aside>

        {/* =========================================
            RIGHT MAIN WRAPPER
        ========================================= */}
        <div className="admin-main-wrapper">
          {/* TOP ADMIN HEADER */}
          <header className="admin-top-header">
            <div className="admin-header-left">
              <button
                type="button"
                className="admin-menu-toggle-btn"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle sidebar"
                title="Toggle sidebar navigation"
              >
                <FaBars />
              </button>

              <div className="admin-search-pill">
                <FaSearch className="admin-search-icon" />
                <input
                  type="text"
                  placeholder="Search anything..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="admin-search-clear"
                    onClick={() => setSearchTerm("")}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div className="admin-header-right">

              {/* NOTIFICATIONS */}


<div className="admin-header-action-wrapper">
  <button
    type="button"
    className="admin-icon-btn admin-notification-btn"
    onClick={() => setNotificationsOpen((prev) => !prev)}
    aria-label={`Notifications, ${unreadCount} unread`}
    aria-expanded={notificationsOpen}
    title="Notifications"
  >
    <FaBell />

    {unreadCount > 0 && (
      <span className="admin-notification-count">
        {unreadCount > 99 ? "99+" : unreadCount}
      </span>
    )}
  </button>

  {notificationsOpen && (
    <div className="admin-dropdown-menu admin-notifications-dropdown">

      {/* Notification header */}
      <div className="admin-dropdown-title">
        Notifications ({unreadCount})
      </div>

      {/* Connection status */}
      <div className="admin-notification-status">
        <span
          className={`notification-status-dot ${
            connected ? "online" : "offline"
          }`}
        />

        <span>
          {connected ? "Live notifications" : "Disconnected"}
        </span>

        {!connected && (
          <button type="button" onClick={reconnect}>
            Reconnect
          </button>
        )}
      </div>

      {/* Notification actions */}
      <div className="admin-notification-actions">
        <button
          type="button"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          Mark all as read
        </button>

        <button
          type="button"
          onClick={enableSound}
          disabled={soundEnabled}
        >
          {soundEnabled ? "Sound enabled" : "Enable sound"}
        </button>
      </div>

      {/* Error message */}
      {notificationError && (
        <p className="admin-notification-error">
          {notificationError}
        </p>
      )}

      {/* Notification history */}
      <div className="admin-notification-list">

        {notificationsLoading ? (
          <p className="admin-notification-empty">
            Loading notifications...
          </p>
        ) : notifications.length === 0 ? (
          <div className="admin-notification-empty">
            <FaBell />
            <p>No notifications yet</p>
            <small>New customer orders will appear here.</small>
          </div>
        ) : (
          notifications.map((notification) => (
            <button
              type="button"
              key={notification.id}
              className={`admin-notification-item ${
                !notification.isRead ? "unread" : ""
              }`}
              onClick={() => {
                if (!notification.isRead) {
                  markAsRead(notification.id);
                }

                setNotificationsOpen(false);
                openOrdersModal();
              }}
            >
              <FaShoppingCart className="notif-cart" />

              <div className="admin-notification-content">
                <strong>{notification.title}</strong>

                <p>{notification.message}</p>

                <small>
                  {new Date(
                    notification.createdAt
                  ).toLocaleString("en-IN")}
                </small>
              </div>

              {!notification.isRead && (
                <span className="admin-notification-unread-dot" />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  )}
</div>


              {/* ADMIN USER PROFILE */}
              <div className="admin-profile-container">
                <button
                  type="button"
                  className="admin-profile-pill"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                >
                  <img
                    src={adminAvatarImg}
                    alt={adminDisplayName}
                    className="admin-profile-avatar"
                  />
                  <span className="admin-profile-name">{adminDisplayName}</span>
                  <FaChevronDown className="admin-profile-chevron" />
                </button>

                {userDropdownOpen && (
                  <div className="admin-dropdown-menu admin-user-dropdown">
                    <div className="admin-user-info-card">
                      <div className="admin-user-title">{adminDisplayName}</div>
                      <span className="admin-role-badge">Super Admin</span>
                    </div>

                    <div className="admin-dropdown-divider"></div>

                    <button
                      type="button"
                      className="admin-dropdown-item"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        navigate("/");
                      }}
                    >
                      <FaStore />
                      <span>View Live Store</span>
                    </button>

                    <button
                      type="button"
                      className="admin-dropdown-item"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        navigate("/admin/products");
                      }}
                    >
                      <FaBoxes />
                      <span>Manage Products</span>
                    </button>

                    <button
                      type="button"
                      className="admin-dropdown-item"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        openOrdersModal();
                      }}
                    >
                      <FaShoppingCart />
                      <span>Customer Orders</span>
                    </button>

                    <div className="admin-dropdown-divider"></div>

                    <button
                      type="button"
                      className="admin-dropdown-item logout-item"
                      onClick={handleLogout}
                    >
                      <FaSignOutAlt />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MAIN PAGE OUTLET (Dashboard / Products / Add / Edit) */}
          <main className="admin-page-content">
            <Outlet />
          </main>
        </div>

        {/* =========================================
            GLOBAL CUSTOMER ORDERS MODAL
        ========================================= */}
        {showOrdersModal && (
          <div
            className="admin-modal-backdrop"
            onClick={() => setShowOrdersModal(false)}
          >
            <div
              className="admin-modal-window"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal-head">
                <div className="admin-modal-title-group">
                  <div className="admin-modal-badge-icon">
                    <FaShoppingCart />
                  </div>
                  <div>
                    <h3>Customer Orders</h3>
                    <p>Total {allOrders.length} orders recorded in database</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setShowOrdersModal(false)}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="admin-modal-body">
                {ordersLoading ? (
                  <div className="admin-modal-loading">
                    <div className="admin-spinner"></div>
                    <p>Loading real-time customer orders...</p>
                  </div>
                ) : allOrders.length === 0 ? (
                  <div className="admin-modal-empty">
                    <p>No customer orders placed yet.</p>
                  </div>
                ) : (
                  <div className="admin-table-container">
                    <table className="admin-luxury-table">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Customer</th>
                          <th>Contact Details</th>
                          <th>Items Ordered</th>
                          <th>Total Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allOrders.map((ord) => (
                          <tr key={ord.id}>
                            <td>
                              <span className="admin-order-id-chip">#{ord.id}</span>
                            </td>
                            <td>
                              <strong>{ord.name}</strong>
                              <div className="admin-order-subtext">{ord.address}</div>
                            </td>
                            <td>
                              <div>{ord.email}</div>
                              <div className="admin-order-subtext">{ord.mobile}</div>
                            </td>
                            <td>
                              <div className="admin-items-chip-list">
                                {ord.OrderItems?.map((it) => (
                                  <span key={it.id} className="admin-item-tag">
                                    {it.product_name} (UK {it.size || "7"}) × {it.quantity}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td>
                              <strong className="admin-order-price">
                                ₹{Number(ord.total_amount).toLocaleString("en-IN", {
                                  minimumFractionDigits: 2,
                                })}
                              </strong>
                            </td>
                            <td>
                              <div className="admin-status-control-cell">
                                <select
                                  className={`admin-status-select ${(ord.status || "Pending").toLowerCase()}`}
                                  value={ord.status || "Pending"}
                                  disabled={statusUpdatingId === ord.id}
                                  onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                                  title="Change order status"
                                >
                                  <option value="Pending">⏳ Pending</option>
                                  <option value="Confirmed">✅ Confirmed</option>
                                  <option value="Shipped">🚚 Shipped</option>
                                  <option value="Delivered">📦 Delivered</option>
                                  <option value="Cancelled">❌ Cancelled</option>
                                </select>
                                {ord.status === "Pending" && (
                                  <button
                                    type="button"
                                    className="admin-quick-confirm-btn"
                                    disabled={statusUpdatingId === ord.id}
                                    onClick={() => handleStatusChange(ord.id, "Confirmed")}
                                    title="Click to Confirm Order immediately"
                                  >
                                    ✓ Confirm
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            GLOBAL CUSTOMERS MODAL
        ========================================= */}
        {showCustomersModal && (
          <div
            className="admin-modal-backdrop"
            onClick={() => setShowCustomersModal(false)}
          >
            <div
              className="admin-modal-window"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal-head">
                <div className="admin-modal-title-group">
                  <div className="admin-modal-badge-icon users-icon-badge">
                    <FaUsers />
                  </div>
                  <div>
                    <h3>Registered Customers & Accounts</h3>
                    <p>
                      {stats.customerCount} registered customer accounts in store
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setShowCustomersModal(false)}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="admin-modal-body">
                {uniqueCustomers.length === 0 ? (
                  <div className="admin-modal-empty">
                    <p>Registered accounts: {stats.customerCount}</p>
                    <small>Customer profiles will display as orders are placed.</small>
                  </div>
                ) : (
                  <div className="admin-table-container">
                    <table className="admin-luxury-table">
                      <thead>
                        <tr>
                          <th>Customer Name</th>
                          <th>Email</th>
                          <th>Mobile</th>
                          <th>Orders Placed</th>
                          <th>Lifetime Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {uniqueCustomers.map((cust, idx) => (
                          <tr key={idx}>
                            <td>
                              <strong>{cust.name}</strong>
                              <div className="admin-order-subtext">{cust.address}</div>
                            </td>
                            <td>{cust.email}</td>
                            <td>{cust.mobile}</td>
                            <td>
                              <span className="admin-item-tag">
                                {cust.ordersCount} order{cust.ordersCount !== 1 ? "s" : ""}
                              </span>
                            </td>
                            <td>
                              <strong className="admin-order-price">
                                ₹{cust.totalSpent.toLocaleString("en-IN", {
                                  minimumFractionDigits: 2,
                                })}
                              </strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            GLOBAL SALES OVERVIEW MODAL
        ========================================= */}
        {showSalesModal && (
          <div
            className="admin-modal-backdrop"
            onClick={() => setShowSalesModal(false)}
          >
            <div
              className="admin-modal-window"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal-head">
                <div className="admin-modal-title-group">
                  <div className="admin-modal-badge-icon sales-icon-badge">
                    <FaChartLine />
                  </div>
                  <div>
                    <h3>Sales & Revenue Analytics</h3>
                    <p>Real-time transaction tracking from SQLite backend</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setShowSalesModal(false)}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="admin-modal-body">
                <div className="admin-sales-summary-grid">
                  <div className="sales-metric-tile">
                    <span className="sales-metric-title">Gross Revenue</span>
                    <strong className="sales-metric-val">
                      ₹{Number(stats.totalSales || 0).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </strong>
                    <span className="sales-metric-note">Lifetime verified sales</span>
                  </div>
                  <div className="sales-metric-tile">
                    <span className="sales-metric-title">Total Orders Placed</span>
                    <strong className="sales-metric-val">{stats.orderCount}</strong>
                    <span className="sales-metric-note">Completed checkouts</span>
                  </div>
                  <div className="sales-metric-tile">
                    <span className="sales-metric-title">Average Order Value</span>
                    <strong className="sales-metric-val">
                      ₹{stats.orderCount > 0
                        ? (stats.totalSales / stats.orderCount).toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : "0.00"}
                    </strong>
                    <span className="sales-metric-note">Per checkout transaction</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            GLOBAL SETTINGS MODAL
        ========================================= */}
        {showSettingsModal && (
          <div
            className="admin-modal-backdrop"
            onClick={() => setShowSettingsModal(false)}
          >
            <div
              className="admin-modal-window"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal-head">
                <div className="admin-modal-title-group">
                  <div className="admin-modal-badge-icon">
                    <FaCog />
                  </div>
                  <div>
                    <h3>Store Settings</h3>
                    <p>Configure Sole Slay e-commerce administration</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setShowSettingsModal(false)}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="admin-modal-body">
                <div className="admin-settings-section">
                  <h4>Store Information</h4>
                  <div className="settings-field">
                    <label>Store Name</label>
                    <input type="text" readOnly value="Sole Slay" />
                  </div>
                  <div className="settings-field">
                    <label>Admin User</label>
                    <input type="text" readOnly value={adminDisplayName} />
                  </div>
                  <div className="settings-field">
                    <label>Currency</label>
                    <input type="text" readOnly value="INR (₹)" />
                  </div>
                  <div className="settings-field">
                    <label>Email Notification Service</label>
                    <input type="text" readOnly value="EmailJS (service_t54irft / default_service)" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminContext.Provider>
  );
}
