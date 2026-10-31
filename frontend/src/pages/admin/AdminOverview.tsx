import type { DashboardData } from "./types";
import { formatCurrency, formatDate } from "../../utils";

type AdminOverviewProps = {
  dashboard: DashboardData;
};

export default function AdminOverview({ dashboard }: AdminOverviewProps) {
  return (
    <div className="page-stack">
      <div className="grid grid--3">
        <article className="card stat-card">
          <p>Total revenue</p>
          <strong>{formatCurrency(dashboard.stats.totalRevenue)}</strong>
        </article>
        <article className="card stat-card">
          <p>Pending orders</p>
          <strong>{dashboard.stats.pendingOrders}</strong>
        </article>
        <article className="card stat-card">
          <p>Registered users</p>
          <strong>{dashboard.stats.totalUsers}</strong>
        </article>
      </div>

      <div className="detail-grid detail-grid--wide">
        <article className="card">
          <h2>Recent orders</h2>
          <div className="order-list">
            {dashboard.recentOrders.map((order) => (
              <article key={order._id} className="order-card">
                <div>
                  <strong>Order #{order._id.slice(-6)}</strong>
                  <p>{formatDate(order.orderDate)}</p>
                </div>
                <div>
                  <p>{order.status}</p>
                  <strong>{formatCurrency(order.totalAmount)}</strong>
                </div>
              </article>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Low stock alerts</h2>
          <div className="order-list">
            {dashboard.lowStockProducts.map((product) => (
              <article key={product._id} className="order-card">
                <div>
                  <strong>{product.title}</strong>
                  <p>{product.brand}</p>
                </div>
                <div>
                  <p>{product.stock} left</p>
                </div>
              </article>
            ))}
          </div>
        </article>
      </div>

      <div className="detail-grid detail-grid--wide">
        <article className="card">
          <h2>Sales trend</h2>
          <div className="bar-chart">
            {dashboard.salesTrend.map((item) => (
              <div key={item.label} className="bar-chart__item">
                <span
                  className="bar-chart__bar"
                  style={{
                    height: `${Math.max(
                      16,
                      dashboard.stats.totalRevenue > 0
                        ? (item.revenue / dashboard.stats.totalRevenue) * 220
                        : 16,
                    )}px`,
                  }}
                />
                <strong>{item.label}</strong>
                <small>{formatCurrency(item.revenue)}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Top categories</h2>
          <div className="order-list">
            {dashboard.topCategories.map((category) => (
              <article key={category.categoryId} className="order-card">
                <div>
                  <strong>{category.name || "Uncategorised"}</strong>
                </div>
                <div>
                  <strong>{category.totalProducts} products</strong>
                </div>
              </article>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
