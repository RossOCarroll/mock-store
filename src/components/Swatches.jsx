import './Swatches.css'

function Swatches({ colors, selectedIndex, onSelect, size }) {
  return (
    <div className={`swatches${size === 'large' ? ' swatches--large' : ''}`} role="group" aria-label="Color">
      {colors.map((color, i) => (
        <button
          key={color.name}
          type="button"
          className={`swatches__swatch${i === selectedIndex ? ' swatches__swatch--active' : ''}`}
          style={{ '--swatch': color.hex }}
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
