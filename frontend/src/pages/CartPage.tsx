import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { formatCurrency, getCategoryName } from "../utils";

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    cartSummary,
    clearCart,
    notify,
    refreshCart,
    removeCartItem,
    updateCartItem,
  } = useAppContext();

  useEffect(() => {
    refreshCart().catch(() => {
      notify("error", "Unable to load your cart right now.");
    });
  }, []);

  if (!cart.length) {
    return (
      <section className="empty-state">
        <h1>Your cart is empty</h1>
        <p>Browse the catalogue and add automation products to continue.</p>
        <Link to="/catalog" className="primary-button">
          Explore catalogue
        </Link>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-section page-section--tight">
        <h1>Your cart</h1>
        <p>
          Review selected products, adjust quantities, and proceed to the
          shipping and payment step.
        </p>
      </section>

      <div className="checkout-layout">
        <section className="cart-list">
          {cart.map((item) => (
            <article key={item.productId} className="card cart-card">
              <div className="cart-card__media">
                {item.product.images?.[0]?.url ? (
                  <img src={item.product.images[0].url} alt={item.product.title} />
                ) : (
                  <div className="product-card__placeholder">
                    <span>{item.product.title}</span>
                  </div>
                )}
              </div>
              <div className="cart-card__body">
                <h3>{item.product.title}</h3>
                <p className="cart-card__category">{getCategoryName(item.product)}</p>
                <p>{item.product.brand}</p>
                <p>{formatCurrency(item.product.price)} each</p>
                <div className="cart-card__actions">
                  <div className="quantity-stepper">
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() =>
                        updateCartItem(item.productId, Math.max(item.count - 1, 1))
                      }
                    >
                      -
                    </button>
                    <span>{item.count}</span>
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => updateCartItem(item.productId, item.count + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => removeCartItem(item.productId)}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className="cart-card__price">{formatCurrency(item.subtotal)}</div>
            </article>
          ))}
        </section>

        <aside className="card summary-card">
          <h2>Order summary</h2>
          <div className="summary-row">
            <span>Total items</span>
            <strong>{cartSummary.totalQuantity}</strong>
          </div>
          <div className="summary-row">
            <span>Subtotal</span>
            <strong>{formatCurrency(cartSummary.totalAmount)}</strong>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <strong>Calculated at checkout</strong>
          </div>
          <div className="summary-row summary-row--total">
            <span>Estimated total</span>
            <strong>{formatCurrency(cartSummary.totalAmount)}</strong>
          </div>

          <div className="button-column">
            <button
              type="button"
              className="primary-button"
              onClick={() => navigate("/checkout")}
            >
              Proceed to checkout
            </button>
            <button type="button" className="ghost-button" onClick={clearCart}>
              Clear cart
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
