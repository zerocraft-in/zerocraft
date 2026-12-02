import { describe, it, expect } from 'vitest'
import {
  hasPermission,
  normalizeRole,
  getRolePermissions,
  hasWorkspaceAccess,
  allPermissions,
  type Permission,
  type Role,
  type Workspace,
} from '@/config/permissions'

describe('normalizeRole', () => {
  it.each([
    ['owner', 'owner'],
    ['admin', 'manager'],
    ['editor', 'manager'],
    ['viewer', 'staff'],
    [null, 'staff'],
    [undefined, 'staff'],
    ['unknown', 'staff'],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeRole(input)).toBe(expected)
  })
})

describe('getRolePermissions', () => {
  it('grants staff a subset', () => {
    const perms = getRolePermissions('staff')
    expect(perms).toContain('pos.write')
    expect(perms).not.toContain('store.settings.write')
  })

  it('grants manager more than staff', () => {
    const staff = getRolePermissions('staff')
    const manager = getRolePermissions('manager')
    staff.forEach((p) => expect(manager).toContain(p))
    expect(manager).toContain('store.settings.read')
  })

  it('grants owner everything', () => {
    const owner = getRolePermissions('owner')
    expect(owner.length).toBeGreaterThan(getRolePermissions('manager').length)
    expect(owner).toContain('system.admin')
  })
})

describe('hasPermission', () => {
  it('denies staff store settings write', () => {
    expect(hasPermission('staff', 'store.settings.write')).toBe(false)
  })

  it('allows manager store settings read', () => {
    expect(hasPermission('manager', 'store.settings.read')).toBe(true)
  })

  it('allows owner system admin', () => {
    expect(hasPermission('owner', 'system.admin')).toBe(true)
  })

  it('denies staff studio blog write', () => {
    expect(hasPermission('staff', 'studio.blog.write')).toBe(false)
  })

  it('allows manager studio blog write', () => {
    expect(hasPermission('manager', 'studio.blog.write')).toBe(true)
  })
})

describe('hasWorkspaceAccess', () => {
  it.each<[Role, Workspace]>([
    ['owner', 'studio'],
    ['owner', 'store'],
    ['manager', 'studio'],
    ['manager', 'store'],
    ['staff', 'studio'],
    ['staff', 'store'],
  ])('allows %s role to access %s workspace', (role, workspace) => {
    expect(hasWorkspaceAccess(role, workspace)).toBe(true)
  })
})

describe('allPermissions', () => {
  it('contains all expected permissions', () => {
    expect(allPermissions).toContain('studio.settings.read')
    expect(allPermissions).toContain('studio.settings.write')
    expect(allPermissions).toContain('studio.blog.write')
    expect(allPermissions).toContain('store.products.read')
    expect(allPermissions).toContain('store.products.write')
    expect(allPermissions).toContain('store.orders.read')
    expect(allPermissions).toContain('store.orders.write')
    expect(allPermissions).toContain('store.inventory.read')
    expect(allPermissions).toContain('store.inventory.write')
    expect(allPermissions).toContain('pos.write')
    expect(allPermissions).toContain('system.admin')
  })
})

describe('role hierarchy inheritance', () => {
  it('staff cannot write studio settings', () => {
    expect(hasPermission('staff', 'studio.settings.write')).toBe(false)
  })

  it('staff cannot write store settings', () => {
    expect(hasPermission('staff', 'store.settings.write')).toBe(false)
  })

  it('manager cannot write studio settings (owner only)', () => {
    expect(hasPermission('manager', 'studio.settings.write')).toBe(false)
  })

  it('manager cannot write store settings (owner only)', () => {
    expect(hasPermission('manager', 'store.settings.write')).toBe(false)
  })

  it('owner can write studio settings', () => {
    expect(hasPermission('owner', 'studio.settings.write')).toBe(true)
  })

  it('owner can write store settings', () => {
    expect(hasPermission('owner', 'store.settings.write')).toBe(true)
  })
})
