import { LeadScore, ScoreFilter } from "../../components/LeadScore";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../config/api";

const MyLeads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const [temperature, setTemperature] = useState("");
  const [hotCount, setHotCount] = useState(0);
  const [page, setPage] = useState(1);
  const [linked, setLinked] = useState(false);
  const [pages, setPages] = useState(1);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = { temperature, page, search: searchTerm, linked, status: filterStatus };
        const { data } = await API.get("/api/enquiry/my/leads", { signal, params });
        if (signal.aborted) return;
        setLeads(data.leads);
        setHotCount(data.hotCount || 0);
        setCounts(data.counts || {});
        setPages(Math.max(1, data.pagination.pages));
      } catch {
        if (!signal.aborted) setError("Unable to fetch leads");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [temperature, page, searchTerm, linked, filterStatus]);

  const filteredLeads = leads;
  const statusCounts = { IN_PROCESS: 0, NOT_INTERESTED: 0, CONVERTED: 0, ...counts,
    ALL: Object.values(counts).reduce((sum, count) => sum + count, 0) };

  const getStatusColor = (status) => {
    const colors = {
      'IN_PROCESS': 'bg-blue-100 text-blue-800 border-blue-200',
      'NOT_INTERESTED': 'bg-red-100 text-red-800 border-red-200',
      'CONVERTED': 'bg-green-100 text-green-800 border-green-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'IN_PROCESS': (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      'NOT_INTERESTED': (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      'CONVERTED': (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    };
    return icons[status] || null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-orange-50">
      {/* Header with Dashboard Button */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              {/* Dashboard Button */}
              <Link
                to="/associate"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-lg shadow-md hover:from-blue-700 hover:to-blue-800 transition-all duration-300 transform hover:scale-105"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Dashboard
              </Link>

              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Leads</h1>
                <p className="text-sm text-gray-500 mt-1">Manage and track your assigned leads</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-lg font-semibold text-sm shadow-md">
                {statusCounts[filterStatus]} leads
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button disabled={loading || Boolean(error)} className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-left text-sm font-bold text-orange-950" onClick={() => {
              setPage(1); setFilterStatus("ALL"); setTemperature("Priority");
            }}>
              Hot leads / Priority follow-up {loading || error ? "" : "(" + hotCount + ")"}
              <span className="block text-xs font-normal">Open leads matching search and guest filters</span>
            </button>
            <ScoreFilter value={temperature} onChange={value => { setPage(1); setTemperature(value); setFilterStatus("ALL"); }} />
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <label><input type="checkbox" checked={linked} onChange={event => { setPage(1); setLinked(event.target.checked); }} /> Linked guest visits</label>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            Page {page} of {pages}
            <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            {/* Search Input */}
            <div className="flex-1 relative">
              <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                aria-label="Search assigned leads" placeholder="Name, email, company or requirement"
                value={searchTerm}
                onChange={(e) => { setPage(1); setSearchTerm(e.target.value); }}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Status Filter Buttons */}
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
              {['ALL', 'IN_PROCESS', 'CONVERTED', 'NOT_INTERESTED'].map((status) => (
                <button
                  key={status}
                  onClick={() => { setPage(1); setFilterStatus(status); }}
                  className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${
                    filterStatus === status
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {status.replace('_', ' ')} ({statusCounts[status]})
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? <p role="status">Loading leads…</p> : error ? <p role="alert">{error}</p> : filteredLeads.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {temperature || linked || searchTerm || filterStatus !== 'ALL' ? 'No Matching Leads' : 'No Leads Assigned'}
            </h2>
            <p className="text-gray-600">
              {temperature || linked || searchTerm || filterStatus !== 'ALL'
                ? 'Try adjusting your search or filter criteria' 
                : "You don't have any leads assigned to you yet. Check back later!"}
            </p>
            {(temperature || linked || searchTerm || filterStatus !== 'ALL') && (
              <button
                onClick={() => {
                  setLinked(false);
                  setPage(1);
                  setSearchTerm("");
                  setTemperature("");
                  setFilterStatus("ALL");
                }}
                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLeads.map((lead) => (
              <div
                key={lead._id}
                className="bg-white rounded-xl shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-100 overflow-hidden group transform hover:-translate-y-2"
              >
                {/* Card Header */}
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4">
                  <div className="flex items-center justify-between">
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm p-2.5 rounded-lg">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div className={`flex items-center space-x-1 px-3 py-1.5 rounded-full text-xs font-semibold border backdrop-blur-sm ${getStatusColor(lead.finalStatus)}`}>
                      {getStatusIcon(lead.finalStatus)}
                      <span>{lead.finalStatus?.replace('_', ' ')}</span>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5">
                  <LeadScore lead={lead} details />
                  <h3 className="text-lg font-bold text-gray-900 mb-4 truncate group-hover:text-blue-600 transition-colors">{lead.fullName}</h3>
                  <p className="mb-2 text-xs text-gray-600">{lead.enquiryType?.replaceAll("_", " ")} · {lead.status}{lead.guestSessionId && " · Guest visit linked"}</p>
                  
                  <div className="space-y-3 mb-5">
                    <div className="flex items-center text-sm text-gray-600 bg-gray-50 p-2 rounded-lg">
                      <svg className="w-4 h-4 mr-2 flex-shrink-0 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate font-medium">{lead.email}</span>
                    </div>
                    
                    {lead.phone && (
                      <div className="flex items-center text-sm text-gray-600 bg-gray-50 p-2 rounded-lg">
                        <svg className="w-4 h-4 mr-2 flex-shrink-0 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span className="font-medium">{lead.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Button */}
                  <Link
                    to={`/associate/leads/${lead._id}`}
                    className="flex items-center justify-center w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-blue-600 transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    <span>View Details</span>
                    <svg className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyLeads;