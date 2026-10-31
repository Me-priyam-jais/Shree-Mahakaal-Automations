import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import ProductCard from "../components/ProductCard";
import { defaultAddress, useAppContext } from "../context/AppContext";
import type { Address, Order, Product } from "../types";
import { formatCurrency, formatDate, mergeAddress } from "../utils";

type AccountTab = "overview" | "profile" | "address" | "security" | "orders" | "favourites";

export default function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    favourites,
    notify,
    token,
    updateAddress,
    updatePassword,
    updateProfile,
    user,
  } = useAppContext();
  const activeTab = (searchParams.get("tab") as AccountTab | null) || "overview";
  const [orders, setOrders] = useState<Order[]>([]);
  const [favouriteProducts, setFavouriteProducts] = useState<Product[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<string>("");
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    avatarUrl: user?.avatar?.url || "",
  });
  const [addressForm, setAddressForm] = useState<Address>(mergeAddress(user?.address));
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      email: user?.email || "",
      avatarUrl: user?.avatar?.url || "",
    });
    setAddressForm(mergeAddress(user?.address));
  }, [user]);

  useEffect(() => {
    const loadWorkspace = async () => {
      if (!token) {
        return;
      }

      setLoadingWorkspace(true);

      try {
        const [ordersResponse, favouritesResponse] = await Promise.all([
          apiRequest<{ orders: Order[] }>("/orders/my", { token }),
          apiRequest<{ favourites: Product[] }>("/users/favourites", { token }),
        ]);

        setOrders(ordersResponse.orders || []);
        setFavouriteProducts(favouritesResponse.favourites || []);
      } catch (error) {
        notify("error", "Unable to load your account workspace right now.");
      } finally {
        setLoadingWorkspace(false);
      }
    };

    loadWorkspace().catch(() => {
      setLoadingWorkspace(false);
    });
  }, [favourites.length, notify, token]);

  const switchTab = (tab: AccountTab) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", tab);
    setSearchParams(nextParams);
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("profile");

    try {
      await updateProfile(profileForm);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to update profile.");
    } finally {
      setSubmitting("");
    }
  };

  const handleAddressSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("address");

    try {
      await updateAddress(addressForm);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to update address.");
    } finally {
      setSubmitting("");
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting("password");

    try {
      await updatePassword(passwordForm);
      setPasswordForm({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to update password.",
      );
    } finally {
      setSubmitting("");
    }
  };

  return (
    <div className="page-stack">
      <section className="page-section page-section--tight">
        <h1>{user?.name || "Account"} workspace</h1>
        <p>
          Manage your profile, shipping address, saved products, and order
          history from one typed client dashboard.
        </p>
      </section>

      <div className="account-layout">
        <aside className="card account-sidebar">
          {([
            ["overview", "Overview"],
            ["profile", "Profile"],
            ["address", "Address"],
            ["security", "Security"],
            ["orders", "Orders"],
            ["favourites", "Favourites"],
          ] as Array<[AccountTab, string]>).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? "active" : ""}
              onClick={() => switchTab(tab)}
            >
              {label}
            </button>
          ))}
        </aside>

        <section className="account-content">
          {loadingWorkspace ? (
            <div className="card">
              <p>Loading your account workspace...</p>
            </div>
          ) : null}

          {activeTab === "overview" ? (
            <div className="page-stack">
              <div className="grid grid--3">
                <article className="card stat-card">
                  <p>Total orders</p>
                  <strong>{orders.length}</strong>
                </article>
                <article className="card stat-card">
                  <p>Saved favourites</p>
                  <strong>{favouriteProducts.length}</strong>
                </article>
                <article className="card stat-card">
                  <p>Lifetime spend</p>
                  <strong>
                    {formatCurrency(
                      orders.reduce(
                        (runningTotal, order) => runningTotal + order.totalAmount,
                        0,
                      ),
                    )}
                  </strong>
                </article>
              </div>

              <article className="card">
                <h2>Recent orders</h2>
                {orders.length ? (
                  <div className="order-list">
                    {orders.slice(0, 3).map((order) => (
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
                ) : (
                  <p>No orders placed yet.</p>
                )}
              </article>
            </div>
          ) : null}

          {activeTab === "profile" ? (
            <article className="card">
              <h2>Profile details</h2>
              <form className="form-grid" onSubmit={handleProfileSubmit}>
                <label>
                  Full name
                  <input
                    value={profileForm.name}
                    onChange={(event) =>
                      setProfileForm((currentValue) => ({
                        ...currentValue,
                        name: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Email address
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(event) =>
                      setProfileForm((currentValue) => ({
                        ...currentValue,
                        email: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Avatar URL
                  <input
                    value={profileForm.avatarUrl}
                    onChange={(event) =>
                      setProfileForm((currentValue) => ({
                        ...currentValue,
                        avatarUrl: event.target.value,
                      }))
                    }
                    placeholder="https://..."
                  />
                </label>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting === "profile"}
                >
                  {submitting === "profile" ? "Saving..." : "Save profile"}
                </button>
              </form>
            </article>
          ) : null}

          {activeTab === "address" ? (
            <article className="card">
              <h2>Shipping address</h2>
              <form className="form-grid form-grid--two" onSubmit={handleAddressSubmit}>
                {Object.keys(defaultAddress).map((key) => (
                  <label key={key}>
                    {key === "zipCode" ? "Zip code" : key[0].toUpperCase() + key.slice(1)}
                    <input
                      value={addressForm[key as keyof Address]}
                      onChange={(event) =>
                        setAddressForm((currentValue) => ({
                          ...currentValue,
                          [key]: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                ))}
                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting === "address"}
                >
                  {submitting === "address" ? "Saving..." : "Save address"}
                </button>
              </form>
            </article>
          ) : null}

          {activeTab === "security" ? (
            <article className="card">
              <h2>Update password</h2>
              <form className="form-grid" onSubmit={handlePasswordSubmit}>
                <label>
                  Current password
                  <input
                    type="password"
                    value={passwordForm.oldPassword}
                    onChange={(event) =>
                      setPasswordForm((currentValue) => ({
                        ...currentValue,
                        oldPassword: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  New password
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      setPasswordForm((currentValue) => ({
                        ...currentValue,
                        newPassword: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Confirm new password
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(event) =>
                      setPasswordForm((currentValue) => ({
                        ...currentValue,
                        confirmPassword: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting === "password"}
                >
                  {submitting === "password" ? "Updating..." : "Update password"}
                </button>
              </form>
            </article>
          ) : null}

          {activeTab === "orders" ? (
            <article className="card">
              <h2>Order history</h2>
              <div className="order-list">
                {orders.length ? (
                  orders.map((order) => (
                    <article key={order._id} className="order-card">
                      <div>
                        <strong>Order #{order._id.slice(-6)}</strong>
                        <p>{formatDate(order.orderDate)}</p>
                        <small>{order.products.length} line item(s)</small>
                      </div>
                      <div>
                        <p>{order.status}</p>
                        <strong>{formatCurrency(order.totalAmount)}</strong>
                      </div>
                    </article>
                  ))
                ) : (
                  <p>No orders available yet.</p>
                )}
              </div>
            </article>
          ) : null}

          {activeTab === "favourites" ? (
            <article className="card">
              <h2>Saved favourites</h2>
              {favouriteProducts.length ? (
                <div className="grid grid--2">
                  {favouriteProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              ) : (
                <p>You have not saved any favourite products yet.</p>
              )}
            </article>
          ) : null}
        </section>
      </div>
    </div>
  );
}
