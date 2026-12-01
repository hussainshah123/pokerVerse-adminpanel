import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminNewsItem, BannerView, BroadcastView } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, PlatformBadge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog, ActionForm, type FieldDef } from "@/components/ui/action-dialog";
import { dateTime, num, titleCase, toInputDateTime } from "@/lib/format";
import { str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";
import { createBanner, createNews, deleteBanner, deleteNews, sendBroadcast, updateBanner, updateNews } from "./actions";

export const metadata: Metadata = { title: "Content" };

const TABS = [
  { id: "news", label: "News" },
  { id: "banners", label: "Banners" },
  { id: "broadcast", label: "Broadcast" },
];

function newsFields(n?: AdminNewsItem): FieldDef[] {
  return [
    { name: "title", label: "Title", required: true, defaultValue: n?.title, wide: true },
    { name: "body", label: "Body", type: "textarea", required: true, rows: 6, defaultValue: n?.body },
    { name: "category", label: "Category", type: "select", required: true, defaultValue: n?.category ?? "NEWS", options: opt(["NEWS", "EVENT", "UPDATE", "MAINTENANCE"]) },
    { name: "imageKey", label: "Image key", defaultValue: n?.imageKey, placeholder: "news/spring-league.png" },
    { name: "publishedAt", label: "Publish at (UTC)", type: "datetime-local", defaultValue: toInputDateTime(n?.publishedAt), help: "Blank = now" },
    { name: "expiresAt", label: "Expires at (UTC)", type: "datetime-local", defaultValue: toInputDateTime(n?.expiresAt), help: "Blank = never" },
    { name: "pinned", label: "Pin to top", type: "checkbox", defaultValue: n?.pinned },
  ];
}

function bannerFields(b?: BannerView): FieldDef[] {
  return [
    { name: "title", label: "Title", required: true, defaultValue: b?.title, wide: true },
    { name: "subtitle", label: "Subtitle", defaultValue: b?.subtitle, wide: true },
    { name: "imageKey", label: "Image key", required: true, defaultValue: b?.imageKey, placeholder: "banners/weekend-bonus.png" },
    { name: "deepLink", label: "Deep link", defaultValue: b?.deepLink, placeholder: "pokerverse://store" },
    { name: "startsAt", label: "Starts (UTC)", type: "datetime-local", defaultValue: toInputDateTime(b?.startsAt), help: "Blank = now" },
    { name: "endsAt", label: "Ends (UTC)", type: "datetime-local", defaultValue: toInputDateTime(b?.endsAt), help: "Blank = open-ended" },
    { name: "priority", label: "Priority", type: "number", defaultValue: b?.priority ?? 0, help: "Higher shows first" },
    { name: "active", label: "Active", type: "checkbox", defaultValue: b?.active ?? true },
  ];
}

export default async function ContentPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "news";
  const admin = await getAdmin();
  const manage = can(admin, "content.manage");
  return (
    <>
      <PageHeader eyebrow="Engagement" title="Content" description="In-app news feed, lobby banners and push/inbox broadcasts." />
      <Tabs tabs={TABS} active={tab} basePath="/content" />
      {tab === "news" && <News manage={manage} />}
      {tab === "banners" && <Banners manage={manage} />}
      {tab === "broadcast" && <Broadcasts canSend={can(admin, "notifications.broadcast")} />}
    </>
  );
}

async function News({ manage }: { manage: boolean }) {
  const res = await tryApi<{ items: AdminNewsItem[] }>(`${ADMIN_API}/content/news`);
  return (
    <Card
      title="News posts"
      actions={manage ? <ActionDialog action={createNews} label="New post" title="Create news post" variant="primary" fields={newsFields()} submitLabel="Publish" /> : undefined}
    >
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          rows={res.data.items}
          rowKey={(n) => n.id}
          empty="No news posts"
          columns={[
            {
              header: "Post",
              sort: (n) => n.title,
              cell: (n) => (
                <div className="max-w-md">
                  <p className="font-medium">
                    {n.pinned && <span className="mr-1 text-gold" title="Pinned">📌</span>}
                    {n.title}
                  </p>
                  <p className="line-clamp-2 text-xs text-subtle">{n.body}</p>
                </div>
              ),
            },
            { header: "Category", sort: (n) => n.category, cell: (n) => <Badge tone={n.category === "MAINTENANCE" ? "coral" : n.category === "EVENT" ? "gold" : "neutral"}>{titleCase(n.category)}</Badge> },
            { header: "State", sort: (n) => n.state, cell: (n) => <StatusBadge status={n.state} tone={n.state === "LIVE" ? "teal" : n.state === "SCHEDULED" ? "gold" : "neutral"} /> },
            { header: "Published", sort: (n) => n.publishedAt, cell: (n) => <span className="text-xs">{dateTime(n.publishedAt)}</span> },
            { header: "Expires", sort: (n) => n.expiresAt ?? Infinity, cell: (n) => <span className="text-xs">{n.expiresAt ? dateTime(n.expiresAt) : "Never"}</span> },
            {
              header: "",
              cell: (n) =>
                manage ? (
                  <div className="flex justify-end gap-1.5">
                    <ActionDialog action={updateNews.bind(null, n.id)} label="Edit" title="Edit news post" variant="outline" fields={newsFields(n)} submitLabel="Save" />
                    <ActionDialog action={deleteNews.bind(null, n.id)} label="Delete" title="Delete news post" description={`“${n.title}” will disappear from the app.`} danger variant="ghost" />
                  </div>
                ) : null,
            },
          ]}
        />
      )}
    </Card>
  );
}

