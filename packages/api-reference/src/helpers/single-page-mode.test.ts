import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import {
  collapseUnrelatedEntries,
  getFirstEntry,
  getSinglePageCss,
  getSinglePageTarget,
  withSinglePageExpansion,
} from './single-page-mode'

type Entry = { id: string; type: string; parent?: Entry; children?: Entry[] }

/** A document with an introduction and two tags, each with one operation */
const createState = (expanded: Record<string, boolean> = {}) => {
  const document: Entry = { id: 'doc', type: 'document', children: [] }
  const introduction: Entry = { id: 'doc/description/introduction', type: 'text', parent: document }
  const heading: Entry = { id: 'doc/description/limits', type: 'text', parent: introduction }
  introduction.children = [heading]
  const orders: Entry = { id: 'doc/tag/orders', type: 'tag', parent: document }
  const createOrder: Entry = { id: 'doc/tag/orders/POST/orders', type: 'operation', parent: orders }
  orders.children = [createOrder]
  const users: Entry = { id: 'doc/tag/users', type: 'tag', parent: document }
  const getUser: Entry = { id: 'doc/tag/users/GET/users', type: 'operation', parent: users }
  users.children = [getUser]
  document.children = [introduction, orders, users]

  const index = new Map<string, Entry>(
    [document, introduction, heading, orders, createOrder, users, getUser].map((entry) => [entry.id, entry]),
  )
  const expandedItems = ref<Record<string, boolean>>({ ...expanded })

  return {
    items: ref<Entry[]>([document]),
    expandedItems,
    selectedItem: ref<string | null>(null),
    getEntryById: (id: string) => index.get(id),
    setExpanded: vi.fn((id: string, value: boolean) => {
      expandedItems.value[id] = value
    }),
  }
}

describe('single-page-mode', () => {
  describe('collapseUnrelatedEntries', () => {
    it('collapses other tags when a tag is expanded', () => {
      const state = createState({ 'doc': true, 'doc/tag/users': true, 'doc/description/introduction': true })

      collapseUnrelatedEntries(state, 'doc/tag/orders')

      expect(state.expandedItems.value).toEqual({
        'doc': true,
        'doc/tag/users': false,
        'doc/description/introduction': false,
      })
    })

    it('keeps the parent tag of an operation open', () => {
      const state = createState({ 'doc': true, 'doc/tag/orders': true, 'doc/tag/users': true })

      collapseUnrelatedEntries(state, 'doc/tag/orders/POST/orders')

      expect(state.expandedItems.value).toEqual({ 'doc': true, 'doc/tag/orders': true, 'doc/tag/users': false })
    })

    it('keeps children open when a parent is expanded', () => {
      const state = createState({ 'doc': true, 'doc/tag/orders': true })

      collapseUnrelatedEntries(state, 'doc')

      expect(state.expandedItems.value).toEqual({ 'doc': true, 'doc/tag/orders': true })
    })
  })

  describe('withSinglePageExpansion', () => {
    it('collapses unrelated entries before expanding while active', () => {
      const state = createState({ 'doc/tag/users': true })
      const wrapped = withSinglePageExpansion(state, () => true)

      wrapped.setExpanded('doc/tag/orders', true)

      expect(state.setExpanded).toHaveBeenCalledWith('doc/tag/orders', true)
      expect(state.expandedItems.value).toEqual({ 'doc/tag/users': false, 'doc/tag/orders': true })
    })

    it('leaves other entries open while inactive', () => {
      const state = createState({ 'doc/tag/users': true })
      const wrapped = withSinglePageExpansion(state, () => false)

      wrapped.setExpanded('doc/tag/orders', true)

      expect(state.expandedItems.value).toEqual({ 'doc/tag/users': true, 'doc/tag/orders': true })
    })

    it('only collapses the given entry when collapsing', () => {
      const state = createState({ 'doc/tag/users': true, 'doc/tag/orders': true })
      const wrapped = withSinglePageExpansion(state, () => true)

      wrapped.setExpanded('doc/tag/orders', false)

      expect(state.expandedItems.value).toEqual({ 'doc/tag/users': true, 'doc/tag/orders': false })
    })
  })

  describe('getFirstEntry', () => {
    it('returns the first entry below the document', () => {
      const state = createState()

      expect(getFirstEntry(state.items.value)?.id).toBe('doc/description/introduction')
    })

    it('returns undefined without entries', () => {
      expect(getFirstEntry([])).toBeUndefined()
    })
  })

  describe('getSinglePageTarget', () => {
    it('targets the whole introduction for a description heading', () => {
      const state = createState()

      expect(getSinglePageTarget(state.getEntryById('doc/description/limits'))).toBe('.introduction-section')
      expect(getSinglePageTarget(state.getEntryById('doc/description/introduction'))).toBe('.introduction-section')
    })

    it('targets the block of a tag or an operation by id', () => {
      const state = createState()

      expect(getSinglePageTarget(state.getEntryById('doc/tag/orders'))).toBe('[id="doc/tag/orders"]')
    })

    it('escapes quotes and backslashes in ids', () => {
      expect(getSinglePageTarget({ id: 'a"b\\c', type: 'operation' })).toBe('[id="a\\"b\\\\c"]')
    })

    it('returns undefined without an entry', () => {
      expect(getSinglePageTarget(undefined)).toBeUndefined()
    })
  })

  describe('getSinglePageCss', () => {
    it('hides the blocks around the target on wide screens only', () => {
      const css = getSinglePageCss('[id="doc/tag/orders"]')

      expect(css).toContain('@media (min-width: 1000px)')
      expect(css).toContain(
        ':is(.references-container, .references-container :has([id="doc/tag/orders"])) > :not([id="doc/tag/orders"]):not(:has([id="doc/tag/orders"]))',
      )
      expect(css).toContain('display: none !important')
    })

    it('returns an empty string without a target', () => {
      expect(getSinglePageCss(undefined)).toBe('')
    })
  })
})
