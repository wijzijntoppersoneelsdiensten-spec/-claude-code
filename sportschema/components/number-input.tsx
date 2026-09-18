"use client";

/** Getalveld dat op de telefoon het cijfertoetsenbord opent. */
export default function NumberInput({
  value,
  onChange,
  onBlur,
  label,
  decimaal = false,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (waarde: string) => void;
  onBlur?: () => void;
  label: string;
  decimaal?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode={decimaal ? "decimal" : "numeric"}
      pattern={decimaal ? "[0-9]*[.,]?[0-9]*" : "[0-9]*"}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      onFocus={(e) => e.currentTarget.select()}
      className={`tnum min-h-12 w-full rounded-lg border border-clay bg-card px-2 text-center text-lg ${className}`}
    />
  );
}
