import { useAppContext } from "../context/AppContext";

export default function Toast() {
  const { notice, setNotice } = useAppContext();

  if (!notice) {
    return null;
  }

  return (
    <div className={`toast toast--${notice.type}`} role="status">
      <div>
        <strong>{notice.type === "error" ? "Attention" : "Update"}</strong>
        <p>{notice.message}</p>
      </div>
      <button
        type="button"
        className="ghost-button"
        onClick={() => setNotice(null)}
      >
        Close
      </button>
    </div>
  );
}
