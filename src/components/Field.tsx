import type { InputHTMLAttributes } from 'react'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

// A labeled text input. Styled by the shared .field classes in index.css.
function Field({ label, required, ...inputProps }: FieldProps) {
  return (
    <label className="field">
      <span className="field__label">
        {label}
        {!required && <span className="field__optional"> (optional)</span>}
      </span>
      <input className="field__input" required={required} {...inputProps} />
    </label>
  )
}

export default Field
