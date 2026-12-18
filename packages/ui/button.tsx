import type { ComponentProps } from 'react'
// Native button variant of the shadcn/ui Button pattern.
export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' }) {
  return <button data-slot="button" className={'btn ' + variant + ' ' + className} {...props} />
}
