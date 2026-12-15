import type { Meta2dData } from '@meta2d/core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { persistProjectsToStorage } from '../src/composables/meta2d/projects'
import type { ProjectRecord } from '../src/types'

vi.hoisted(() => {
  if (typeof globalThis.location === 'undefined') {
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      writable: true,
      value: {
        href: 'http://localhost/',
        host: 'localhost',
        hostname: 'localhost',
        origin: 'http://localhost',
        pathname: '/',
        search: '',
        hash: '',
      },
    })
  }
})

function mockLocalStorage(impl: Partial<Storage>) {
  const store = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k)
    },
    setItem: (k: string, v: string) => {
      store.set(k, v)
    },
    ...impl,
  }
  vi.stubGlobal('localStorage', storage)
  return store
}

describe('persistProjectsToStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns false when localStorage throws QuotaExceededError even after thumbnail strip', () => {
    mockLocalStorage({
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    })
    const list: ProjectRecord[] = [
      { id: 'p1', name: 'Diagram 1', updatedAt: 1, thumbnail: 'data:image/png;base64,xxx', data: { pens: [] } as unknown as Meta2dData },
    ]
    expect(persistProjectsToStorage(list, 'p1')).toBe(false)
  })

  it('retries without thumbnails when first write hits quota and succeeds on second write', () => {
    let attempts = 0
    const store = mockLocalStorage({
      setItem: (k: string, v: string) => {
        attempts += 1
        if (attempts === 1) {
          throw new Error('QuotaExceededError')
        }
        store.set(k, v)
      },
    })
    const list: ProjectRecord[] = [
      { id: 'p1', name: 'Diagram 1', updatedAt: 1, thumbnail: 'data:image/png;base64,HUGE', data: { pens: [] } as unknown as Meta2dData },
    ]
    expect(persistProjectsToStorage(list, 'p1')).toBe(true)
    const stored = JSON.parse(store.get('meta2d-projects') || '[]')
    expect(stored[0].thumbnail).toBeUndefined()
  })
})
