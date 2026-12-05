import Icon from "./Icons.jsx";

export default function ErrorBanner({ error, title = "Request failed" }) {
  if (!error) return null;
  const message =
    typeof error === "string"
      ? error
      : error?.data?.message || error?.message || "An unexpected error occurred.";
  const code = error?.data?.code || error?.code;
  const isNotReady =
    error?.status === 501 ||
    code === "DB_NOT_READY" ||
    code === "DB_UNAVAILABLE" ||
    code === "DB_DISABLED";

  return (
    <div className={`alert ${isNotReady ? "alert-warn" : "alert-error"}`} role="alert">
      <Icon name={isNotReady ? "info" : "alert"} size={17} />
      <div className="alert-body">
        <span className="alert-title">{isNotReady ? "Not available yet" : title}</span>
        {message}
        {error?.data?.expected ? (
          <div className="alert-mono">Request: {JSON.stringify(error.data.expected)}</div>
        ) : null}
      </div>
    </div>
  );
}
