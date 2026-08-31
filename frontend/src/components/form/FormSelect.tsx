/**
 * FormSelect — Generic select connected to React Hook Form.
 *
 * WHY:
 * - Same pattern as FormInput: label + error + hint, but for <select>.
 * - Receives options as a typed array → avoids hardcoded <option> in each form.
 * - Registered via RHF `register()` → uncontrolled, zero re-renders on change.
 */
import type { SelectHTMLAttributes } from "react"
import type { FieldError, UseFormRegisterReturn } from "react-hook-form"
import { colors, radius } from "@/theme/tokens"

interface SelectOption {
  value: string
  label: string
}

interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  registration: UseFormRegisterReturn
  options: SelectOption[]
  error?: FieldError
  hint?: string
  required?: boolean
}

export function FormSelect({
  id,
  label,
  registration,
  options,
  error,
  hint,
  required,
  ...rest
}: FormSelectProps) {
  const hasError = !!error

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label
        htmlFor={id}
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: colors.textMuted,
          lineHeight: 1.4,
        }}
      >
        {label}
        {required && <span style={{ color: colors.danger }}> *</span>}
      </label>

      <select
        id={id}
        {...registration}
        {...rest}
        style={{
          width: "100%",
          padding: "8px 12px",
          background: colors.bgBase,
          border: `1px solid ${hasError ? colors.danger : colors.borderSubtle}`,
          borderRadius: radius.md,
          color: colors.textPrimary,
          fontSize: 14,
          outline: "none",
          cursor: "pointer",
          transition: "border-color 200ms",
          boxSizing: "border-box",
          ...rest.style,
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {hasError && (
        <p style={{ fontSize: 11, color: colors.danger, margin: 0 }}>
          {error.message}
        </p>
      )}

      {!hasError && hint && (
        <p style={{ fontSize: 11, color: colors.textFaint, margin: 0 }}>
          {hint}
        </p>
      )}
    </div>
  )
}
