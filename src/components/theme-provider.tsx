'use client'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'

export function ThemeProvider({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) {
  return <NextThemesProvider {...props as React.ComponentProps<typeof NextThemesProvider>}>{children}</NextThemesProvider>
}
