import { describe, it, mock } from 'node:test'
import dns from 'node:dns/promises'
import assert from 'node:assert/strict'
import { validatePublicUrl } from '../security.js'

describe('validatePublicUrl', () => {
  it('accepts a public IPv4 address over HTTPS', async () => {
    const result = await validatePublicUrl('https://8.8.8.8')

    assert.equal(result.url.protocol, 'https:')
    assert.deepEqual(result.addresses, ['8.8.8.8'])
  })

  it('accepts a public IPv4 address over HTTP', async () => {
    const result = await validatePublicUrl('http://1.1.1.1')

    assert.equal(result.url.protocol, 'http:')
    assert.deepEqual(result.addresses, ['1.1.1.1'])
  })

  it('rejects malformed URLs', async () => {
    await assert.rejects(
      validatePublicUrl('not-a-valid-url'),
      /Invalid URL/
    )
  })

  it('rejects non-HTTP protocols', async () => {
    await assert.rejects(
      validatePublicUrl('ftp://example.com'),
      /Only HTTP and HTTPS/
    )
  })

  it('rejects URLs containing credentials', async () => {
    await assert.rejects(
      validatePublicUrl('https://user:password@example.com'),
      /credentials/
    )
  })

  it('rejects localhost', async () => {
    await assert.rejects(
      validatePublicUrl('http://localhost'),
      /Local and internal/
    )
  })

  it('rejects localhost subdomains', async () => {
    await assert.rejects(
      validatePublicUrl('http://api.localhost'),
      /Local and internal/
    )
  })

  it('rejects internal hostnames', async () => {
    await assert.rejects(
      validatePublicUrl('http://service.internal'),
      /Local and internal/
    )
  })

  it('rejects loopback IPv4 addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://127.0.0.1'),
      /not allowed/
    )
  })

  it('rejects private IPv4 addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://192.168.1.1'),
      /not allowed/
    )
  })

  it('rejects private network addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://10.0.0.1'),
      /not allowed/
    )
  })

  it('rejects cloud metadata link-local addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://169.254.169.254'),
      /not allowed/
    )
  })

  it('rejects IPv6 loopback', async () => {
    await assert.rejects(
      validatePublicUrl('http://[::1]'),
      /not allowed/
    )
  })

  it('rejects IPv6 unique-local addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://[fc00::1]'),
      /not allowed/
    )
  })

  it('rejects IPv6 link-local addresses', async () => {
    await assert.rejects(
      validatePublicUrl('http://[fe80::1]'),
      /not allowed/
    )
  })


  it('rejects a hostname resolving to a private IP', async (t) => {
    t.mock.method(dns, 'lookup', async () => [
      { address: '192.168.1.10', family: 4 },
    ])

    await assert.rejects(
      validatePublicUrl('https://example.test'),
      /not allowed/
    )
  })

  it('rejects a hostname if any resolved IP is private', async (t) => {
    t.mock.method(dns, 'lookup', async () => [
      { address: '8.8.8.8', family: 4 },
      { address: '10.0.0.5', family: 4 },
    ])

    await assert.rejects(
      validatePublicUrl('https://example.test'),
      /not allowed/
    )
  })

  it('accepts a hostname resolving only to public IPs', async (t) => {
    t.mock.method(dns, 'lookup', async () => [
      { address: '8.8.8.8', family: 4 },
      { address: '1.1.1.1', family: 4 },
    ])

    const result = await validatePublicUrl('https://example.test')

    assert.deepEqual(result.addresses, ['8.8.8.8', '1.1.1.1'])
  })

})
