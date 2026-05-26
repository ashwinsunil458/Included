interface DottedGridProps {
  className?: string
  opacity?: number
}

export function DottedGrid({ className = '', opacity = 0.3 }: DottedGridProps) {
  return (
    <div 
      className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
        opacity,
      }}
      aria-hidden="true"
    />
  )
}
