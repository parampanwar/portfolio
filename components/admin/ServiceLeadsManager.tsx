import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Clock,
  Layers,
  Mail,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

export type LeadStatus =
  | "new"
  | "contacted"
  | "proposal_sent"
  | "won"
  | "archived";

export interface ServiceInquiry {
  id: string;
  name: string;
  email: string;
  company: string | null;
  serviceId: string;
  serviceTitle: string;
  budget: string;
  timeline: string;
  currentStack: string | null;
  details: string;
  status: LeadStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "New",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  contacted: {
    label: "Contacted",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  proposal_sent: {
    label: "Proposal Sent",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  won: {
    label: "Won",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  archived: {
    label: "Archived",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export default function ServiceLeadsManager() {
  const [inquiries, setInquiries] = useState<ServiceInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const getAuthHeaders = () => {
    const token = localStorage.getItem("access_token");
    const tokenType = localStorage.getItem("token_type") || "Bearer";
    return {
      "Content-Type": "application/json",
      Authorization: `${tokenType} ${token}`,
    };
  };

  const fetchInquiries = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/service-inquiries", {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data: ServiceInquiry[] = await res.json();
        setInquiries(data);
        const drafts: Record<string, string> = {};
        data.forEach((item) => {
          drafts[item.id] = item.notes || "";
        });
        setNoteDrafts(drafts);
      }
    } catch (err) {
      console.error("Failed to fetch service inquiries:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleUpdate = async (
    id: string,
    payload: Partial<{ status: LeadStatus; notes: string }>
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/service-inquiries/${id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated: ServiceInquiry = await res.json();
        setInquiries((prev) =>
          prev.map((item) => (item.id === id ? updated : item))
        );
      }
    } catch (err) {
      console.error("Error updating inquiry:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this client inquiry permanently?")) return;
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/service-inquiries/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setInquiries((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err) {
      console.error("Error deleting inquiry:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    return inquiries.filter((item) => {
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.company || "").toLowerCase().includes(q) ||
        item.serviceTitle.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [inquiries, search, statusFilter]);

  const stats = useMemo(() => {
    const total = inquiries.length;
    const fresh = inquiries.filter((i) => i.status === "new").length;
    const active = inquiries.filter(
      (i) => i.status === "contacted" || i.status === "proposal_sent"
    ).length;
    const won = inquiries.filter((i) => i.status === "won").length;
    return { total, fresh, active, won };
  }, [inquiries]);

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "Total Leads", value: stats.total, color: "text-slate-900" },
          { label: "New Inquiries", value: stats.fresh, color: "text-orange-600" },
          { label: "Active Deals", value: stats.active, color: "text-blue-600" },
          { label: "Won Projects", value: stats.won, color: "text-emerald-600" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm"
          >
            <p className={`text-4xl font-extrabold ${kpi.color}`}>{kpi.value}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-2">
              {kpi.label}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, service, or project brief..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | LeadStatus)
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchInquiries}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          Loading service inquiries...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-12 text-center">
          <Sparkles className="w-8 h-8 mx-auto text-slate-400 mb-3" />
          <p className="text-slate-700 font-semibold">No service inquiries yet</p>
          <p className="text-slate-500 text-sm mt-1">
            Leads submitted through /services will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((item) => {
            const meta = STATUS_META[item.status] || STATUS_META.new;
            const isBusy = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-xl font-bold text-slate-900">
                        {item.name}
                      </h3>
                      {item.company && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                          <Building2 size={12} /> {item.company}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-600">
                      <a
                        href={`mailto:${item.email}?subject=${encodeURIComponent(
                          `Re: ${item.serviceTitle} inquiry`
                        )}`}
                        className="inline-flex items-center gap-1.5 text-orange-600 font-semibold hover:underline"
                      >
                        <Mail size={14} /> {item.email}
                      </a>
                      <span className="inline-flex items-center gap-1.5">
                        <Layers size={14} /> {item.serviceTitle}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        {item.budget}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} /> {item.timeline}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Calendar size={14} />
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <select
                      disabled={isBusy}
                      value={item.status}
                      onChange={(e) =>
                        handleUpdate(item.id, {
                          status: e.target.value as LeadStatus,
                        })
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                    >
                      {Object.entries(STATUS_META).map(([key, s]) => (
                        <option key={key} value={key}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete inquiry"
                      className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {item.currentStack && (
                  <p className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <strong className="uppercase">Current Stack:</strong>{" "}
                    {item.currentStack}
                  </p>
                )}

                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  {item.details}
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <input
                    type="text"
                    value={noteDrafts[item.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Private follow-up notes (call link sent, quote amount, etc.)..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleUpdate(item.id, {
                        notes: noteDrafts[item.id] ?? "",
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
