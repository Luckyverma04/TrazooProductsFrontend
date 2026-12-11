import { useState, useMemo } from "react";
import {
  Clock,
  MousePointerClick,
  Eye,
  SlidersHorizontal,
  ShoppingBag,
  Users,
  Activity,
  Globe,
  Monitor,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const PRODUCT_TABS = [
  { id: "viewed", label: "Top Viewed", countKey: "views", Icon: Eye },
  { id: "clicked", label: "Top Clicked", countKey: "clicks", Icon: MousePointerClick },
  { id: "customized", label: "Top Customized", countKey: "opens", Icon: SlidersHorizontal },
  { id: "addedToPackage", label: "Added to Package", countKey: "adds", Icon: ShoppingBag },
];

const EVENT_BADGE_STYLES = {
  PAGE_VIEW: "bg-slate-100 text-slate-700",
  PAGE_EXIT: "bg-slate-100 text-slate-500",
  PRODUCT_VIEW: "bg-blue-50 text-blue-700 border-blue-200",
  PRODUCT_CLICK: "bg-amber-50 text-amber-800 border-amber-200",
  CUSTOMIZER_OPEN: "bg-purple-50 text-purple-700 border-purple-200",
  ADD_TO_PACKAGE: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

function dayName(date) {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "—";
  const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${dayName(date)}, ${time.toUpperCase()}`;
}

// "YYYY-MM-DD" keys from the API
function formatDay(key) {
  const [y, m, d] = String(key || "").split("-").map(Number);
  return y && m && d ? dayName(new Date(y, m - 1, d)) : "";
}

function shortRouteLabel(route = "") {
  if (!route) return "/";
  return route.length > 26 ? `${route.slice(0, 24)}...` : route;
}

export default function FootprintsTab({ data, loading, range, onRangeChange }) {
  const [activeProductTab, setActiveProductTab] = useState("viewed");

  const overview = useMemo(() => data?.overview || {}, [data]);
  const topPages = useMemo(() => data?.topPages || [], [data]);
  const avgTimePerPage = useMemo(() => overview.avgTimePerPage || [], [overview]);
  const eventTypeBreakdown = useMemo(() => data?.eventTypeBreakdown || [], [data]);
  const topProducts = data?.topProducts || {};
  const recentSessions = data?.recentSessions || [];
  const charts = useMemo(() => data?.charts || {}, [data]);

  // Merge eventsOverTime and sessionsOverTime by date for clean comparison chart
  const activitySeries = useMemo(() => {
    const map = new Map();
    for (const item of charts.eventsOverTime || []) {
      map.set(item.date, { date: item.date, events: item.count, sessions: 0 });
    }
    for (const item of charts.sessionsOverTime || []) {
      const existing = map.get(item.date) || { date: item.date, events: 0, sessions: 0 };
      existing.sessions = item.count;
      map.set(item.date, existing);
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [charts]);

  // Combine page views + avg dwell time per route for unified page metrics table
  const pageMetrics = useMemo(() => {
    const timeMap = new Map(avgTimePerPage.map((p) => [p.route, p.avgTimeSeconds]));
    return topPages.map((p) => ({
      route: p.route,
      shortRoute: shortRouteLabel(p.route),
      views: p.views,
      uniqueSessions: p.uniqueSessions,
      avgTimeSeconds: timeMap.get(p.route) || 0,
    }));
  }, [topPages, avgTimePerPage]);

  const activeProductConfig =
    PRODUCT_TABS.find((t) => t.id === activeProductTab) || PRODUCT_TABS[0];
  const activeProductList = topProducts[activeProductConfig.id] || [];

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500">
        <Loader2 className="animate-spin text-[#DF4607] mb-3" size={32} />
        <p className="text-sm font-medium">Loading visitor &amp; product footprints...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Visitor &amp; Product Footprints
          </h2>
          <p className="text-sm text-gray-500">
            Page dwell time, top visited routes, product engagement, and visitor session journeys.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl p-1 self-start">
          {[
            { id: "7d", label: "7D" },
            { id: "30d", label: "30D" },
            { id: "90d", label: "90D" },
            { id: "all", label: "All" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onRangeChange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                range === opt.id
                  ? "bg-[#0F172A] text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase mb-1.5">
            <span>Total Events</span>
            <Activity size={16} className="text-[#DF4607]" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {(overview.totalEvents || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase mb-1.5">
            <span>Unique Sessions</span>
            <Globe size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {(overview.uniqueSessions || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase mb-1.5">
            <span>Unique Visitors</span>
            <Users size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {(overview.uniqueVisitors || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase mb-1.5">
            <span>Tracked Pages</span>
            <Clock size={16} className="text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {topPages.length}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Avg Time Spent per Page */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-1">
            Avg. Time Spent per Page (seconds)
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Measured between route navigation and exit/visibility events
          </p>
          {avgTimePerPage.length === 0 ? (
            <EmptyChartState label="No page dwell events recorded yet for this window." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={avgTimePerPage.slice(0, 8).map((p) => ({
                    ...p,
                    shortRoute: shortRouteLabel(p.route),
                  }))}
                  margin={{ top: 8, right: 12, left: -12, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="shortRoute"
                    tick={{ fontSize: 11, fill: "#4B5563" }}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4B5563" }} />
                  <Tooltip
                    formatter={(val) => [`${formatDuration(val)}`, "Avg Dwell Time"]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.route || ""}
                  />
                  <Bar dataKey="avgTimeSeconds" fill="#DF4607" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Most Visited Pages */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-1">
            Most Visited Pages
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Total views vs unique visitor sessions by route
          </p>
          {topPages.length === 0 ? (
            <EmptyChartState label="No page view data available yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={pageMetrics.slice(0, 8)}
                  margin={{ top: 8, right: 12, left: -12, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="shortRoute"
                    tick={{ fontSize: 11, fill: "#4B5563" }}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4B5563" }} />
                  <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.route || ""} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="views" name="Page Views" fill="#0F172A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="uniqueSessions" name="Sessions" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Activity Over Time */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-1">
            Events &amp; Sessions Over Time
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Daily footprint activity and visitor session trend
          </p>
          {activitySeries.length === 0 ? (
            <EmptyChartState label="No daily activity series recorded yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={activitySeries}
                  margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tickFormatter={formatDay} tick={{ fontSize: 11, fill: "#4B5563" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#4B5563" }} />
                  <Tooltip labelFormatter={formatDay} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="events"
                    name="Events"
                    stroke="#DF4607"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="sessions"
                    name="Sessions"
                    stroke="#0F172A"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Event Type Breakdown */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-1">
            Interaction Breakdown
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Distribution across page navigation &amp; product interactions
          </p>
          {eventTypeBreakdown.length === 0 ? (
            <EmptyChartState label="No footprint events captured yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={eventTypeBreakdown}
                  margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="eventType"
                    tick={{ fontSize: 10, fill: "#4B5563" }}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#4B5563" }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Events" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Page Metrics + Top Products Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Visited Pages Table */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-3">
            Most Visited Pages &amp; Dwell Time
          </h3>
          {pageMetrics.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">No page traffic recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-3">Route</th>
                    <th className="py-2 px-2 text-right">Views</th>
                    <th className="py-2 px-2 text-right">Sessions</th>
                    <th className="py-2 pl-2 text-right">Avg Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pageMetrics.slice(0, 12).map((row) => (
                    <tr key={row.route} className="hover:bg-gray-50">
                      <td className="py-2.5 pr-3 font-mono text-xs text-gray-800 break-all">
                        {row.route}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-gray-900">
                        {row.views}
                      </td>
                      <td className="py-2.5 px-2 text-right text-gray-600">
                        {row.uniqueSessions}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-medium text-[#DF4607]">
                        {formatDuration(row.avgTimeSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Products Interactions Table */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-gray-900">
              Top Engaged Products
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {PRODUCT_TABS.map((tab) => {
                const TabIcon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveProductTab(tab.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      activeProductTab === tab.id
                        ? "bg-[#DF4607] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    <TabIcon size={12} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeProductList.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              No product events in &ldquo;{activeProductConfig.label}&rdquo; yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2 text-right">Count</th>
                    <th className="py-2 pl-2 text-right">Sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activeProductList.slice(0, 12).map((item, idx) => (
                    <tr
                      key={`${item.productId || item.productName || idx}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="py-2.5 pr-3 font-medium text-gray-900">
                        {item.productName || "Unnamed Product"}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-gray-500">
                        {item.category || "—"}
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-[#0F172A]">
                        {item[activeProductConfig.countKey] || 0}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-gray-600">
                        {item.uniqueSessions || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <SessionTimeline sessions={recentSessions} />
    </div>
  );
}

const ACTION_LABELS = {
  PRODUCT_VIEW: "Viewed product",
  PRODUCT_CLICK: "Clicked product",
  CUSTOMIZER_OPEN: "Opened customizer",
  ADD_TO_PACKAGE: "Added to package",
};

function sessionSeconds(session) {
  return (
    session.totalTimeSeconds ||
    (session.pagesVisited || []).reduce((sum, p) => sum + (Number(p.timeSpentSeconds) || 0), 0)
  );
}

function sessionActions(session) {
  return [...new Set((session.productsTouched || []).flatMap((p) => p.interactionTypes || []))];
}

function SessionTimeline({ sessions }) {
  const [openId, setOpenId] = useState(null);
  const [query, setQuery] = useState("");
  const [minSeconds, setMinSeconds] = useState(0);
  const [action, setAction] = useState("");

  const q = query.trim().toLowerCase();
  const visible = sessions.filter((s) => {
    const actions = sessionActions(s);
    if (sessionSeconds(s) < minSeconds) return false;
    if (action === "NONE" && actions.length > 0) return false;
    if (action && action !== "NONE" && !actions.includes(action)) return false;
    if (!q) return true;
    return [
      s.sessionId,
      s.visitorId,
      ...(s.pagesVisited || []).flatMap((p) => [p.route, p.pagePath]),
      ...(s.productsTouched || []).map((p) => p.productName),
      ...actions.flatMap((a) => [a, ACTION_LABELS[a]]),
    ].some((text) => String(text || "").toLowerCase().includes(q));
  });

  const totalSeconds = visible.reduce((sum, s) => sum + sessionSeconds(s), 0);
  const filtering = Boolean(q || minSeconds || action);
  const clear = () => {
    setQuery("");
    setMinSeconds(0);
    setAction("");
  };
  const field = "rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs focus:border-[#DF4607] focus:outline-none";

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <h3 className="text-base font-bold text-gray-900 mb-1">Recent Visitor Session Timelines</h3>
      <p className="text-xs text-gray-500 mb-3">
        Filters apply to the latest {sessions.length} sessions loaded for this date range.
      </p>

      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <label className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search sessions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Session ID, visitor ID, page, product or action"
            className={`${field} w-full pl-8`}
          />
        </label>
        <select aria-label="Minimum time spent" value={minSeconds} onChange={(e) => setMinSeconds(Number(e.target.value))} className={field}>
          <option value={0}>All Durations</option>
          <option value={15}>15s+</option>
          <option value={30}>30s+</option>
          <option value={60}>1m+</option>
        </select>
        <select aria-label="Activity" value={action} onChange={(e) => setAction(e.target.value)} className={field}>
          <option value="">All Activity</option>
          {Object.entries(ACTION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
          <option value="NONE">Browsing only</option>
        </select>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
        <span><strong className="text-gray-900">{visible.length}</strong> of {sessions.length} sessions</span>
        <span>Total time: <strong className="text-gray-900">{formatDuration(totalSeconds)}</strong></span>
        <span>Avg: <strong className="text-gray-900">{formatDuration(totalSeconds / (visible.length || 1))}</strong></span>
        {filtering && (
          <button type="button" onClick={clear} className="font-semibold text-[#DF4607] hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          {sessions.length === 0 ? "No visitor sessions captured yet." : "No sessions match these filters."}
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((session) => {
            const isOpen = openId === session.sessionId;
            const pages = session.pagesVisited || [];
            const products = session.productsTouched || [];
            const actions = sessionActions(session);
            const what = actions.length ? actions.map((a) => ACTION_LABELS[a] || a).join(", ") : "Browsed only";
            const lastPage = pages[pages.length - 1]?.route;

            return (
              <div key={session.sessionId} className="border border-gray-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : session.sessionId)}
                  className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-left bg-gray-50/70 hover:bg-gray-100/70 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatDateTime(session.updatedAt || session.createdAt)} · {what}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {pages.length} page entries, {products.length} product(s)
                      {lastPage ? `, last page ${lastPage}` : ""}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                      <span className="font-mono">Session {String(session.sessionId).slice(0, 14)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Monitor size={11} />
                        {session.device?.viewport || "Unknown viewport"}
                      </span>
                      {session.referrer && <span className="break-all">Ref: {session.referrer}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#DF4607]">
                      <Clock size={12} />
                      {formatDuration(sessionSeconds(session))}
                    </span>
                    {isOpen ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="p-4 bg-white border-t border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-bold text-gray-500 mb-2">Route Journey</p>
                      {pages.length === 0 ? (
                        <p className="text-xs text-gray-400">No route events</p>
                      ) : (
                        <ol className="space-y-2 border-l-2 border-orange-200 pl-3">
                          {pages.map((p, idx) => (
                            <li key={`${p.route}-${idx}`} className="text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-gray-800 break-all">{p.route}</span>
                                <span className="shrink-0 text-gray-500">{formatDuration(p.timeSpentSeconds)}</span>
                              </div>
                              {p.enteredAt && <p className="text-[11px] text-gray-400">{formatDateTime(p.enteredAt)}</p>}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-500 mb-2">Products Touched</p>
                      {products.length === 0 ? (
                        <p className="text-xs text-gray-400">No product interactions in this session</p>
                      ) : (
                        <ul className="space-y-2">
                          {products.map((prod, idx) => (
                            <li key={`${prod.productId || prod.productName}-${idx}`} className="rounded-lg border border-gray-200 p-2.5 text-xs">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-semibold text-gray-900">{prod.productName || "Product"}</span>
                                <span className="text-[11px] text-gray-500">{prod.interactionCount || 1}x</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {(prod.interactionTypes || []).map((type) => (
                                  <span
                                    key={type}
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${EVENT_BADGE_STYLES[type] || "bg-gray-100 text-gray-700 border-gray-200"}`}
                                  >
                                    {ACTION_LABELS[type] || type}
                                  </span>
                                ))}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EmptyChartState({ label }) {
  return (
    <div className="h-64 flex items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 text-center text-xs text-gray-500">
      {label}
    </div>
  );
}
