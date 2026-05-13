import type { ButtonHTMLAttributes, InputHTMLAttributes } from 'react'
import TextField from '@mui/material/TextField'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import clsx from 'clsx'
import styles from './Forms.module.css'

interface AuthFormFieldProps {
  label: string
  type?: InputHTMLAttributes<unknown>['type']
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  error?: string
}

export function AuthFormField({
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  error,
}: AuthFormFieldProps) {
  return (
    <div className={styles.fieldWrap}>
      <TextField
        label={label}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        error={Boolean(error)}
        helperText={error ?? ' '}
        slotProps={{
          formHelperText: {
            sx: {
              marginLeft: 0,
              color: error ? '#ba1a1a' : 'rgba(25, 28, 29, 0.45)',
              minHeight: '1.3rem',
            },
          },
        }}
      />
    </div>
  )
}

export function RememberMe({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <FormControlLabel
      control={
        <Checkbox
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
      }
      label="Keep me signed in"
      sx={{
        m: 0,
        '.MuiFormControlLabel-label': {
          fontSize: '0.92rem',
          color: 'rgba(25, 28, 29, 0.72)',
        },
      }}
    />
  )
}

export function PrimaryButton({
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx(styles.primaryButton, className)} {...props}>
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx(styles.secondaryButton, className)} {...props}>
      {children}
    </button>
  )
}

export function InlineAction({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={styles.secondaryInline} {...props}>
      {children}
    </button>
  )
}
