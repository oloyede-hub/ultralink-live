import * as React from 'react';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';
import { formControlVariants } from './foundations/form-control';

interface TextareaProps
  extends
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof formControlVariants> {}

function Textarea({ className, variant, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        formControlVariants({
          variant,
        }),
        'min-h-28 resize-y py-3',
        className,
      )}
      {...props}
    />
  );
}

Textarea.displayName = 'Textarea';

export { Textarea };
