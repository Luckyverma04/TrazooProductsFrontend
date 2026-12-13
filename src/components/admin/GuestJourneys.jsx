import { LeadScore, ScoreFilter } from "../LeadScore";
import { useEffect, useState } from "react";
import API from "../../config/api";

const endpoint = "/api/admin/dashboard/journeys";
const inputClass = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";
const buttonClass = "rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-40";
const fields = { search: "Search all activity", email: "Lead email", session: "Session ID", product: "Product", path: "Page", from: "From", to: "Through" };
const actions = { PAGE_VIEW: "Visited page", PAGE_EXIT: "Left page", PRODUCT_VIEW: "Viewed product", PRODUCT_CLICK: "Clicked product", CUSTOMIZER_OPEN: "Opened customizer", ADD_TO_PACKAGE: "Added to package" };
const dateLabel = date => new Date(date).toLocaleString();
const duration = seconds => `${Math.floor((seconds || 0) / 60)}m ${(seconds || 0) % 60}s`;

function useJourneyQuery(url, refresh) {
  const [state, setState] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    API.get(url, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setState({ url, refresh, data });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ url, refresh, error: error.response?.data?.message || "Could not load visits. Please retry." });
    });
    return () => controller.abort();
  }, [url, refresh]);
  return state.url === url && state.refresh === refresh ? state : {};
}

export function Journey({ id, onClose }) {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const { data, error } = useJourneyQuery(`${endpoint}/${encodeURIComponent(id)}?page=${page}`, retry);
  return <section className="mt-5 rounded-xl border border-orange-200 bg-orange-50/30 p-4" aria-label="Guest journey">
    <div className="flex justify-between gap-4"><h4 className="font-bold">Guest journey</h4><button onClick={onClose} className={buttonClass}>Close journey</button></div>
    {error ? <p role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></p> : !data ? <p role="status">Loading activity…</p> : <>
      <LeadScore lead={data.session} details />
      <p className="mt-2 font-medium">{data.session.leadEmails?.join(", ") || "Anonymous guest"}</p>
      <p className="break-all text-xs text-gray-600">Session {id} · {duration(data.session.totalTimeSeconds)} on site · Last activity {dateLabel(data.session.updatedAt)}</p>
      {data.session.submissions?.length > 0 && <details className="mt-3"><summary>Linked requests ({data.session.submissions.length})</summary><ul>{data.session.submissions.map(item => <li key={item.recordId} className="break-all text-sm">{item.kind} · {item.email} · {item.recordId}</li>)}</ul></details>}
      <h5 className="mt-4 font-semibold">Activity in chronological order</h5>
      <ol className="mt-2 divide-y">{data.events.map(event => <li key={event._id} className="grid gap-1 py-2 text-sm sm:grid-cols-[12rem_1fr]">
        <time className="text-gray-600">{dateLabel(event.createdAt)}</time><span><strong>{actions[event.eventType] || event.eventType}</strong> · {event.productName && event.productName + " · "}{event.route}{event.eventType === "PAGE_EXIT" && " · " + duration(event.timeSpentSeconds)}</span>
      </li>)}</ol>
      {!data.events.length && <p className="text-sm">No retained event details. Session summaries may still be available below.</p>}
      <details className="mt-3 text-sm"><summary>Saved page and product summary</summary>
        <ul>{data.session.pagesVisited?.map((item, i) => <li key={i}>{item.route} · {duration(item.timeSpentSeconds)}</li>)}
        {data.session.productsTouched?.map((item, i) => <li key={item._id || i}>{item.productName} · {item.interactionCount} interactions</li>)}</ul>
      </details>
      {(page > 1 || data.hasMore) && <div className="mt-3 flex items-center gap-3"><button className={buttonClass} disabled={page === 1} onClick={() => setPage(page - 1)}>Earlier events</button>Page {page}<button className={buttonClass} disabled={!data.hasMore} onClick={() => setPage(page + 1)}>Later events</button></div>}
    </>}
  </section>;
}

