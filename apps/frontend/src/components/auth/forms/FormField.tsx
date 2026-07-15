import * as React from 'react';

interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly required?: boolean;
  readonly children: React.ReactNode;
}

export function FormField({
  id,
  label,
  error,
  required = false,
  children,
}: FormFieldProps): React.JSX.Element {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}

        {required && <span className="ml-1 text-destructive">*</span>}
      </label>

      {children}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
