"use client";

import { useEffect, useState } from "react";
import { 
  ClipboardList, 
  Plus, 
  Search, 
  Building2, 
  Calendar, 
  DollarSign, 
  ExternalLink, 
  Trash2, 
  Edit3, 
  Loader2, 
  X, 
  LayoutGrid,
  ListFilter
} from "lucide-react";
import { 
  applicationsApi, 
  ApplicationResponse, 
  ApplicationStatus, 
  jobsApi, 
  JobResponse 
} from "@/lib/api";
import { ConfirmModal } from "@/components/ConfirmModal";
import { toast } from "react-toastify";

const STAGES: { id: ApplicationStatus; label: string; badge: string }[] = [
  { id: "Saved", label: "Saved", badge: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300" },
  { id: "Applied", label: "Applied", badge: "bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300" },
  { id: "Interview", label: "Interview", badge: "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300" },
  { id: "Offer", label: "Offer", badge: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300" },
  { id: "Rejected", label: "Rejected", badge: "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300" }
];

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // View & Filter States
  const [activeTab, setActiveTab] = useState<"all" | ApplicationStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Modal Dialog States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);

  const [formCompany, setFormCompany] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formStatus, setFormStatus] = useState<ApplicationStatus>("Saved");
  const [formJobId, setFormJobId] = useState<string>("");
  const [formAppliedDate, setFormAppliedDate] = useState("");
  const [formSalaryRange, setFormSalaryRange] = useState("");
  const [formJobUrl, setFormJobUrl] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [appData, jobData] = await Promise.all([
        applicationsApi.list().catch(() => []),
        jobsApi.list().catch(() => [])
      ]);
      setApplications(appData);
      setJobs(jobData);
    } catch {
      toast.error("Failed to load application tracker data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      applicationsApi.list().catch(() => []),
      jobsApi.list().catch(() => [])
    ]).then(([appData, jobData]) => {
      if (isMounted) {
        setApplications(appData);
        setJobs(jobData);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const openCreateModal = () => {
    setEditingApp(null);
    setFormCompany("");
    setFormTitle("");
    setFormStatus("Saved");
    setFormJobId("");
    setFormAppliedDate(new Date().toISOString().split("T")[0]);
    setFormSalaryRange("");
    setFormJobUrl("");
    setFormNotes("");
    setIsModalOpen(true);
  };

  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app);
    setFormCompany(app.company);
    setFormTitle(app.title);
    setFormStatus(app.status);
    setFormJobId(app.job_id ? app.job_id.toString() : "");
    setFormAppliedDate(app.applied_date || "");
    setFormSalaryRange(app.salary_range || "");
    setFormJobUrl(app.job_url || "");
    setFormNotes(app.notes || "");
    setIsModalOpen(true);
  };

  const handleSelectJob = (jobIdStr: string) => {
    setFormJobId(jobIdStr);
    if (jobIdStr) {
      const selected = jobs.find((j) => j.id.toString() === jobIdStr);
      if (selected) {
        setFormCompany(selected.company);
        setFormTitle(selected.title);
        if (selected.job_url) setFormJobUrl(selected.job_url);
      }
    }
  };

  const handleSaveApplication = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formCompany.trim() || !formTitle.trim()) {
      toast.warning("Company name and Job Title are required.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(editingApp ? "Updating application..." : "Saving application...");

    try {
      const payload = {
        company: formCompany.trim(),
        title: formTitle.trim(),
        status: formStatus,
        job_id: formJobId ? parseInt(formJobId, 10) : undefined,
        applied_date: formAppliedDate.trim() || undefined,
        salary_range: formSalaryRange.trim() || undefined,
        job_url: formJobUrl.trim() || undefined,
        notes: formNotes.trim() || undefined
      };

      if (editingApp) {
        await applicationsApi.update(editingApp.id, payload);
        toast.update(toastId, {
          render: `Updated application for "${formTitle}"!`,
          type: "success",
          isLoading: false,
          autoClose: 2500
        });
      } else {
        await applicationsApi.create(payload);
        toast.update(toastId, {
          render: `Tracked application for "${formTitle}"!`,
          type: "success",
          isLoading: false,
          autoClose: 2500
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to save application.";
      toast.update(toastId, {
        render: errMsg,
        type: "error",
        isLoading: false,
        autoClose: 4000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (appId: number, newStatus: ApplicationStatus) => {
    try {
      await applicationsApi.update(appId, { status: newStatus });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
      toast.success(`Application moved to ${newStatus}`);
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteApplication = (appId: number) => {
    setConfirmDeleteId(appId);
  };

  const handleExecuteDeleteApplication = async () => {
    if (!confirmDeleteId) return;
    const appId = confirmDeleteId;
    setConfirmDeleteId(null);
    try {
      await applicationsApi.delete(appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      toast.success("Application deleted successfully.");
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to delete application.";
      toast.error(errMsg);
    }
  };

  const filteredApps = applications.filter((app) => {
    const matchesTab = activeTab === "all" || app.status === activeTab;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      app.company.toLowerCase().includes(q) ||
      app.title.toLowerCase().includes(q) ||
      (app.notes && app.notes.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });

  const getStageBadge = (status: ApplicationStatus) => {
    const s = STAGES.find((st) => st.id === status);
    return s ? s.badge : "bg-slate-100 text-slate-700";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Application Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track job applications through Saved, Applied, Interview, Offer, and Rejected stages.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Track Application
        </button>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white">{applications.length}</p>
        </div>

        {STAGES.map((st) => {
          const count = applications.filter((a) => a.status === st.id).length;
          return (
            <div key={st.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{st.label}</span>
              <p className="text-xl font-bold text-slate-900 dark:text-white">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Toolbar: Search & View Modes */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Stage Filter Tabs */}
        <div className="flex space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === "all"
                ? "bg-purple-600 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            All ({applications.length})
          </button>
          {STAGES.map((st) => {
            const count = applications.filter((a) => a.status === st.id).length;
            return (
              <button
                key={st.id}
                onClick={() => setActiveTab(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === st.id
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Search & View Switcher */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20 w-48"
            />
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("kanban")}
              title="Kanban Board"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "kanban"
                  ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
                  : "text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              title="Table View"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
                  : "text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <ListFilter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
          <p className="text-xs text-slate-500">Loading application lifecycle board...</p>
        </div>
      ) : applications.length === 0 ? (
        /* Empty State */
        <div className="p-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">No applications tracked yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Track job opportunities across Saved, Applied, Interview, Offer, and Rejected stages.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm"
          >
            Track Application
          </button>
        </div>
      ) : viewMode === "kanban" ? (
        /* Kanban Board View */
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {STAGES.map((st) => {
            const stageApps = filteredApps.filter((a) => a.status === st.id);
            return (
              <div
                key={st.id}
                className="flex flex-col space-y-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 min-h-[500px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {st.label}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${st.badge}`}>
                    {stageApps.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="space-y-3 flex-1 overflow-y-auto">
                  {stageApps.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-1">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                            {app.title}
                          </h3>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => openEditModal(app)}
                              className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              title="Edit Application"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteApplication(app.id)}
                              className="p-1 rounded text-slate-400 hover:text-red-500"
                              title="Delete Application"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-purple-600 shrink-0" />
                          <span>{app.company}</span>
                        </p>
                      </div>

                      {/* Details Meta */}
                      <div className="space-y-1 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                        {app.salary_range && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{app.salary_range}</span>
                          </div>
                        )}
                        {app.applied_date && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-blue-500 shrink-0" />
                            <span>{app.applied_date}</span>
                          </div>
                        )}
                        {app.job_url && (
                          <a
                            href={app.job_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>Job Posting</span>
                          </a>
                        )}
                      </div>

                      {app.notes && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 italic bg-slate-50 dark:bg-slate-800/50 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                          &quot;{app.notes}&quot;
                        </p>
                      )}

                      {/* Stage Selector Dropdown */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                        <select
                          value={app.status}
                          onChange={(e) => handleUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                          className="px-2 py-1 text-[10px] font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none"
                        >
                          {STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              Status: {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-[10px] font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="p-3.5">Company & Role</th>
                <th className="p-3.5">Stage</th>
                <th className="p-3.5">Applied Date</th>
                <th className="p-3.5">Salary</th>
                <th className="p-3.5">Notes</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">
                    <div>{app.title}</div>
                    <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3 text-purple-600 shrink-0" />
                      <span>{app.company}</span>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStageBadge(app.status)}`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500">{app.applied_date || "-"}</td>
                  <td className="p-3.5 text-slate-500">{app.salary_range || "-"}</td>
                  <td className="p-3.5 text-slate-500 max-w-xs truncate">{app.notes || "-"}</td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      onClick={() => openEditModal(app)}
                      className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteApplication(app.id)}
                      className="p-1 rounded text-slate-400 hover:text-red-500"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Application Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingApp ? "Edit Tracked Application" : "Track Application"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveApplication} className="space-y-4 text-xs">
              {/* Optional Job Selector */}
              {jobs.length > 0 && !editingApp && (
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Link Target Job (Optional)
                  </label>
                  <select
                    value={formJobId}
                    onChange={(e) => handleSelectJob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="">Custom Entry</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} at {j.company}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    placeholder="e.g. Google"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Senior AI Engineer"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Stage Status *
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ApplicationStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Applied Date
                  </label>
                  <input
                    type="date"
                    value={formAppliedDate}
                    onChange={(e) => setFormAppliedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Salary Range
                  </label>
                  <input
                    type="text"
                    value={formSalaryRange}
                    onChange={(e) => setFormSalaryRange(e.target.value)}
                    placeholder="e.g. $140k - $170k"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Job URL
                  </label>
                  <input
                    type="url"
                    value={formJobUrl}
                    onChange={(e) => setFormJobUrl(e.target.value)}
                    placeholder="https://company.com/job"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Add interview notes, recruiter contacts, or follow-up tasks..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Application"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Application Modal */}
      <ConfirmModal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={handleExecuteDeleteApplication}
        title="Delete Application"
        message="Are you sure you want to delete this tracked application? This action cannot be undone."
        confirmText="Delete Application"
        variant="danger"
      />
    </div>
  );
}
