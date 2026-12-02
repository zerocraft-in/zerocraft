'use client'
import { useActionState, useEffect, useState } from 'react'
import { MapPin, PencilSimple, Plus } from '@phosphor-icons/react'
import { SettingsField } from '../SettingsField'
import { SettingsSwitch } from '../SettingsSwitch'
import { SettingsFieldErrorsProvider } from '../SettingsFieldErrors'
import { DangerAction } from '../DangerAction'
import { idleState, type ActionState } from '../../../lib/settings/types'
import type { Warehouse } from '../../../lib/settings/types'

type WarehouseAction = (
  previous: ActionState,
  formData: FormData
) => Promise<ActionState>

/** The add and edit form for a warehouse. */
function WarehouseForm({
  action,
  warehouse,
  idPrefix,
  open,
  onOpenChange,
}: {
  action: WarehouseAction
  warehouse: Warehouse | null
  idPrefix: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [state, formAction] = useActionState(action, idleState)

  // The form closes itself once the warehouse is saved.
  useEffect(() => {
    if (state.status === 'success') onOpenChange(false)
  }, [state, onOpenChange])

  if (!open) return null

  const address = warehouse?.address ?? {}

  return (
    <SettingsFieldErrorsProvider errors={state.fieldErrors ?? {}}>
      <form action={formAction} className="zc-warehouse-form">
        {warehouse && <input type="hidden" name="id" value={warehouse.id} />}

        <div className="zc-warehouse-form__grid">
          <SettingsField
            id={`${idPrefix}-name`}
            name="name"
            label="Name"
            defaultValue={warehouse?.name ?? ''}
            placeholder="Mumbai warehouse"
            required
          />
          <SettingsField
            id={`${idPrefix}-code`}
            name="code"
            label="Code"
            defaultValue={warehouse?.code ?? ''}
            placeholder="BOM-01"
            required
            className="zc-font-mono zc-uppercase"
          />
        </div>

        <div className="zc-warehouse-form__grid">
          <SettingsField
            id={`${idPrefix}-line1`}
            name="line1"
            label="Address line 1"
            defaultValue={address.line1 ?? ''}
          />
          <SettingsField
            id={`${idPrefix}-line2`}
            name="line2"
            label="Address line 2"
            defaultValue={address.line2 ?? ''}
          />
          <SettingsField
            id={`${idPrefix}-city`}
            name="city"
            label="City"
            defaultValue={address.city ?? ''}
          />
          <SettingsField
            id={`${idPrefix}-state`}
            name="state"
            label="State"
            defaultValue={address.state ?? ''}
          />
          <SettingsField
            id={`${idPrefix}-postal`}
            name="postalCode"
            label="Postal code"
            defaultValue={address.postalCode ?? ''}
          />
          <SettingsField
            id={`${idPrefix}-country`}
            name="country"
            label="Country"
            defaultValue={address.country ?? ''}
          />
        </div>

        <div className="zc-warehouse-form__switches">
          <SettingsSwitch
            id={`${idPrefix}-active`}
            name="isActive"
            label="Active"
            defaultChecked={warehouse?.is_active ?? true}
          />
          <SettingsSwitch
            id={`${idPrefix}-default`}
            name="isDefault"
            label="Default warehouse"
            defaultChecked={warehouse?.is_default ?? false}
          />
        </div>

        <div className="zc-warehouse-form__actions">
          <button type="submit" className="zc-warehouse-form__save-btn">
            {warehouse ? 'Save warehouse' : 'Add warehouse'}
          </button>
          <button type="button" onClick={() => onOpenChange(false)} className="zc-warehouse-form__cancel-btn">
            Cancel
          </button>
        </div>

        {state.status === 'error' && state.message && (
          <p role="alert" className="zc-warehouse-form__error">{state.message}</p>
        )}
      </form>
    </SettingsFieldErrorsProvider>
  )
}

/** The edit button and the form it opens. */
function EditWarehouse({
  action,
  warehouse,
  idPrefix,
}: {
  action: WarehouseAction
  warehouse: Warehouse
  idPrefix: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="zc-warehouse-edit-btn"
      >
        <PencilSimple size={14} aria-hidden="true" />
        Edit
      </button>

      <WarehouseForm
        action={action}
        warehouse={warehouse}
        idPrefix={idPrefix}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}

function SetDefaultButton({
  id,
  action,
}: {
  id: string
  action: WarehouseAction
}) {
  const [state, formAction] = useActionState(action, idleState)

  return (
    <form action={formAction} className="zc-warehouse-set-default">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="zc-warehouse-set-default__btn">
        Make default
      </button>
      {state.status === 'error' && state.message && (
        <p className="zc-warehouse-set-default__error">{state.message}</p>
      )}
    </form>
  )
}

/** The warehouse list, with the add and edit forms. */
export function WarehousesPanel({
  warehouses,
  actions,
  readOnly,
}: {
  warehouses: Warehouse[]
  actions: {
    create: WarehouseAction
    update: WarehouseAction
    setDefault: WarehouseAction
    remove: WarehouseAction
  }
  readOnly?: boolean
}) {
  const [creating, setCreating] = useState(false)

  return (
    <div className="zc-warehouses-panel">
      {warehouses.length === 0 ? (
        <p className="zc-warehouses-panel__empty">
          No warehouses yet.
        </p>
      ) : (
        warehouses.map((warehouse) => (
          <div key={warehouse.id} className="zc-warehouses-panel__card">
            <div className="zc-warehouses-panel__card-body">
              <div className="zc-warehouses-panel__info">
                <span className="zc-warehouses-panel__icon">
                  <MapPin size={16} aria-hidden="true" />
                </span>
                <div className="zc-warehouses-panel__text">
                  <p className="zc-warehouses-panel__name">
                    {warehouse.name}
                    {warehouse.is_default && (
                      <span className="zc-warehouses-panel__badge--default">Default</span>
                    )}
                    {!warehouse.is_active && (
                      <span className="zc-warehouses-panel__badge--inactive">Inactive</span>
                    )}
                  </p>
                  <p className="zc-warehouses-panel__subtitle">
                    <span className="zc-font-mono">{warehouse.code}</span>
                    {warehouse.address?.city ? ` · ${warehouse.address.city}` : ''}
                    {warehouse.address?.country ? `, ${warehouse.address.country}` : ''}
                  </p>
                </div>
              </div>

              {!readOnly && (
                <div className="zc-warehouses-panel__actions">
                  {!warehouse.is_default && (
                    <SetDefaultButton id={warehouse.id} action={actions.setDefault} />
                  )}
                  <EditWarehouse
                    action={actions.update}
                    warehouse={warehouse}
                    idPrefix={`warehouse-${warehouse.id}`}
                  />
                  <DangerAction
                    label="Remove"
                    confirmLabel="Remove"
                    confirmHint="The warehouse is deleted."
                    action={actions.remove}
                    fields={{ id: warehouse.id }}
                  />
                </div>
              )}
            </div>
          </div>
        ))
      )}

      {!readOnly &&
        (creating ? (
          <WarehouseForm
            action={actions.create}
            warehouse={null}
            idPrefix="warehouse-new"
            open={creating}
            onOpenChange={setCreating}
          />
        ) : (
          <button type="button" onClick={() => setCreating(true)} className="zc-warehouses-panel__add-btn">
            <Plus size={15} aria-hidden="true" />
            Add warehouse
          </button>
        ))}
    </div>
  )
}
