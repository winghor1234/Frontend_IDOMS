import { describe, expect, it } from 'vitest'
import { isHttpUrl, toDirectImageUrl } from './direct-image-url'

/** Mirrors `nafri-backend/src/infra/storage/remote-image.test.ts` — keep the two in step. */
describe('toDirectImageUrl', () => {
  it('rewrites a Google Drive share link to the thumbnail endpoint', () => {
    expect(
      toDirectImageUrl(
        'https://drive.google.com/file/d/1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS/view?usp=sharing'
      )
    ).toBe(
      'https://drive.google.com/thumbnail?id=1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS&sz=w1600'
    )
  })

  it.each([
    'https://drive.google.com/open?id=1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS',
    'https://drive.google.com/uc?export=view&id=1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS',
    'https://docs.google.com/uc?id=1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS',
  ])('rewrites the id-bearing Drive form %s', (url) => {
    expect(toDirectImageUrl(url)).toContain(
      'drive.google.com/thumbnail?id=1DkV1Z9bEaV6XFtu0L7FIpwDc-lqFXfrS'
    )
  })

  it('leaves an already-direct Drive thumbnail alone', () => {
    const url = 'https://drive.google.com/thumbnail?id=abcdefghij&sz=w400'
    expect(toDirectImageUrl(url)).toBe(url)
  })

  it('asks Dropbox for the raw file', () => {
    expect(
      toDirectImageUrl('https://www.dropbox.com/s/abc123/beans.jpg?dl=0')
    ).toBe('https://www.dropbox.com/s/abc123/beans.jpg?raw=1')
  })

  it('rewrites a GitHub blob page to raw', () => {
    expect(
      toDirectImageUrl('https://github.com/acme/repo/blob/main/img/beans.png')
    ).toBe('https://raw.githubusercontent.com/acme/repo/main/img/beans.png')
  })

  it.each(['https://cdn.example.com/beans.jpg', 'not a url', ''])(
    'passes %s through untouched',
    (url) => {
      expect(toDirectImageUrl(url)).toBe(url)
    }
  )

  it('trims surrounding whitespace from a pasted link', () => {
    expect(toDirectImageUrl('  https://cdn.example.com/beans.jpg  ')).toBe(
      'https://cdn.example.com/beans.jpg'
    )
  })
})

describe('isHttpUrl', () => {
  it.each([
    ['https://cdn.example.com/a.png', true],
    ['  http://example.com/a.png', true],
    ['ftp://example.com/a.png', false],
    ['example.com/a.png', false],
    ['', false],
  ])('%s → %s', (url, expected) => {
    expect(isHttpUrl(url)).toBe(expected)
  })
})
