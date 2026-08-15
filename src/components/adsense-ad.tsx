'use client'
import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

interface AdSenseAdProps {
  slot?: string
  format?: string
  responsive?: boolean
  style?: React.CSSProperties
  className?: string
  label?: string
}

// Google AdSense ad unit component
// Publisher ID: ca-pub-8143075550797983
// The AdSense script is loaded globally in layout.tsx
export function AdSenseAd({
  slot = '',
  format = 'auto',
  responsive = true,
  style = { display: 'block' },
  className = '',
  label = 'Advertisement',
}: AdSenseAdProps) {
  const insRef = useRef<HTMLModElement>(null)

  useEffect(() => {
    try {
      // Push to adsbygoogle queue — AdSense picks this up and renders the ad
      if (typeof window !== 'undefined') {
        (window.adsbygoogle = window.adsbygoogle || []).push({})
      }
    } catch (e) {
      // AdSense not yet loaded or blocked by ad blocker — fail silently
      console.debug('[adsense] ad load skipped:', e instanceof Error ? e.message : '')
    }
  }, [])

  return (
    <div className={`ad-container ${className}`}>
      {label && (
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground/60 mb-1 text-center">
          {label}
        </div>
      )}
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={style}
        data-ad-client="ca-pub-8143075550797983"
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
    </div>
  )
}

// Compact banner ad (728x90 or responsive) — for top of dashboard, lead lists, etc.
export function AdBanner({ className = '' }: { className?: string }) {
  return (
    <AdSenseAd
      slot=""
      format="auto"
      responsive
      style={{ display: 'block', minHeight: '90px' }}
      className={className}
      label="Sponsored"
    />
  )
}

// Square ad (300x250 or responsive) — for sidebars, lead detail sidebar, etc.
export function AdSquare({ className = '' }: { className?: string }) {
  return (
    <AdSenseAd
      slot=""
      format="auto"
      responsive
      style={{ display: 'block', minHeight: '250px' }}
      className={className}
      label="Advertisement"
    />
  )
}

// Inline ad (fluid) — for in-feed placement between list items
export function AdInline({ className = '' }: { className?: string }) {
  return (
    <AdSenseAd
      slot=""
      format="fluid"
      responsive
      style={{ display: 'block', minHeight: '120px' }}
      className={className}
      label="Sponsored content"
    />
  )
}
