"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { RuntimeSettingsView, UpdateSettingsRequest } from "@/lib/admin.contracts";
import { fbool, fdate, freason, freq, fstr, run, ValidationError } from "@/lib/mutate";

const SEMVER = /^\d+\.\d+\.\d+$/;
const FLAG_KEY = /^[A-Za-z0-9_.-]{1,64}$/;

function patch(body: UpdateSettingsRequest) {
  return api<RuntimeSettingsView>(`${ADMIN_API}/settings`, { method: "PATCH", body });
}

function cmp(a: string, b: string) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

export async function updatePlatform(platform: "android" | "ios", _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => {
    const minSupportedVersion = freq(fd, "minSupportedVersion");
    const latestVersion = freq(fd, "latestVersion");
    const storeUrl = freq(fd, "storeUrl");
    if (!SEMVER.test(minSupportedVersion) || !SEMVER.test(latestVersion)) throw new ValidationError("Versions must be x.y.z");
    if (cmp(latestVersion, minSupportedVersion) < 0) throw new ValidationError("Latest version must be ≥ minimum supported");
    if (!storeUrl.startsWith("https://")) throw new ValidationError("Store URL must be https");
    return patch({ reason: freason(fd), platforms: { [platform]: { minSupportedVersion, latestVersion, storeUrl } } });
  }, `${platform === "ios" ? "iOS" : "Android"} settings saved`);
}

export async function setMaintenance(active: boolean, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => {
    const until = fdate(fd, "until");
    return patch({
      reason: freason(fd),
      maintenance: { active, message: fstr(fd, "message"), until: until ? Date.parse(until) : null },
    });
  }, active ? "Maintenance mode ON — players see the maintenance screen" : "Maintenance mode OFF");
}

export async function setFlag(key: string, value: boolean | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => patch({ reason: freason(fd), featureFlags: { [key]: value } }),
    value === null ? `Flag ${key} reset to default` : `Flag ${key} ${value ? "enabled" : "disabled"}`,
  );
}

export async function addFlag(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => {
    const key = freq(fd, "key");
    if (!FLAG_KEY.test(key)) throw new ValidationError("Flag keys: 1–64 chars of A–Z a–z 0–9 _ . -");
    return patch({ reason: freason(fd), featureFlags: { [key]: fbool(fd, "value") } });
  }, "Flag saved");
}

export async function rollbackSettings(version: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<RuntimeSettingsView>(`${ADMIN_API}/settings/rollback`, { method: "POST", body: { version, reason: freason(fd) } }),
    version === 0 ? "Rolled back to environment defaults" : `Rolled back to version ${version}`,
  );
}