export default function GuestJourneys({ range, updatedAt }) {
  const [draft, setDraft] = useState({});
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [retry, setRetry] = useState(0);
  const params = new URLSearchParams({ ...filters, range, page });
  const { data, error } = useJourneyQuery(`${endpoint}?${params}`, `${updatedAt}-${retry}`);
  const pages = Math.max(1, Math.ceil((data?.total || 0) / 10));
  const changePage = value => { setPage(value); setSelected(null); };
  const apply = values => { setFilters(values); changePage(1); setRetry(retry + 1); };
  const input = key => ({ value: draft[key] || "", onChange: e => setDraft({ ...draft, [key]: e.target.value }), className: inputClass });
  return <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <h3 className="text-lg font-bold">Recent visitor session timelines</h3>
    <p className="mt-1 text-sm text-gray-600">Search all guest visits in the selected last-activity range. Dates use UTC. Each page shows up to 10 visits.</p>
    <form className="my-4 grid gap-3 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); apply(draft); }}>
      <ScoreFilter priority={false} value={draft.temperature || ""} onChange={temperature => setDraft({ ...draft, temperature })} />
      {Object.entries(fields).map(([key, label]) => <label key={key} className="text-xs font-medium">{label}<input {...input(key)} type={["from", "to"].includes(key) ? "date" : "search"} /></label>)}
      <label className="text-xs font-medium">Session status<select {...input("status")}><option value="">All visits</option><option value="linked">Linked to email</option><option value="anonymous">No email</option><option value="active">Active</option><option value="ended">Ended</option></select></label>
      <label className="text-xs font-medium">Lead status<select {...input("leadStatus")}><option value="">All lead statuses</option>{["PENDING","ACTIVE","CONFIRMED","COMPLETED","CANCELLED","NEW","CONTACTED","QUOTED","WON","LOST"].map(status => <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>)}</select></label>
      <label className="text-xs font-medium">Activity<select {...input("action")}><option value="">All activity</option>{Object.entries(actions).filter(([key]) => key.startsWith("PRODUCT") || ["CUSTOMIZER_OPEN","ADD_TO_PACKAGE"].includes(key)).map(([key,label]) => <option key={key} value={key}>{label}</option>)}<option value="NONE">Browsing only</option></select></label>
      <label className="text-xs font-medium">Minimum time<select {...input("minSeconds")}><option value="">Any duration</option>{[15,30,60].map(n => <option key={n} value={n}>{n} seconds</option>)}</select></label>
      <div className="flex items-end gap-2"><button className={buttonClass}>Apply filters</button><button type="button" className={buttonClass} onClick={() => { setDraft({}); apply({}); }}>Clear</button></div>
    </form>
    {error ? <p role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></p> : !data ? <p role="status">Loading guest visits…</p> : <>
      <p className="mb-2 text-sm font-semibold">{data.total} matching visits</p>
      {!data.rows.length && <p className="py-4 text-sm">No visits on this page. Clear the filters or widen the date range.</p>}
      <ul className="divide-y">{data.rows.map(row => <li key={row.sessionId}><button aria-expanded={selected === row.sessionId} onClick={() => setSelected(selected === row.sessionId ? null : row.sessionId)} className="flex w-full flex-wrap justify-between gap-2 py-3 text-left text-sm">
        <LeadScore lead={row} /><span className="font-semibold">{row.leadEmails?.join(", ") || "Anonymous guest"}</span><span>{dateLabel(row.updatedAt)} · {duration(row.totalTimeSeconds)} · View journey</span>
      </button></li>)}</ul>
      <nav aria-label="Visit pages" className="mt-3 flex flex-wrap items-center gap-2"><button className={buttonClass} disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
        {[...new Set([1, page - 1, page, page + 1, pages])].filter(n => n > 0 && n <= pages).sort((a,b) => a-b).map(n => <button key={n} aria-current={n === page ? "page" : undefined} className={buttonClass} disabled={n === page} onClick={() => changePage(n)}>{n}</button>)}
        <button className={buttonClass} disabled={page >= pages} onClick={() => changePage(page + 1)}>Next</button></nav>
      {selected && <Journey key={selected} id={selected} onClose={() => setSelected(null)} />}
    </>}
  </section>;
}
