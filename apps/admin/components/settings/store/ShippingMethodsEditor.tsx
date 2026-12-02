'use client'
import { useState } from 'react'
import { Plus, Trash } from '@phosphor-icons/react'
import { Input } from '@/components/ui/inputs'
import type { StoreShippingMethod } from '../../../lib/settings/types'

function blankMethod(index: number): StoreShippingMethod {
  return {
    id: `method-${index}`,
    name: '',
    description: '',
    ratePaise: 0,
    estimatedDays: 5,
    codAvailable: false,
    enabled: true,
  }
}

/**
 * The shipping method editor.
 *
 * Methods are edited as a list and submitted as one JSON payload, which the
 * server validates field by field before it is stored.
 */
export function ShippingMethodsEditor({
  methods: initial,
  readOnly,
}: {
  methods: StoreShippingMethod[]
  readOnly?: boolean
}) {
  const [methods, setMethods] = useState<StoreShippingMethod[]>(initial)

  function update(index: number, patch: Partial<StoreShippingMethod>) {
    setMethods((current) =>
      current.map((method, position) => (position === index ? { ...method, ...patch } : method))
    )
  }

  function remove(index: number) {
    setMethods((current) => current.filter((_, position) => position !== index))
  }

  function add() {
    setMethods((current) => [...current, blankMethod(current.length + 1)])
  }

  return (
    <div className="zc-shipping-editor">
      <input type="hidden" name="methods" value={JSON.stringify(methods)} />

      {methods.length === 0 && (
        <p className="zc-shipping-editor__empty">
          No shipping methods yet.
        </p>
      )}

      {methods.map((method, index) => (
        <div
          key={`${method.id}-${index}`}
          className="zc-shipping-editor__card"
        >
          <div className="zc-shipping-editor__card-head">
            <Input
              id={`shipping-name-${index}`}
              name={`shipping-name-${index}`}
              value={method.name}
              onValueChange={(value) => update(index, { name: value })}
              placeholder="Method name, for example Standard"
              aria-label={`Shipping method ${index + 1} name`}
              disabled={readOnly}
              className="zc-shipping-editor__input--name"
            />

            {!readOnly && (
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Remove ${method.name || 'shipping method'}`}
                className="zc-shipping-editor__remove"
              >
                <Trash size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <Input
            id={`shipping-desc-${index}`}
            name={`shipping-desc-${index}`}
            value={method.description}
            onValueChange={(value) => update(index, { description: value })}
            placeholder="Description shown at checkout (optional)"
            aria-label={`Shipping method ${index + 1} description`}
            disabled={readOnly}
            className="zc-shipping-editor__input--desc"
          />

          <div className="zc-shipping-editor__fields">
            <div className="zc-shipping-editor__field">
              <label htmlFor={`shipping-rate-${index}`} className="zc-shipping-editor__label">
                Rate (paise)
              </label>
              <Input
                id={`shipping-rate-${index}`}
                name={`shipping-rate-${index}`}
                type="number"
                min={0}
                step={100}
                value={String(method.ratePaise)}
                onValueChange={(value) =>
                  update(index, { ratePaise: Number(value) || 0 })
                }
                disabled={readOnly}
                align="end"
                className="zc-shipping-editor__input--rate"
              />
            </div>

            <div className="zc-shipping-editor__field">
              <label htmlFor={`shipping-days-${index}`} className="zc-shipping-editor__label">
                Days
              </label>
              <Input
                id={`shipping-days-${index}`}
                name={`shipping-days-${index}`}
                type="number"
                min={0}
                max={365}
                value={String(method.estimatedDays)}
                onValueChange={(value) =>
                  update(index, { estimatedDays: Number(value) || 0 })
                }
                disabled={readOnly}
                align="end"
                className="zc-shipping-editor__input--days"
              />
            </div>

            <label className="zc-shipping-editor__checkbox">
              <input
                type="checkbox"
                checked={method.enabled}
                onChange={(event) => update(index, { enabled: event.target.checked })}
                disabled={readOnly}
                className="zc-shipping-editor__checkbox-input"
              />
              Enabled
            </label>

            <label className="zc-shipping-editor__checkbox">
              <input
                type="checkbox"
                checked={method.codAvailable}
                onChange={(event) => update(index, { codAvailable: event.target.checked })}
                disabled={readOnly}
                className="zc-shipping-editor__checkbox-input"
              />
              Cash on delivery
            </label>
          </div>
        </div>
      ))}

      {!readOnly && (
        <button type="button" onClick={add} className="zc-shipping-editor__add-btn">
          <Plus size={15} aria-hidden="true" />
          Add shipping method
        </button>
      )}
    </div>
  )
}
