import { clsx } from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { buttonVariants, type ButtonVariantProps } from './buttonVariants'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonVariantProps

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={clsx(buttonVariants({ variant, size }), className)} {...props} />
}
