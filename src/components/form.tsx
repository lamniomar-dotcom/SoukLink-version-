import { cloneElement, useId, type ComponentProps, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { fr } from '@/locales/fr'

type ValidationKey = keyof typeof fr.validation

interface FieldProps {
  label: string
  /** A key of `validation` in the translations. */
  error?: string
  hint?: string
  className?: string
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>
}

/** Connects a label, its control and its error message for assistive technologies. */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const { t } = useTranslation()
  const id = useId()
  const message = error ? t(`validation.${error in fr.validation ? (error as ValidationKey) : 'required'}`) : hint
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, { id, 'aria-invalid': Boolean(error), 'aria-describedby': message ? `${id}-m` : undefined })}
      {message && (
        <p id={`${id}-m`} className={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>{message}</p>
      )}
    </div>
  )
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export function Checkbox({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      {label}
    </label>
  )
}

/** A large radio button used for choices such as delivery or pickup. */
export function ChoiceCard({ title, hint, ...props }: ComponentProps<'input'> & { title: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-secondary has-disabled:cursor-not-allowed has-disabled:opacity-50">
      <input type="radio" className="mt-1 size-4 accent-primary" {...props} />
      <span>
        <span className="block font-medium">{title}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
    </label>
  )
}
