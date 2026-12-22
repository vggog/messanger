import type { InputHTMLAttributes, ReactNode } from 'react'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  icon: ReactNode
}

/** Labelled input with a leading icon — same look as the mobile app's Field. */
export function Field({ label, icon, ...input }: FieldProps) {
  return (
    <label className="field">
      {label}
      <span className="field-control">
        {icon}
        <input {...input} />
      </span>
    </label>
  )
}
