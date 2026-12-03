import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectPopoverOption<Value extends string> {
  value: Value
  label: string
  ariaLabel?: string
  content?: ReactNode
}

interface SelectPopoverProps<Value extends string> {
  value: Value
  options: readonly SelectPopoverOption<Value>[]
  onChange: (value: Value) => void
  label: string
  dataName: string
  className?: string
  icon?: ReactNode
  renderValue?: (option: SelectPopoverOption<Value>) => ReactNode
  portal?: boolean
  menuAlign?: 'start' | 'end'
  ariaDescribedBy?: string
}

interface MenuLayout {
  placement: 'above' | 'below'
  maxHeight?: number
  portalStyle?: CSSProperties
}

export function SelectPopover<Value extends string>({
  value,
  options,
  onChange,
  label,
  dataName,
  className = '',
  icon,
  renderValue,
  portal = false,
  menuAlign = 'start',
  ariaDescribedBy,
}: SelectPopoverProps<Value>) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [menuLayout, setMenuLayout] = useState<MenuLayout>({ placement: 'below' })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const focusOnOpen = useRef<number | null>(null)
  const listboxId = useId()
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value))
  const selectedOption = options[selectedIndex]
  const selectedAccessibleLabel = selectedOption.ariaLabel ?? selectedOption.label

  const focusOption = (index: number) => {
    const normalizedIndex = (index + options.length) % options.length
    setActiveIndex(normalizedIndex)
    optionRefs.current[normalizedIndex]?.focus()
  }

  const openMenu = (focusIndex = selectedIndex) => {
    const normalizedIndex = (focusIndex + options.length) % options.length
    focusOnOpen.current = normalizedIndex
    setActiveIndex(normalizedIndex)
    if (portal) setMenuLayout({ placement: 'below' })
    setOpen(true)
  }

  const closeMenu = (restoreFocus: boolean) => {
    setOpen(false)
    focusOnOpen.current = null
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const choose = (option: SelectPopoverOption<Value>) => {
    if (option.value !== value) onChange(option.value)
    closeMenu(true)
  }

  useEffect(() => {
    if (!open) return
    const index = focusOnOpen.current ?? selectedIndex
    requestAnimationFrame(() => focusOption(index))
  }, [open, selectedIndex])

  useLayoutEffect(() => {
    if (!open) return

    const updateMenuLayout = () => {
      const trigger = triggerRef.current
      const menu = menuRef.current
      if (!trigger || !menu) return

      const triggerRect = trigger.getBoundingClientRect()
      const visualViewportTop = window.visualViewport?.offsetTop ?? 0
      const visualViewportLeft = window.visualViewport?.offsetLeft ?? 0
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth
      const visualViewportBottom = visualViewportTop + viewportHeight
      const visualViewportRight = visualViewportLeft + viewportWidth
      // Entrance animations can move their child by a few pixels after the
      // first measurement, hence the extra safety over the physical 8px gap.
      const viewportMargin = 12
      const menuGap = 8
      const menuRect = menu.getBoundingClientRect()
      const modalContent = portal ? rootRef.current?.closest<HTMLElement>('.modal-content') : null
      const modalContentRect = modalContent?.getBoundingClientRect()
      const navigation = document.querySelector<HTMLElement>('.app-nav')
      const navigationRect = navigation?.getBoundingClientRect()
      const menuLeft = menuRect.width > 0 ? menuRect.left : triggerRect.left
      const menuRight = menuRect.width > 0 ? menuRect.right : triggerRect.right
      const safeAreaTop = Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--safe-area-top'),
      ) || 0
      const offlineBanner = document.querySelector<HTMLElement>('.offline-banner')
      const offlineBannerRect = offlineBanner?.getBoundingClientRect()
      const offlineBannerOverlapsMenu = Boolean(
        offlineBanner
        && offlineBannerRect
        && offlineBannerRect.width > 0
        && offlineBannerRect.height > 0
        && getComputedStyle(offlineBanner).display !== 'none'
        && offlineBannerRect.left < menuRight
        && offlineBannerRect.right > menuLeft,
      )
      let viewportTop = offlineBannerOverlapsMenu && offlineBannerRect
        ? Math.max(visualViewportTop + safeAreaTop, offlineBannerRect.bottom)
        : visualViewportTop + safeAreaTop
      const navigationOverlapsMenu = Boolean(
        navigation
        && navigationRect
        && navigationRect.width > 0
        && navigationRect.height > 0
        && getComputedStyle(navigation).display !== 'none'
        && navigationRect.left < menuRight
        && navigationRect.right > menuLeft,
      )
      let viewportBottom = navigationOverlapsMenu && navigationRect
        ? Math.min(visualViewportBottom, navigationRect.top)
        : visualViewportBottom

      if (modalContentRect) {
        viewportTop = Math.max(visualViewportTop + safeAreaTop, modalContentRect.top)
        viewportBottom = Math.min(visualViewportBottom, modalContentRect.bottom)
      }

      const availableBelow = Math.max(0, viewportBottom - triggerRect.bottom - menuGap - viewportMargin)
      const availableAbove = Math.max(0, triggerRect.top - viewportTop - menuGap - viewportMargin)
      const desiredHeight = Math.min(menu.scrollHeight, 368)
      const placement = availableBelow >= desiredHeight || availableBelow >= availableAbove ? 'below' : 'above'
      const maxHeight = Math.floor(Math.min(368, placement === 'below' ? availableBelow : availableAbove))

      if (portal) {
        const horizontalBoundaryLeft = Math.max(
          visualViewportLeft + viewportMargin,
          modalContentRect ? modalContentRect.left + 8 : Number.NEGATIVE_INFINITY,
        )
        const horizontalBoundaryRight = Math.min(
          visualViewportRight - viewportMargin,
          modalContentRect ? modalContentRect.right - 8 : Number.POSITIVE_INFINITY,
        )
        const availableWidth = Math.max(0, horizontalBoundaryRight - horizontalBoundaryLeft)
        const preferredWidth = Math.max(triggerRect.width, menuRect.width || 272)
        const width = Math.min(preferredWidth, availableWidth)
        const preferredLeft = menuAlign === 'end' ? triggerRect.right - width : triggerRect.left
        const left = Math.min(Math.max(preferredLeft, horizontalBoundaryLeft), horizontalBoundaryRight - width)
        const renderedHeight = Math.min(desiredHeight, maxHeight)
        const top = placement === 'below'
          ? triggerRect.bottom + menuGap
          : triggerRect.top - menuGap - renderedHeight
        setMenuLayout({
          placement,
          maxHeight,
          portalStyle: {
            position: 'fixed',
            top: `${Math.round(top)}px`,
            left: `${Math.round(left)}px`,
            width: `${Math.round(width)}px`,
            maxHeight: `${maxHeight}px`,
          },
        })
        return
      }

      setMenuLayout((current) => current.placement === placement && current.maxHeight === maxHeight
        ? current
        : { placement, maxHeight })
    }

    updateMenuLayout()
    let trackedFrame = 0
    let stableFrames = 0
    let previousTriggerRect = triggerRef.current?.getBoundingClientRect()
    let animationFrame = 0
    const followMovingAnchor = () => {
      const currentTriggerRect = triggerRef.current?.getBoundingClientRect()
      if (!currentTriggerRect) return
      if (previousTriggerRect
        && Math.abs(currentTriggerRect.top - previousTriggerRect.top) < 0.1
        && Math.abs(currentTriggerRect.left - previousTriggerRect.left) < 0.1) {
        stableFrames += 1
      } else {
        stableFrames = 0
      }
      previousTriggerRect = currentTriggerRect
      updateMenuLayout()
      trackedFrame += 1
      if (stableFrames < 4 && trackedFrame < 45) {
        animationFrame = requestAnimationFrame(followMovingAnchor)
      }
    }
    animationFrame = requestAnimationFrame(followMovingAnchor)
    window.addEventListener('resize', updateMenuLayout)
    window.addEventListener('scroll', updateMenuLayout, true)
    window.visualViewport?.addEventListener('resize', updateMenuLayout)
    window.visualViewport?.addEventListener('scroll', updateMenuLayout)
    return () => {
      cancelAnimationFrame(animationFrame)
      window.removeEventListener('resize', updateMenuLayout)
      window.removeEventListener('scroll', updateMenuLayout, true)
      window.visualViewport?.removeEventListener('resize', updateMenuLayout)
      window.visualViewport?.removeEventListener('scroll', updateMenuLayout)
    }
  }, [menuAlign, open, portal])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) closeMenu(false)
    }
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeMenu(true)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleEscape, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape, true)
    }
  }, [open])

  const moveFocusOutside = (backward: boolean) => {
    const trigger = triggerRef.current
    const scope = trigger?.closest<HTMLElement>('[role="dialog"]') ?? document
    const focusable = [...scope.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => {
      const style = getComputedStyle(element)
      return element.tabIndex >= 0
        && style.display !== 'none'
        && style.visibility !== 'hidden'
        && !menuRef.current?.contains(element)
    })
    const triggerIndex = trigger ? focusable.indexOf(trigger) : -1
    if (triggerIndex < 0 || !focusable.length) {
      closeMenu(false)
      return
    }
    const nextIndex = backward
      ? (triggerIndex - 1 + focusable.length) % focusable.length
      : (triggerIndex + 1) % focusable.length
    const target = focusable[nextIndex]
    closeMenu(false)
    requestAnimationFrame(() => target?.focus())
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openMenu(selectedIndex)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu(selectedIndex)
    } else if (event.key === 'Home') {
      event.preventDefault()
      openMenu(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      openMenu(options.length - 1)
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeMenu(true)
    }
  }

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusOption(index + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusOption(index - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusOption(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusOption(options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(options[index])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
    } else if (event.key === 'Tab') {
      event.preventDefault()
      moveFocusOutside(event.shiftKey)
    }
  }

  const legacyDataName = dataName === 'country-filter' || dataName === 'sort'
  const triggerData = legacyDataName ? { [`data-${dataName}-trigger`]: '' } : {}
  const menuData = legacyDataName ? { [`data-${dataName}-menu`]: '' } : {}

  const menu = open ? (
    <div
      ref={menuRef}
      id={listboxId}
      className={`select-popover__menu select-popover__menu--${dataName} ${menuLayout.placement === 'above' ? 'is-above' : ''} ${portal ? 'is-portal' : ''}`.trim()}
      role="listbox"
      aria-label={label}
      style={portal
        ? { ...menuLayout.portalStyle, visibility: menuLayout.portalStyle ? 'visible' : 'hidden' }
        : menuLayout.maxHeight === undefined ? undefined : { maxHeight: `${menuLayout.maxHeight}px` }}
      data-meshi-select-menu={dataName}
      {...menuData}
    >
      {options.map((option, index) => {
        const selected = option.value === value
        const optionData = legacyDataName ? { [`data-${dataName}-option`]: option.value } : {}
        return (
          <button
            key={option.value}
            ref={(element) => { optionRefs.current[index] = element }}
            className={`select-popover__option ${selected ? 'is-selected' : ''}`}
            type="button"
            role="option"
            aria-label={option.ariaLabel}
            aria-selected={selected}
            tabIndex={index === activeIndex ? 0 : -1}
            onFocus={() => setActiveIndex(index)}
            onClick={() => choose(option)}
            onKeyDown={(event) => handleOptionKeyDown(event, index)}
            data-meshi-select-option={option.value}
            {...optionData}
          >
            <span className="select-popover__option-content">{option.content ?? option.label}</span>
            <Check className="select-popover__check" size={17} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  ) : null

  return (
    <div
      ref={rootRef}
      className={`select-popover ${icon ? 'has-icon' : 'without-icon'} ${className}`.trim()}
      data-meshi-select={dataName}
      onBlurCapture={(event) => {
        const next = event.relatedTarget as Node | null
        if (open && !event.currentTarget.contains(next) && !menuRef.current?.contains(next)) closeMenu(false)
      }}
    >
      <button
        ref={triggerRef}
        className="select-popover__trigger"
        type="button"
        aria-label={`${label} · ${selectedAccessibleLabel}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-describedby={ariaDescribedBy}
        onClick={() => open ? closeMenu(false) : openMenu()}
        onKeyDown={handleTriggerKeyDown}
        data-meshi-select-trigger={dataName}
        {...triggerData}
      >
        {icon}
        <span className="select-popover__value">{renderValue ? renderValue(selectedOption) : selectedOption.label}</span>
        <ChevronDown className="select-popover__chevron" size={16} aria-hidden="true" />
      </button>

      {menu && (portal && typeof document !== 'undefined' ? createPortal(menu, document.body) : menu)}
    </div>
  )
}
