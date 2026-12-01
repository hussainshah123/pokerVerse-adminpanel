"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { BroadcastRequest, BroadcastView, NewsCategoryView, UpsertBannerRequest, UpsertNewsRequest } from "@/lib/admin.contracts";
import { fbool, fdate, fint, freason, freq, fstr, run } from "@/lib/mutate";
import { num } from "@/lib/format";

const ms = (iso: string | undefined) => (iso ? Date.parse(iso) : undefined);

function readNews(fd: FormData): UpsertNewsRequest {
  return {
    title: freq(fd, "title"),
    body: freq(fd, "body"),
    category: (fstr(fd, "category") ?? "NEWS") as NewsCategoryView,
    imageKey: fstr(fd, "imageKey") ?? null,
    pinned: fbool(fd, "pinned"),
    publishedAt: ms(fdate(fd, "publishedAt")),
    expiresAt: ms(fdate(fd, "expiresAt")) ?? null,
  };
}

export async function createNews(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/news`, { method: "POST", body: readNews(fd) }), "News post created");
}
export async function updateNews(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/news/${encodeURIComponent(id)}`, { method: "PATCH", body: readNews(fd) }), "News post updated");
}
export async function deleteNews(id: string): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/news/${encodeURIComponent(id)}`, { method: "DELETE" }), "News post deleted");
}

function readBanner(fd: FormData): UpsertBannerRequest {
  return {
    title: freq(fd, "title"),
    subtitle: fstr(fd, "subtitle") ?? null,
    imageKey: freq(fd, "imageKey"),
    deepLink: fstr(fd, "deepLink") ?? null,
    startsAt: ms(fdate(fd, "startsAt")),
    endsAt: ms(fdate(fd, "endsAt")) ?? null,
    priority: fint(fd, "priority") ?? 0,
    active: fbool(fd, "active"),
  };
}

export async function createBanner(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/banners`, { method: "POST", body: readBanner(fd) }), "Banner created");
}
export async function updateBanner(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/banners/${encodeURIComponent(id)}`, { method: "PATCH", body: readBanner(fd) }), "Banner updated");
}
export async function deleteBanner(id: string): Promise<ActionState> {
  return run(() => api(`${ADMIN_API}/content/banners/${encodeURIComponent(id)}`, { method: "DELETE" }), "Banner deleted");
}

export async function sendBroadcast(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const platform = fstr(fd, "platform");
  const vip = fstr(fd, "vip");
  const segment: BroadcastRequest["segment"] = {};
  if (platform === "ANDROID" || platform === "IOS") segment.platform = platform;
  if (vip === "true" || vip === "false") segment.vip = vip === "true";
  return run(
    () =>
      api<BroadcastView>(`${ADMIN_API}/content/broadcasts`, {
        method: "POST",
        body: { title: freq(fd, "title"), body: freq(fd, "body"), segment, deepLink: fstr(fd, "deepLink"), reason: freason(fd) } satisfies BroadcastRequest,
      }),
    (r) => `Broadcast queued for ${num((r as BroadcastView).recipients)} players`,
  );
}
