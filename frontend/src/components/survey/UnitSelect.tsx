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
  if (units.length === 1) return <span className="unit-addon">{units[0]}</span>;
  // Several units: a native select (tapping opens the phone's picker), styled
  // like the single-unit box, without a drop-down arrow.
  return (
    <select className="unit-addon unit-addon-select" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
    </select>
  );
}
