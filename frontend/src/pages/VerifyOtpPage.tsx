import { FormEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { notify, resendOtp, verifyOtp } = useAppContext();
  const initialEmail = (location.state as { email?: string } | null)?.email || "";
  const [form, setForm] = useState({
    email: initialEmail,
    otp: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await verifyOtp(form.email, form.otp);
      navigate("/login");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to verify OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendOtp(form.email);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Unable to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <p className="section-heading__eyebrow">Verify your account</p>
        <h1>Enter the code sent to your email</h1>
        <p>
          The backend now supports registration, verification, and resend OTP
          flows to finish account activation cleanly.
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
            Verification code
            <input
              value={form.otp}
              onChange={(event) =>
                setForm((currentValue) => ({
                  ...currentValue,
                  otp: event.target.value,
                }))
              }
              required
            />
          </label>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Verifying..." : "Verify account"}
          </button>
        </form>

        <button type="button" className="ghost-button" onClick={handleResend}>
          {resending ? "Sending..." : "Resend code"}
        </button>
      </article>
    </section>
  );
}
