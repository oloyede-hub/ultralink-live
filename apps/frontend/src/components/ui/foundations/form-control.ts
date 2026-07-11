import { cva } from 'class-variance-authority';

export const formControlBase = [
  'w-full',
  'rounded-xl',
  'border',
  'border-border',
  'bg-background',
  'text-foreground',
  'text-sm',
  'shadow-sm',
  'outline-none',
  'transition-all',
  'duration-200',
  'ease-out',
  'placeholder:text-muted-foreground',
  'disabled:pointer-events-none',
  'disabled:cursor-not-allowed',
  'disabled:opacity-50',
  'focus-field',
].join(' ');

export const formControlVariants = cva(formControlBase, {
  variants: {
    variant: {
      default: '',
      success: 'border-success focus-visible:border-success',
      warning: 'border-warning focus-visible:border-warning',
      destructive: 'border-destructive focus-visible:border-destructive',
    },
    size: {
      sm: 'h-9 px-4 text-sm',
      md: 'h-11 px-5 text-sm',
      lg: 'h-[52px] px-6 text-base',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'md',
  },
});
