import type { CSSProperties } from 'react'
import type { Color } from '../types.ts'
import './Swatches.css'

interface SwatchesProps {
  colors: Color[]
  selectedIndex: number
  onSelect: (index: number) => void
  size?: 'large'
}

function Swatches({ colors, selectedIndex, onSelect, size }: SwatchesProps) {
  return (
    <div className={`swatches${size === 'large' ? ' swatches--large' : ''}`} role="group" aria-label="Color">
      {colors.map((color, i) => (
        <button
          key={color.name}
          type="button"
          className={`swatches__swatch${i === selectedIndex ? ' swatches__swatch--active' : ''}`}
          style={{ '--swatch': color.hex } as CSSProperties}
          aria-label={color.name}
          aria-pressed={i === selectedIndex}
          title={color.name}
          onClick={() => onSelect(i)}
        />
      ))}
    </div>
  )
}

export default Swatches
