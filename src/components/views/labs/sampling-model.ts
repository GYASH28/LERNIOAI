const TAU = Math.PI * 2

export function aliasFrequency(signalHz: number, sampleHz: number) {
  if (!Number.isFinite(signalHz) || !Number.isFinite(sampleHz) || signalHz < 0 || sampleHz <= 0) return null
  const remainder = signalHz % sampleHz
  return Math.min(remainder, sampleHz - remainder)
}

export function sampleWave(signalHz: number, sampleHz: number, bits: number) {
  if (!Number.isInteger(bits) || bits < 1 || bits > 12 || sampleHz > 120 || !Number.isInteger(sampleHz) ||
      aliasFrequency(signalHz, sampleHz) === null) return []
  const levels = 2 ** bits
  return Array.from({ length: sampleHz + 1 }, (_, i) => {
    const second = i / sampleHz
    const value = Math.sin(TAU * signalHz * second)
    const index = Math.max(0, Math.min(levels - 1, Math.round((value + 1) / 2 * (levels - 1))))
    return { second, value, index, quantized: 2 * index / (levels - 1) - 1, word: index.toString(2).padStart(bits, '0') }
  })
}
