import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Legend, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from "recharts";

function StatusMix({ data, PIE_COLORS, share }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={75} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value, name) => [`${value} (${share(value)})`, name]} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function Trend({ overviewCharts, formatDay }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={overviewCharts.enquiryTrend}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="_id" tickFormatter={formatDay} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Legend />
        <YAxis label={{ value: "Enquiries", angle: -90, position: "insideLeft" }} allowDecimals={false} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Tooltip labelFormatter={formatDay} />
        <Area
          type="monotone"
          dataKey="count"
          name="Enquiries"
          stroke="#DF4607"
          fill="#FDBA74"
          fillOpacity={0.45}
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function Categories({ overviewCharts }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={overviewCharts.productCategoryBreakdown.slice(0, 8)}
        margin={{ bottom: 24 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey="_id"
          tick={{ fontSize: 10, fill: "#4B5563" }}
          angle={-15}
          textAnchor="end"
          height={50}
        />
        <Legend />
        <YAxis label={{ value: "Products", angle: -90, position: "insideLeft" }} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Tooltip />
        <Bar dataKey="count" name="SKUs" fill="#D97706" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Dwell({ avgTimePerPage, shortRouteLabel, formatDuration }) {
  return (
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
        <YAxis label={{ value: "Seconds", angle: -90, position: "insideLeft" }} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Tooltip
          formatter={(val) => [`${formatDuration(val)}`, "Avg Dwell Time"]}
          labelFormatter={(_, payload) => shortRouteLabel(payload?.[0]?.payload?.route)}
        />
        <Legend />
        <Bar name="Average time (seconds)" dataKey="avgTimeSeconds" fill="#DF4607" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Views({ pageMetrics, shortRouteLabel }) {
  return (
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
        <YAxis label={{ value: "Count", angle: -90, position: "insideLeft" }} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Tooltip labelFormatter={(_, payload) => shortRouteLabel(payload?.[0]?.payload?.route)} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="views" name="Page Views" fill="#0F172A" radius={[6, 6, 0, 0]} />
        <Bar dataKey="uniqueSessions" name="Sessions" fill="#F59E0B" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Activity({ activitySeries, formatDay }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={activitySeries}
        margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="date" tickFormatter={formatDay} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <YAxis label={{ value: "Count", angle: -90, position: "insideLeft" }} tick={{ fontSize: 11, fill: "#4B5563" }} />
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
  );
}

function Events({ eventTypeBreakdown, eventLabel }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={eventTypeBreakdown}
        margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey="eventType"
          tickFormatter={eventLabel}
          tick={{ fontSize: 10, fill: "#4B5563" }}
          angle={-15}
          textAnchor="end"
          height={50}
        />
        <YAxis label={{ value: "Events", angle: -90, position: "insideLeft" }} tick={{ fontSize: 11, fill: "#4B5563" }} />
        <Tooltip labelFormatter={eventLabel} />
        <Legend />
        <Bar dataKey="count" name="Events" fill="#2563EB" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const charts = { StatusMix, Trend, Categories, Dwell, Views, Activity, Events };

export default function DashboardCharts({ type, ...props }) {
  const Chart = charts[type];
  return <Chart {...props} />;
}
