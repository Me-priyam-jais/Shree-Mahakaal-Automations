import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, notify } = useAppContext();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await login(form);
      const nextPath = (location.state as { from?: string } | null)?.from || "/account";
      navigate(nextPath);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <p className="section-heading__eyebrow">Client sign in</p>
        <h1>Access your automation dashboard</h1>
        <p>
          Track orders, save products, manage your address, and keep project
          preferences in one place.
        </p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((currentValue) => ({
                  ...currentValue,
                  email: event.target.value,
                }))
              }
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm((currentValue) => ({
                  ...currentValue,
                  password: event.target.value,
                }))
              }
              required
            />
          </label>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="auth-card__links">
          <Link to="/forgot-password">Forgot password?</Link>
          <Link to="/signup">Need a new account?</Link>
        </div>
      </article>
    </section>
  );
}
