/**
 * FormInput — Generic controlled input connected to React Hook Form.
 *
 * WHY:
 * - Centralizes label/error/hint rendering → no duplication across forms.
 * - Accepts `registration` (return of RHF `register()`) to stay uncontrolled
 *   for performance (no re-render on every keystroke).
 * - Displays field-level Zod errors inline (not a single global formError string).
 */
import type { InputHTMLAttributes } from "react"
import type { FieldError, UseFormRegisterReturn } from "react-hook-form"
import { colors, radius } from "@/theme/tokens"

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: FieldError
  hint?: string
  required?: boolean
}

export function FormInput({
  id,
  label,
  registration,
  error,
  hint,
  required,
  ...rest
}: FormInputProps) {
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

      <input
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
          transition: "border-color 200ms",
          boxSizing: "border-box",
          ...rest.style,
        }}
      />

      {/* Inline Zod error — shown per-field instead of a global message */}
      {hasError && (
        <p style={{ fontSize: 11, color: colors.danger, margin: 0 }}>
          {error.message}
        </p>
      )}

      {/* Hint shown only when no error */}
      {!hasError && hint && (
        <p style={{ fontSize: 11, color: colors.textFaint, margin: 0 }}>
          {hint}
        </p>
      )}
    </div>
  )
}
