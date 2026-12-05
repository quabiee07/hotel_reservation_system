import Badge from "./Badge.jsx";

const tones = {
  BOOKED: "accent",
  CONFIRMED: "accent",
  CHECKED_IN: "success",
  CHECKED_OUT: "muted",
  CANCELLED: "danger",
  CANCELED: "danger",
  AVAILABLE: "success",
  OCCUPIED: "accent",
  MAINTENANCE: "warning",
  OUT_OF_SERVICE: "danger",
  INSERT: "success",
  UPDATE: "accent",
  DELETE: "danger",
  GOLD: "gold",
  PLATINUM: "gold",
  SILVER: "neutral",
  NONE: "muted",
};

export default function StatusBadge({ value, dot = true }) {
  if (value == null || value === "") return <span className="faint">—</span>;
  const label = String(value);
  const tone = tones[label.toUpperCase()] || "neutral";
  return (
    <Badge tone={tone} dot={dot}>
      {label.replaceAll("_", " ")}
    </Badge>
  );
}
