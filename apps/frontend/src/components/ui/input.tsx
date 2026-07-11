import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { formControlVariants } from './foundations/form-control';

// const inputVariants = cva(
//   "w-full rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground transition-all duration-200 ease-out outline-none shadow-sm disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
//   {
//     variants: {
//       variant: {
//         default:
//           "focus-visible:border-primary",

//         success:
//           "border-success focus-visible:border-success focus-visible:ring-success/20",

//         warning:
//           "border-warning focus-visible:border-warning focus-visible:ring-warning/20",

//         destructive:
//           "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
//       },

//       size: {
//         sm: "h-9 px-4 text-sm",
//         md: "h-11 px-5 text-sm",
//         lg: "h-[52px] px-6 text-base",
//       },
//     },

//     defaultVariants: {
//       variant: "default",
//       size: "md",
//     },
//   }
// );

interface InputProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof formControlVariants> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

function Input({
  className,
  variant,
  size,
  type = 'text',
  leftIcon,
  rightIcon,
  ...props
}: InputProps) {
  const leftIconPosition = size === 'sm' ? 'left-3' : size === 'lg' ? 'left-5' : 'left-4';

  const rightIconPosition = size === 'sm' ? 'right-3' : size === 'lg' ? 'right-5' : 'right-4';

  const leftPadding = leftIcon
    ? size === 'sm'
      ? 'pl-10'
      : size === 'lg'
        ? 'pl-12'
        : 'pl-11'
    : undefined;

  const rightPadding = rightIcon
    ? size === 'sm'
      ? 'pr-10'
      : size === 'lg'
        ? 'pr-12'
        : 'pr-11'
    : undefined;

  return (
    <div data-slot="input-wrapper" className="relative group">
      {leftIcon && (
        <span
          className={cn(
            'pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center text-muted-foreground transition-colors group-focus-within:text-foreground',
            leftIconPosition,
          )}
        >
          {leftIcon}
        </span>
      )}

      <input
        data-slot="input"
        type={type}
        className={cn(
          formControlVariants({ variant, size }),
          leftPadding,
          rightPadding,
          'focus-field',
          className,
        )}
        {...props}
      />

      {rightIcon && (
        <span
          className={cn(
            'pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center text-muted-foreground transition-colors group-focus-within:text-foreground',
            rightIconPosition,
          )}
        >
          {rightIcon}
        </span>
      )}
    </div>
  );
}

Input.displayName = 'Input';

export { Input };
