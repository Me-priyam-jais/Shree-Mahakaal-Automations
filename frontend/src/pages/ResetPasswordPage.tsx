import { FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = useParams<{ token: string }>();
  const { notify, resetPassword } = useAppContext();
  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      notify("error", "Reset token is missing.");
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(token, form.password, form.confirmPassword);
      navigate("/login");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <p className="section-heading__eyebrow">Reset password</p>
        <h1>Create a new secure password</h1>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            New password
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
            Confirm new password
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
            {submitting ? "Updating..." : "Reset password"}
          </button>
        </form>
      </article>
    </section>
  );
}
