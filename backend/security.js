import dns from 'node:dns/promises'
import net from 'node:net'
import ipaddr from 'ipaddr.js'

export const validatePublicUrl = async (value) => {
  let url

  try {
    url = new URL(value)
  } catch {
    throw new Error('Invalid URL.')
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are allowed.')
  }

  if (url.username || url.password) {
    throw new Error('URLs containing credentials are not allowed.')
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local and internal hostnames are not allowed.')
  }

  let addresses

  if (net.isIP(hostname)) {
    addresses = [{ address: hostname }]
  } else {
    try {
      addresses = await dns.lookup(hostname, {
        all: true,
        verbatim: true,
      })
    } catch {
      throw new Error('The hostname could not be resolved.')
    }
  }

  if (!addresses.length) {
    throw new Error('The hostname has no valid IP addresses.')
  }

  for (const entry of addresses) {
    try {
      const address = ipaddr.process(entry.address)

      if (address.range() !== 'unicast') {
        throw new Error('Private, reserved, and non-public IP addresses are not allowed.')
      }
    } catch (error) {
      if (error.message.includes('not allowed')) {
        throw error
      }

      throw new Error('The URL resolved to an invalid IP address.')
    }
  }

  return {
    url,
    addresses: addresses.map((entry) => entry.address),
  }
}
