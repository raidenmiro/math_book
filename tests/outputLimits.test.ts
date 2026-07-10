import { describe, expect, it } from 'vitest'
import { clipText, LimitedTextBuffer } from '../docs/.vitepress/theme/features/python-exercises/outputLimits'

describe('output resource limits', () => {
  it('keeps short stdout and adds line breaks between batches', () => {
    const buffer = new LimitedTextBuffer(100, '…')
    buffer.append('one')
    buffer.append('two')
    expect(buffer.value()).toBe('one\ntwo')
  })

  it('truncates output once and never grows past the limit', () => {
    const buffer = new LimitedTextBuffer(10, '[cut]')
    buffer.append('123456789012345')
    buffer.append('more')
    expect(buffer.value()).toBe('12345[cut]')
    expect(buffer.value()).toHaveLength(10)
  })

  it('clips traceback-sized strings without object coercion surprises', () => {
    expect(clipText('123456', 5, '…')).toBe('1234…')
  })
})
