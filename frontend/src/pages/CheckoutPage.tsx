import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAppContext } from "../context/AppContext";
import type { Address } from "../types";
import { formatCurrency, mergeAddress } from "../utils";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, cartSummary, notify, refreshCart, token, user } = useAppContext();
  const [shippingAddress, setShippingAddress] = useState<Address>(
    mergeAddress(user?.address),
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("Cash on Delivery");
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    setShippingAddress(mergeAddress(user?.address));
  }, [user]);

  useEffect(() => {
    refreshCart().catch(() => {
      notify("error", "Unable to refresh your cart.");
    });
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      notify("error", "Please sign in to place an order.");
      navigate("/login");
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest<{ message: string }>("/orders", {
        method: "POST",
        token,
        body: {
          shippingAddress,
          paymentMethod,
        },
      });

      notify("success", data.message || "Order placed successfully.");
      await refreshCart();
      navigate("/account?tab=orders");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!cart.length) {
    return (
      <section className="empty-state">
        <h1>No items available for checkout</h1>
        <p>Add products to your cart before placing an order.</p>
        <Link to="/catalog" className="primary-button">
          Go to catalogue
        </Link>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-section page-section--tight">
        <h1>Checkout</h1>
        <p>Confirm the delivery address and choose a payment method.</p>
      </section>

      <div className="checkout-layout">
        <form className="card checkout-form" onSubmit={handleSubmit}>
          <h2>Shipping address</h2>
          <div className="form-grid form-grid--two">
            <label>
              Street
              <input
                value={shippingAddress.street}
                onChange={(event) =>
                  setShippingAddress((currentValue) => ({
                    ...currentValue,
                    street: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label>
              City
              <input
                value={shippingAddress.city}
                onChange={(event) =>
                  setShippingAddress((currentValue) => ({
                    ...currentValue,
                    city: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label>
              State
              <input
                value={shippingAddress.state}
                onChange={(event) =>
                  setShippingAddress((currentValue) => ({
                    ...currentValue,
                    state: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label>
              Zip code
              <input
                value={shippingAddress.zipCode}
                onChange={(event) =>
                  setShippingAddress((currentValue) => ({
                    ...currentValue,
                    zipCode: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label>
              Country
              <input
                value={shippingAddress.country}
                onChange={(event) =>
                  setShippingAddress((currentValue) => ({
                    ...currentValue,
                    country: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label>
              Payment method
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
              >
                <option value="Cash on Delivery">Cash on Delivery</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </label>
          </div>

          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Placing order..." : "Place order"}
          </button>
        </form>

        <aside className="card summary-card">
          <h2>Order summary</h2>
          {cart.map((item) => (
            <div key={item.productId} className="summary-row">
              <span>
                {item.product.title} × {item.count}
              </span>
              <strong>{formatCurrency(item.subtotal)}</strong>
            </div>
          ))}
          <div className="summary-row summary-row--total">
            <span>Total</span>
            <strong>{formatCurrency(cartSummary.totalAmount)}</strong>
          </div>
        </aside>
      </div>
    </div>
  );
}
