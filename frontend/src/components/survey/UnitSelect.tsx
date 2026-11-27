export default function UnitSelect({
  units,
  value,
  label,
  onChange,
}: {
  units: string[];
  value: string;
  label: string;
  onChange: (unit: string) => void;
}) {
  if (units.length === 0) return null;
  if (units.length === 1) return <span className="unit-text">{units[0]}</span>;
  return (
    <span className="unit-select">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={{
          appearance: "none",
          WebkitAppearance: "none",
          border: "none",
          background: "transparent",
          color: "inherit",
          font: "inherit",
          padding: "0 0.25rem",
          cursor: "pointer",
        }}
      >
        {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
      </select>
      <span aria-hidden="true">▾</span>
    </span>
  );
}
