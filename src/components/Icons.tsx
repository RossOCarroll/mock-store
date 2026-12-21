import type { ReactNode } from 'react'

// Simple line icons that inherit the current text color.
interface SizeProps {
  size?: number
}

function Icon({ children, size = 22 }: SizeProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function MenuIcon() {
  return (
    <Icon>
      <path d="M3 9h18M3 15h18" />
    </Icon>
  )
}

export function SearchIcon() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </Icon>
  )
}

export function AccountIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="10" r="3.5" />
      <path d="M5.5 18.5c1.5-2.4 3.8-3.5 6.5-3.5s5 1.1 6.5 3.5" />
    </Icon>
  )
}

export function BagIcon() {
  return (
    <Icon>
      <path d="M4.5 8h15l-1 12.5h-13z" />
      <path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" />
    </Icon>
  )
}

export function CloseIcon({ size = 22 }: SizeProps) {
  return (
    <Icon size={size}>
      <path d="M5 5l14 14M19 5 5 19" />
    </Icon>
  )
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 14h10l1-14M10 10.5v6.5M14 10.5v6.5" />
    </Icon>
  )
}

export function EyeIcon() {
  return (
    <Icon>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  )
}

export function PlusIcon({ size = 18 }: SizeProps) {
  return (
    <Icon size={size}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

export function MinusIcon({ size = 18 }: SizeProps) {
  return (
    <Icon size={size}>
      <path d="M5 12h14" />
    </Icon>
  )
}

export function InstagramIcon() {
  return (
    <Icon size={24}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.25" cy="6.75" r="0.6" fill="currentColor" />
    </Icon>
  )
}

export function PinterestIcon() {
  return (
    <Icon size={24}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10.5 20.5 12.2 13m-.7-2.2c0-1.6 1-2.8 2.4-2.8 1.2 0 1.8.9 1.8 2 0 1.7-1 4-2.6 4-.9 0-1.5-.7-1.3-1.6" />
    </Icon>
  )
}

export function TikTokIcon() {
  return (
    <Icon size={24}>
      <path d="M14 3.5v11a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3.5c.5 2.6 2.2 4.2 5 4.5" />
    </Icon>
  )
}

export function ChevronLeftIcon({ size = 18 }: SizeProps) {
  return (
    <Icon size={size}>
      <path d="m15 5-7 7 7 7" />
    </Icon>
  )
}

export function ChevronRightIcon({ size = 18 }: SizeProps) {
  return (
    <Icon size={size}>
      <path d="m9 5 7 7-7 7" />
    </Icon>
  )
}

export function ArrowLeftIcon() {
  return (
    <svg width="64" height="16" viewBox="0 0 64 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M63 8H2m6-6L2 8l6 6" />
    </svg>
  )
}

export function ArrowRightIcon() {
  return (
    <svg width="64" height="16" viewBox="0 0 64 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M1 8h61m-6-6 6 6-6 6" />
    </svg>
  )
}
