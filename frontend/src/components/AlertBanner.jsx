function AlertBanner({ notice, onDismiss }) {
  if (!notice?.text) return null;

  const type = notice.type || "info";

  return (
    <div className={`message message-${type}`} role={type === "error" ? "alert" : "status"}>
      <span>{notice.text}</span>
      {onDismiss && (
        <button
          type="button"
          className="message-close"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          &times;
        </button>
      )}
    </div>
  );
}

export default AlertBanner;
