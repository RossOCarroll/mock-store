import { MinusIcon, PlusIcon } from './Icons.tsx'
import './QuantityStepper.css'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max: number
  /** Accessible name for the group, e.g. "Quantity of Linen Shirt". */
  label: string
  testId?: string
}

function QuantityStepper({ value, onChange, min = 1, max, label, testId }: QuantityStepperProps) {
  return (
    <div className="quantity" role="group" aria-label={label}>
      <button
        type="button"
        className="quantity__button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <MinusIcon />
      </button>
      <span className="quantity__value" aria-live="polite" data-testid={testId}>
        {value}
      </span>
      <button
        type="button"
        className="quantity__button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <PlusIcon />
      </button>
    </div>
  )
}

export default QuantityStepper
