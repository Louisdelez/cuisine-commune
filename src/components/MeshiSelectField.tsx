import { type ReactNode, useId } from 'react'
import { SelectPopover, type SelectPopoverOption } from './SelectPopover'

interface MeshiSelectFieldProps<Value extends string> {
  name: string
  label: string
  value: Value
  options: readonly SelectPopoverOption<Value>[]
  onChange: (value: Value) => void
  hint?: ReactNode
  portal?: boolean
  className?: string
  hideLabel?: boolean
  icon?: ReactNode
  menuAlign?: 'start' | 'end'
  renderValue?: (option: SelectPopoverOption<Value>) => ReactNode
}

export function MeshiSelectField<Value extends string>({
  name,
  label,
  value,
  options,
  onChange,
  hint,
  portal = false,
  className = '',
  hideLabel = false,
  icon,
  menuAlign,
  renderValue,
}: MeshiSelectFieldProps<Value>) {
  const hintId = useId()

  return (
    <div className={`meshi-select-field ${hideLabel ? 'meshi-select-field--label-hidden' : ''} ${className}`.trim()} data-meshi-select-field={name}>
      {!hideLabel && <span className="meshi-select-field__label">{label}</span>}
      <SelectPopover
        className="meshi-select-field__control"
        value={value}
        options={options}
        onChange={onChange}
        label={label}
        dataName={name}
        portal={portal}
        icon={icon}
        menuAlign={menuAlign}
        renderValue={renderValue}
        ariaDescribedBy={hint ? hintId : undefined}
      />
      {hint && <small className="meshi-select-field__hint" id={hintId}>{hint}</small>}
    </div>
  )
}
