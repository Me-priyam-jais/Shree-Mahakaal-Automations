import { FormEvent, useState } from "react";
import { useAppContext } from "../context/AppContext";

export default function ForgotPasswordPage() {
  const { forgotPassword, notify } = useAppContext();
  const [email, setEmail] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await forgotPassword(email);
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to start password reset.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <p className="section-heading__eyebrow">Forgot password</p>
        <h1>Request a reset token</h1>
        <p>
          Your backend sends a reset token by email. After receiving it, open
          the reset page and create a new password.
        </p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Sending..." : "Send reset token"}
          </button>
        </form>
      </article>
    </section>
  );
}
