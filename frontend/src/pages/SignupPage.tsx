import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function SignupPage() {
  const navigate = useNavigate();
  const { register, notify } = useAppContext();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const email = await register(form);
      navigate("/verify-otp", {
        state: { email },
      });
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to sign up.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <p className="section-heading__eyebrow">Create an account</p>
        <h1>Start your automation buying workspace</h1>
        <p>
          Register once to save favourites, build a cart, place orders, and
          review the products you install.
        </p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Full name
            <input
              value={form.name}
              onChange={(event) =>
                setForm((currentValue) => ({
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
          <label>
            Confirm password
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(event) =>
                setForm((currentValue) => ({
                  ...currentValue,
                  confirmPassword: event.target.value,
                }))
              }
              required
            />
          </label>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="auth-card__links">
          <Link to="/login">Already have an account?</Link>
        </div>
      </article>
    </section>
  );
}
