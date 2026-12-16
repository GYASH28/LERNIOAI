import Link from 'next/link'
import type { ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type LogoSize = 'sm' | 'md' | 'lg'

export const LERNIO_LOGO_SYMBOL_SRC = '/brand/lernio-app-icon.svg'
export const LERNIO_LOGO_FULL_SRC = '/brand/lernio-wordmark.svg'

const tileSize: Record<LogoSize, { className: string; pixels: number }> = {
  sm: { className: 'rounded-lg', pixels: 32 },
  md: { className: 'rounded-xl', pixels: 44 },
  lg: { className: 'rounded-2xl', pixels: 64 },
}

const nameSize: Record<LogoSize, string> = {
  sm: 'text-base',
  md: 'text-base',
  lg: 'text-xl',
}

const subtitleSize: Record<LogoSize, string> = {
  sm: 'text-[0.6875rem]',
  md: 'text-xs',
  lg: 'text-sm',
}

export function LernioLogoTile({
  className,
  markClassName,
  size = 'md',
}: {
  className?: string
  markClassName?: string
  size?: LogoSize
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden bg-[#7950d4]',
        tileSize[size].className,
        className,
      )}
      style={{ width: tileSize[size].pixels, height: tileSize[size].pixels }}
    >
      <img
        src={LERNIO_LOGO_SYMBOL_SRC}
        alt=""
        className={cn('block h-full w-full object-contain', markClassName)}
        draggable={false}
      />
    </span>
  )
}

export function LernioBrandLockup({
  href,
  size = 'md',
  subtitle = 'Diploma learning OS',
  className,
}: {
  href?: string
  size?: LogoSize
  subtitle?: string
  className?: string
}) {
  const content = <span className="editorial-brand-lockup"><LernioWordmark className={size==='lg'?'editorial-wordmark-lg':size==='sm'?'editorial-wordmark-sm':''}/>{subtitle&&<span className="editorial-brand-subtitle">{subtitle}</span>}</span>

  const classes = cn('inline-flex min-w-0 items-center gap-2.5 rounded-md', className)

  if (href) {
    return (
      <Link href={href} className={classes} aria-label="Lernio home">
        {content}
      </Link>
    )
  }

  return <div className={classes}>{content}</div>
}

export function LernioFullLogoImage({
  className,
  alt = 'Lernio logo',
  loading,
  priority = false,
  fetchPriority,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  priority?: boolean
}) {
  return (
    <img
      src={LERNIO_LOGO_FULL_SRC}
      alt={alt}
      loading={priority ? 'eager' : loading}
      decoding="async"
      fetchPriority={priority ? 'high' : fetchPriority}
      className={className}
      draggable={false}
      {...props}
    />
  )
}

export function LernioWordmark({className}:{className?:string}) {return <span className={cn('editorial-wordmark',className)}><img className="editorial-wordmark-light" src="/brand/lernio-wordmark.svg" alt="Lernio" width="222" height="92" draggable={false}/><img className="editorial-wordmark-dark" src="/brand/lernio-wordmark-dark.svg" alt="Lernio" width="222" height="92" draggable={false}/></span>}
