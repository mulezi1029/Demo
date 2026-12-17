import { deepStrictEqual } from 'node:assert'

// 记录实际运行结果，供命令行和离线讲义共用。旧版的已知问题也有明确的预期。
export const results: { step: number; label: string; value: unknown }[] = []

export function show(step: number, label: string, actual: unknown, expected: unknown) {
  deepStrictEqual(actual, expected, label)
  results.push({ step, label, value: structuredClone(actual) })
}