async function Banners({ manage }: { manage: boolean }) {
  const res = await tryApi<{ items: BannerView[] }>(`${ADMIN_API}/content/banners`);
  return (
    <Card
      title="Lobby banners"
      subtitle="Players fetch active banners via GET /v1/banners"
      actions={manage ? <ActionDialog action={createBanner} label="New banner" title="Create banner" variant="primary" fields={bannerFields()} submitLabel="Create" /> : undefined}
    >
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          rows={res.data.items}
          rowKey={(b) => b.bannerId}
          empty="No banners"
          columns={[
            {
              header: "Banner",
              sort: (b) => b.title,
              cell: (b) => (
                <div>
                  <p className="font-medium">{b.title}</p>
                  {b.subtitle && <p className="text-xs text-subtle">{b.subtitle}</p>}
                  <p className="font-mono text-[11px] text-muted">{b.imageKey}</p>
                </div>
              ),
            },
            { header: "Deep link", cell: (b) => <span className="font-mono text-xs">{b.deepLink ?? "—"}</span> },
            { header: "Priority", align: "right", sort: (b) => b.priority, cell: (b) => num(b.priority) },
            { header: "Window", sort: (b) => b.startsAt, cell: (b) => <span className="text-xs">{dateTime(b.startsAt)} → {b.endsAt ? dateTime(b.endsAt) : "∞"}</span> },
            { header: "State", sort: (b) => (b.live ? 2 : b.active ? 1 : 0), cell: (b) => <StatusBadge status={b.live ? "LIVE" : b.active ? "SCHEDULED" : "DISABLED"} /> },
            {
              header: "",
              cell: (b) =>
                manage ? (
                  <div className="flex justify-end gap-1.5">
                    <ActionDialog action={updateBanner.bind(null, b.bannerId)} label="Edit" title="Edit banner" variant="outline" fields={bannerFields(b)} submitLabel="Save" />
                    <ActionDialog action={deleteBanner.bind(null, b.bannerId)} label="Delete" title="Delete banner" description={`“${b.title}” will be removed from the lobby.`} danger variant="ghost" />
                  </div>
                ) : null,
            },
          ]}
        />
      )}
    </Card>
  );
}

async function Broadcasts({ canSend }: { canSend: boolean }) {
  const res = await tryApi<{ items: BroadcastView[] }>(`${ADMIN_API}/content/broadcasts`);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <Card title="Send broadcast" subtitle="Inbox + push through the notification pipeline (respects player preferences and quiet hours). Max 1 per 5 min, 10 per day." className="xl:col-span-2">
        {canSend ? (
          <ActionForm
            action={sendBroadcast}
            requireReason
            danger
            submitLabel="Send to players"
            fields={[
              { name: "title", label: "Title", required: true, minLength: 3, wide: true, placeholder: "Weekend bonus is live!" },
              { name: "body", label: "Message", type: "textarea", required: true, minLength: 3, placeholder: "3–300 characters" },
              {
                name: "platform",
                label: "Platform segment",
                type: "select",
                options: [
                  { value: "ANDROID", label: "Android only" },
                  { value: "IOS", label: "iOS only" },
                ],
                help: "Blank = everyone",
              },
              {
                name: "vip",
                label: "VIP segment",
                type: "select",
                options: [
                  { value: "true", label: "VIP only" },
                  { value: "false", label: "Non-VIP only" },
                ],
              },
              { name: "deepLink", label: "Deep link", placeholder: "pokerverse://events", wide: true },
            ]}
          />
        ) : (
          <p className="text-sm text-muted">Your role lacks notifications.broadcast.</p>
        )}
      </Card>
      <Card title="History" className="xl:col-span-3">
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <DataTable
            rows={res.data.items}
            rowKey={(b) => b.broadcastId}
            empty="No broadcasts sent yet"
            columns={[
              { header: "Sent", sort: (b) => b.at, cell: (b) => <span className="text-xs">{dateTime(b.at)}</span> },
              {
                header: "Message",
                cell: (b) => (
                  <div className="max-w-sm">
                    <p className="font-medium">{b.title}</p>
                    <p className="line-clamp-2 text-xs text-subtle">{b.body}</p>
                  </div>
                ),
              },
              {
                header: "Segment",
                cell: (b) => (
                  <div className="flex flex-wrap gap-1">
                    {b.segment.platform ? <PlatformBadge platform={b.segment.platform} /> : <Badge>All platforms</Badge>}
                    {b.segment.vip !== undefined && <Badge tone="gold">{b.segment.vip ? "VIP" : "Non-VIP"}</Badge>}
                  </div>
                ),
              },
              { header: "Recipients", align: "right", sort: (b) => b.recipients, cell: (b) => num(b.recipients) },
              { header: "By", cell: (b) => <span className="text-xs">{b.by}</span> },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
