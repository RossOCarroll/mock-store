import './SizePicker.css'

interface SizePickerProps {
  sizes: { size: string; isAvailable: boolean }[]
  selected: string | null
  onSelect: (size: string) => void
}

function SizePicker({ sizes, selected, onSelect }: SizePickerProps) {
  return (
    <div className="sizes" role="group" aria-label="Size">
      {sizes.map(({ size, isAvailable }) => (
        <button
          key={size}
          type="button"
          className={`sizes__size${size === selected ? ' sizes__size--active' : ''}`}
          aria-label={isAvailable ? size : `${size}, sold out`}
          aria-pressed={size === selected}
          disabled={!isAvailable}
          onClick={() => onSelect(size)}
          data-testid={`size-${size}`}
        >
          {size}
        </button>
      ))}
    </div>
  )
}

export default SizePicker
