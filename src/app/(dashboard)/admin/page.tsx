import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { getSiteOverviewAction, type SiteOverview } from "@/actions/overview";

// Admin home: what is on the website right now, straight from the database.
export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  Published: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
  Draft: "bg-slate-100 text-slate-600 border border-slate-200/80",
  Scheduled: "bg-blue-50 text-blue-700 border border-blue-200/80",
  Archived: "bg-slate-100 text-slate-400 border border-slate-200/60",
};

function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function Stat({ label, value, note, href }: { label: string; value: number; note: string; href: string }) {
  return (
    <Link href={href} className="px-4 py-3 flex flex-col justify-between hover:bg-[#f8fafc] transition-colors">
      <span className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b]">{label}</span>
      <span className="mt-1 text-[22px] font-bold text-[#0f172a] tabular-nums leading-tight">{value}</span>
      <span className="text-[11px] text-[#64748b] mt-0.5">{note}</span>
    </Link>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-[#e2e8f0] rounded-[6px] flex flex-col min-w-0 shadow-2xs">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#e2e8f0] bg-[#f8fafc]/70">
        <h2 className="text-[12.5px] font-semibold text-[#0f172a]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-3.5 py-5 text-[12px] text-[#64748b]">{children}</p>;
}

export default async function AdminOverviewPage() {
  const res = await getSiteOverviewAction();
  if (!res.success || !res.overview) {
    return (
      <div className="flex-1 px-4 sm:px-5 py-4">
        <h1 className="text-[18px] font-semibold text-[#0f172a]">Overview</h1>
        <p role="alert" className="mt-3 rounded-[6px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-800">
          Could not load the overview: {res.error ?? "unknown error"}
        </p>
      </div>
    );
  }
  const o: SiteOverview = res.overview;

  return (
    <div className="flex-1 min-w-0 w-full px-4 sm:px-5 py-4 flex flex-col gap-3.5 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-[18px] font-semibold text-[#0f172a] tracking-[-0.01em] leading-tight">
            Operations Overview
          </h1>
          <p className="text-[12px] text-[#64748b] mt-0.5">
            Live database snapshot across pages, leads, SEO redirects, and publishing queue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <Link
            href="/"
            target="_blank"
            className="h-[28px] px-2.5 rounded-[5px] border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[12px] font-medium text-[#0f172a] inline-flex items-center gap-1.5 transition-colors"
          >
            View site <ExternalLink className="w-3 h-3 text-[#64748b]" aria-hidden="true" />
          </Link>
          <Link
            href="/admin/blog/new"
            className="h-[28px] px-2.5 rounded-[5px] border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[12px] font-medium text-[#0f172a] inline-flex items-center gap-1.5 transition-colors"
          >
            New post
          </Link>
          <Link
            href="/admin/pages"
            className="h-[28px] px-3 rounded-[5px] bg-[#009691] hover:bg-[#007f7b] text-white text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Pages
          </Link>
        </div>
      </div>

      <section
        aria-label="Website at a glance"
        className="bg-white border border-[#e2e8f0] rounded-[6px] grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#e2e8f0] overflow-hidden shadow-2xs"
      >
        <Stat
          label="Live pages"
          value={o.pages.published}
          note={`${o.pages.drafts} draft${o.pages.drafts === 1 ? "" : "s"} · ${o.pages.scheduled} scheduled`}
          href="/admin/pages"
        />
        <Stat label="Blog posts" value={o.posts.published} note={`${o.posts.drafts} in draft`} href="/admin/blog" />
        <Stat label="Open leads" value={o.leads.open} note={`${o.leads.total} in total`} href="/admin/leads" />
        <Stat label="Active redirects" value={o.redirects} note="301 / 410 rules" href="/admin/seo" />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <Panel
          title="Recently edited pages"
          action={
            <Link href="/admin/pages" className="text-[11.5px] font-medium text-[#009691] hover:underline">
              All pages
            </Link>
          }
        >
          {o.recentEdits.length === 0 ? (
            <Empty>No pages yet.</Empty>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {o.recentEdits.map((p) => (
                <li key={p.slug} className="px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[#f8fafc] transition-colors">
                  <div className="min-w-0">
                    <Link href={`/admin/pages/${p.slug}`} className="text-[12.5px] font-medium text-[#0f172a] hover:text-[#009691] truncate block">
                      {p.name}
                    </Link>
                    <span className="text-[11px] text-[#64748b]">
                      {p.category === "Template" || p.category === "Global" ? p.category : p.path} · {when(p.updatedAt)} · {p.author}
                    </span>
                  </div>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${STATUS_STYLE[p.status] ?? STATUS_STYLE.Draft}`}>
                    {p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="SEO & Content Attention"
          action={<span className="text-[11px] font-semibold text-[#64748b] tabular-nums">{o.attention.length}</span>}
        >
          {o.attention.length === 0 ? (
            <Empty>Nothing to fix: every live page has a title and meta description of the right length.</Empty>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {o.attention.slice(0, 8).map((a, i) => (
                <li key={i} className="px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[#f8fafc] transition-colors">
                  <span className="text-[12.5px] text-[#0f172a] min-w-0">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-[#64748b] bg-[#f1f5f9] px-1.5 py-0.5 rounded mr-2">
                      {a.kind}
                    </span>
                    {a.label}
                  </span>
                  <Link href={a.href} className="shrink-0 text-[11.5px] font-semibold text-[#009691] hover:underline">
                    Fix
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Latest leads"
          action={
            <Link href="/admin/leads" className="text-[11.5px] font-medium text-[#009691] hover:underline">
              All leads
            </Link>
          }
        >
          {o.recentLeads.length === 0 ? (
            <Empty>No leads yet. Booking requests from the website show up here.</Empty>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {o.recentLeads.map((l) => (
                <li key={l.id} className="px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[#f8fafc] transition-colors">
                  <div className="min-w-0">
                    <span className="text-[12.5px] font-medium text-[#0f172a] block truncate">
                      {l.device} · {l.issue}
                    </span>
                    <span className="text-[11px] text-[#64748b] capitalize">
                      {l.source} · {when(l.createdAt)}
                    </span>
                  </div>
                  <span className="shrink-0 rounded bg-[#f1f5f9] border border-[#e2e8f0] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#475569] capitalize">
                    {l.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Scheduled to go live">
          {o.scheduled.length === 0 ? (
            <Empty>Nothing scheduled. Set a page to Scheduled in Pages to publish it at a set time.</Empty>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {o.scheduled.map((p) => (
                <li key={p.slug} className="px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[#f8fafc] transition-colors">
                  <Link href={`/admin/pages/${p.slug}`} className="text-[12.5px] font-medium text-[#0f172a] hover:text-[#009691] truncate">
                    {p.name}
                  </Link>
                  <span className="shrink-0 text-[11px] text-[#64748b] tabular-nums">{when(p.scheduledAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
