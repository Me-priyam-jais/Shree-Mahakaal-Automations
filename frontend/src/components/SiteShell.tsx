import { Link, NavLink, Outlet } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import Toast from "./Toast";

const navigation = [
  { to: "/", label: "Home" },
  { to: "/catalog", label: "Catalog" },
  { to: "/cart", label: "Cart" },
  { to: "/account", label: "Account" },
];

export default function SiteShell() {
  const { cartSummary, logout, user } = useAppContext();

  return (
    <div className="site-shell">
      <Toast />

      <header className="site-header">
        <div className="site-header__brand">
          <Link to="/">
            <span className="brand-mark">SMA</span>
            <span>
              <strong>Shree Mahakaal Automations</strong>
              <small>Automation · Controls · Integration</small>
            </span>
          </Link>
        </div>

        <nav className="site-header__nav">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {item.label}
              {item.to === "/cart" && cartSummary.totalQuantity > 0 ? (
                <span className="nav-badge">{cartSummary.totalQuantity}</span>
              ) : null}
            </NavLink>
          ))}
          {user?.role === "Admin" ? (
            <NavLink
              to="/admin"
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              Admin
            </NavLink>
          ) : null}
        </nav>

        <div className="site-header__actions">
          {user ? (
            <>
              <span className="site-header__welcome">Hi, {user.name}</span>
              <button type="button" className="ghost-button" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="ghost-button">
                Sign in
              </Link>
              <Link to="/signup" className="primary-button">
                Get started
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div>
          <p className="site-footer__title">Shree Mahakaal Automations</p>
          <p>
            Practical automation products and integrated control solutions for
            homes, offices, and commercial spaces.
          </p>
        </div>
        <div>
          <p className="site-footer__title">Explore solutions</p>
          <p>
            <Link to="/catalog">Browse the catalogue</Link>
            {" · "}
            <Link to="/account">Manage your account</Link>
          </p>
        </div>
        <div>
          <p className="site-footer__title">Built around your space</p>
          <p>
            From lighting and access to energy monitoring and climate control,
            find technology that works together.
          </p>
        </div>
      </footer>
    </div>
  );
}
