export function amountToMinor(amount: string | number): number {
  const value = String(amount).trim()

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error('Amount must be a positive number with up to 2 decimal places')
  }

  const [majorPart, minorPart = ''] = value.split('.')

  const major = Number(majorPart)
  const minor = Number(minorPart.padEnd(2, '0'))

  const result = major * 100 + minor

  if (!Number.isSafeInteger(result) || result <= 0) {
    throw new Error('Amount is invalid')
  }

  return result
}

export function minorToAmount(amountMinor: number): string {
  const major = Math.floor(amountMinor / 100)
  const minor = amountMinor % 100

  return `${major}.${String(minor).padStart(2, '0')}`
}

export function calculateFeeMinor(amountMinor: number, feeBps: number): number {
  return Math.round((amountMinor * feeBps) / 10000)
}