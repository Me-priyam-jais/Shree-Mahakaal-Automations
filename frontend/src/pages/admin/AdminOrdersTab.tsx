import type { Order } from "../../types";
import { formatCurrency, formatDate } from "../../utils";

type AdminOrdersTabProps = {
  orders: Order[];
  orderDrafts: Record<
    string,
    { status: Order["status"]; paymentStatus: Order["paymentStatus"] }
  >;
  saving: string;
  onDraftChange: (
    orderId: string,
    payload: { status: Order["status"]; paymentStatus: Order["paymentStatus"] },
  ) => void;
  onSave: (orderId: string) => Promise<void>;
};

export default function AdminOrdersTab({
  orders,
  orderDrafts,
  saving,
  onDraftChange,
  onSave,
}: AdminOrdersTabProps) {
  return (
    <article className="card">
      <h2>Order management</h2>
      <div className="admin-list">
        {orders.map((order) => (
          <article key={order._id} className="admin-list__item">
            <div>
              <strong>Order #{order._id.slice(-6)}</strong>
              <p>{formatDate(order.orderDate)}</p>
              <small>{formatCurrency(order.totalAmount)}</small>
            </div>
            <div className="form-grid form-grid--two admin-inline-form">
              <label>
                Status
                <select
                  value={orderDrafts[order._id]?.status || order.status}
                  onChange={(event) =>
                    onDraftChange(order._id, {
                      status: event.target.value as Order["status"],
                      paymentStatus:
                        orderDrafts[order._id]?.paymentStatus || order.paymentStatus,
                    })
                  }
                >
                  {["Pending", "Processing", "Shipped", "Delivered", "Cancelled"].map(
                    (status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Payment
                <select
                  value={orderDrafts[order._id]?.paymentStatus || order.paymentStatus}
                  onChange={(event) =>
                    onDraftChange(order._id, {
                      status: orderDrafts[order._id]?.status || order.status,
                      paymentStatus: event.target.value as Order["paymentStatus"],
                    })
                  }
                >
                  {["Pending", "Paid", "Failed"].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="primary-button"
                disabled={saving === `order-${order._id}`}
                onClick={() => onSave(order._id)}
              >
                {saving === `order-${order._id}` ? "Saving..." : "Save"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </article>
  );
}
