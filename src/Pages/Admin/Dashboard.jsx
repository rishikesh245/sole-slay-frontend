import { useNavigate } from "react-router-dom";
import { useAuth } from "../../Context/Context";
import { useAdmin } from "./AdminLayout";
import {
  FaBoxOpen,
  FaShoppingCart,
  FaUsers,
  FaRupeeSign,
  FaArrowRight,
  FaBolt,
  FaChartBar,
  FaBoxes,
} from "react-icons/fa";

import heroPodiumImg from "../../assets/image/admin/hero-sneakers-podium.png";
import emptyBagImg from "../../assets/image/admin/empty-bag.png";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    stats,
    statsLoading,
    openOrdersModal,
    openCustomersModal,
    openSalesModal,
    handleStatusChange,
    statusUpdatingId,
  } = useAdmin();

  const adminFirstName = user?.name ? user.name.split(" ")[0] : "Rishikesh";

  return (
    <div className="admin-dashboard-view">
      {/* =========================================
          WELCOME HERO CARD
      ========================================= */}
      <section className="dashboard-hero-card">
        <div className="hero-text-content">
          <span className="hero-subtitle">Welcome Back,</span>
          <h1 className="hero-greeting">
            {adminFirstName}! <span className="hero-wave">👋</span>
          </h1>
          <p className="hero-desc">
            Here's what's happening with your store today.
          </p>
        </div>

        {/* HERO SNEAKER PODIUM WITH ORANGE WAVES */}
        <div className="hero-visual-podium">
          <div className="hero-dot-pattern"></div>
          <div className="hero-orange-circle-outer"></div>
          <div className="hero-orange-circle-inner"></div>
          <img
            src={heroPodiumImg}
            alt="Sole Slay Sneaker on Podium"
            className="hero-podium-sneaker-img"
          />
        </div>
      </section>

      {/* =========================================
          4 STAT METRIC CARDS
      ========================================= */}
      <section className="dashboard-stat-grid">
        {/* PRODUCTS */}
        <div
          className="luxury-stat-card"
          onClick={() => navigate("/admin/products")}
          title="Manage product inventory"
        >
          <div className="stat-card-top">
            <div className="stat-icon-badge products-badge">
              <FaBoxOpen />
            </div>
            <div className="stat-info-group">
              <span className="stat-label">Products</span>
              <strong className="stat-value">
                {statsLoading ? "..." : stats.productCount}
              </strong>
            </div>
          </div>
          <div className="stat-card-bottom">
            <span>Manage inventory</span>
            <div className="stat-arrow-btn">
              <FaArrowRight />
            </div>
          </div>
        </div>

        {/* ORDERS */}
        <div
          className="luxury-stat-card"
          onClick={openOrdersModal}
          title="View customer orders"
        >
          <div className="stat-card-top">
            <div className="stat-icon-badge orders-badge">
              <FaShoppingCart />
            </div>
            <div className="stat-info-group">
              <span className="stat-label">Orders</span>
              <strong className="stat-value">
                {statsLoading ? "..." : stats.orderCount}
              </strong>
            </div>
          </div>
          <div className="stat-card-bottom">
            <span>View customer orders</span>
            <div className="stat-arrow-btn">
              <FaArrowRight />
            </div>
          </div>
        </div>

        {/* CUSTOMERS */}
        <div
          className="luxury-stat-card"
          onClick={openCustomersModal}
          title="View registered customer accounts"
        >
          <div className="stat-card-top">
            <div className="stat-icon-badge customers-badge">
              <FaUsers />
            </div>
            <div className="stat-info-group">
              <span className="stat-label">Customers</span>
              <strong className="stat-value">
                {statsLoading ? "..." : stats.customerCount}
              </strong>
            </div>
          </div>
          <div className="stat-card-bottom">
            <span>Registered accounts</span>
            <div className="stat-arrow-btn">
              <FaArrowRight />
            </div>
          </div>
        </div>

        {/* TOTAL SALES */}
        <div
          className="luxury-stat-card"
          onClick={openSalesModal}
          title="Track total verified revenue"
        >
          <div className="stat-card-top">
            <div className="stat-icon-badge sales-badge">
              <FaRupeeSign />
            </div>
            <div className="stat-info-group">
              <span className="stat-label">Total Sales</span>
              <strong className="stat-value">
                {statsLoading
                  ? "..."
                  : `₹${Number(stats.totalSales || 0).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`}
              </strong>
            </div>
          </div>
          <div className="stat-card-bottom">
            <span>Track revenue</span>
            <div className="stat-arrow-btn">
              <FaArrowRight />
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          QUICK ACTIONS BAR
      ========================================= */}
      <section className="dashboard-action-section">
        <div className="section-header-row">
          <div className="section-title-wrapper">
            <FaBolt className="quick-action-lightning" />
            <h2>Quick Actions</h2>
          </div>
          <button
            type="button"
            className="section-aux-link"
            onClick={() => navigate("/admin/products")}
          >
            Get things done faster <FaArrowRight className="inline-arrow" />
          </button>
        </div>

        <div className="quick-actions-row">
          <button
            type="button"
            className="action-btn-pill-orange"
            onClick={() => navigate("/admin/add-product")}
          >
            <span className="action-plus-sym">+</span>
            <span>Add Product</span>
          </button>

          <button
            type="button"
            className="action-btn-outline-card"
            onClick={() => navigate("/admin/products")}
          >
            <FaBoxes className="action-outline-icon" />
            <span>Manage Products</span>
          </button>

          <button
            type="button"
            className="action-btn-outline-card"
            onClick={openOrdersModal}
          >
            <FaShoppingCart className="action-outline-icon" />
            <span>View Customer Orders</span>
          </button>
        </div>
      </section>

      {/* =========================================
          RECENT ORDER ACTIVITY
      ========================================= */}
      <section className="dashboard-activity-section">
        <div className="section-header-row">
          <div className="section-title-wrapper">
            <FaChartBar className="activity-chart-icon" />
            <h2>Recent Order Activity</h2>
          </div>
          <button
            type="button"
            className="section-aux-link"
            onClick={openOrdersModal}
          >
            View All <FaArrowRight className="inline-arrow" />
          </button>
        </div>

        <div className="activity-container-card">
          {statsLoading ? (
            <div className="activity-loading-state">
              <div className="admin-spinner"></div>
              <p>Loading real-time activity...</p>
            </div>
          ) : stats.recentOrders && stats.recentOrders.length > 0 ? (
            <div className="recent-orders-luxury-list">
              {stats.recentOrders.map((ord) => (
                <div
                  className="recent-order-tile"
                  key={ord.id}
                  onClick={openOrdersModal}
                >
                  <div className="order-tile-left">
                    <span className="order-tile-badge">#{ord.id}</span>
                    <div className="order-tile-details">
                      <strong>{ord.name}</strong>
                      <span className="order-tile-items-text">
                        {ord.OrderItems?.length || 0} item
                        {ord.OrderItems?.length !== 1 ? "s" : ""}
                        {ord.OrderItems?.[0]?.product_name
                          ? ` · ${ord.OrderItems[0].product_name}`
                          : ""}
                      </span>
                    </div>
                  </div>

                  <div className="order-tile-right" onClick={(e) => e.stopPropagation()}>
                    <span className="order-tile-amount">
                      ₹{Number(ord.total_amount).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                    <select
                      className={`admin-status-select mini ${(ord.status || "Pending").toLowerCase()}`}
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
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-activity-layout">
              <img
                src={emptyBagImg}
                alt="No orders yet"
                className="empty-activity-bag-img"
              />
              <div className="empty-flanking-line-wrapper">
                <span className="flanking-line"></span>
                <span className="empty-label-text">
                  No recent orders found in database.
                </span>
                <span className="flanking-line"></span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
