import type { PlatformMethodMatrix, SignupMethod, SignupPlatform } from "./admin.contracts";

export const PLATFORMS: SignupPlatform[] = ["ANDROID", "IOS", "WEB", "UNKNOWN"];
export const METHODS: SignupMethod[] = ["GUEST", "EMAIL", "GOOGLE", "APPLE"];

export function byPlatform(m: PlatformMethodMatrix | undefined): Record<SignupPlatform, number> {
  const out = { ANDROID: 0, IOS: 0, WEB: 0, UNKNOWN: 0 } as Record<SignupPlatform, number>;
  if (!m) return out;
  for (const p of Object.keys(m) as SignupPlatform[]) {
    out[p] = (out[p] ?? 0) + Object.values(m[p] ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  }
  return out;
}

export function byMethod(m: PlatformMethodMatrix | undefined): Record<SignupMethod, number> {
  const out = { GUEST: 0, EMAIL: 0, GOOGLE: 0, APPLE: 0 } as Record<SignupMethod, number>;
  if (!m) return out;
  for (const p of Object.keys(m) as SignupPlatform[]) {
    for (const [k, v] of Object.entries(m[p] ?? {})) out[k as SignupMethod] = (out[k as SignupMethod] ?? 0) + (v ?? 0);
  }
  return out;
}

export function cell(m: PlatformMethodMatrix | undefined, p: SignupPlatform, k: SignupMethod): number {
  return m?.[p]?.[k] ?? 0;
}
