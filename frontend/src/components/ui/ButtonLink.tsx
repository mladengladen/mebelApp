import { clsx } from 'clsx'
import { Link, type LinkProps } from 'react-router-dom'
import { buttonVariants, type ButtonVariantProps } from './buttonVariants'

/** A router link styled like a Button, for navigation actions such as "Shop the collection". */
export function ButtonLink({ className, variant, size, ...props }: LinkProps & ButtonVariantProps) {
  return <Link className={clsx(buttonVariants({ variant, size }), className)} {...props} />
}
