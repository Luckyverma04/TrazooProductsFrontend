const colors = {
  Hot: "bg-red-50 text-red-800 border-red-200",
  Warm: "bg-amber-50 text-amber-900 border-amber-200",
  Cold: "bg-sky-50 text-sky-900 border-sky-200",
};

export function LeadScore({ lead, details = false }) {
  if (!lead?.leadTemperature) return <span className="text-xs text-gray-500">Unscored</span>;
  const reasons = lead.leadReasons?.join(" / ") || "No engagement yet";
  return (
    <span className="my-1 inline-flex flex-wrap items-center gap-2">
      <span title={reasons} className={`whitespace-nowrap rounded-full border px-2 py-1 text-xs font-bold ${colors[lead.leadTemperature]}`}>
        {lead.leadTemperature} {lead.leadScore}/100
      </span>
      {details && <span className="text-xs font-normal text-gray-600">{reasons}</span>}
    </span>
  );
}

export function ScoreFilter({ value, onChange, priority = true }) {
  return <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-800">
    Lead score
    <select className="rounded-lg border border-gray-300 bg-white px-3 py-2" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">All scores</option>
      {priority && <option value="Priority">Priority follow-up</option>}
      <option value="Hot">Hot (70-100)</option>
      <option value="Warm">Warm (35-69)</option>
      <option value="Cold">Cold (0-34)</option>
    </select>
  </label>;
}
