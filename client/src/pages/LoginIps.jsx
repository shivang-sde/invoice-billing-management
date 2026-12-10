import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Check,
  ChevronDown,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import api from "../services/api";

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

function CompanyDropdown({ companies, value, onChange, editing }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const selected = companies.find(
    (company) => String(company.id) === String(value),
  );
  const selectedName =
    selected?.name || selected?.company_name || editing?.company_name;
  const matches = companies.filter((company) => {
    const text = `${company.name || company.company_name || ""} ${company.email || ""}`;
    return text.toLowerCase().includes(query.trim().toLowerCase());
  });

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const onOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="mt-1.5 min-w-0">
      <button
        type="button"
        disabled={Boolean(editing)}
        aria-label="Select company"
        aria-expanded={open}
        aria-controls="login-ip-company-options"
        onClick={() => {
          setQuery("");
          setOpen((current) => !current);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-70 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-blue-950"
      >
        <span className="truncate">{selectedName || "Select company"}</span>
        <ChevronDown
          size={17}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          id="login-ip-company-options"
          className="mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-950"
        >
          <div className="relative border-b border-slate-100 p-2 dark:border-slate-800">
            <Search
              size={16}
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search company name or email..."
              aria-label="Search companies"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div
            className="max-h-48 overflow-y-auto p-1"
            role="listbox"
            aria-label="Companies"
          >
            {matches.length ? (
              matches.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  role="option"
                  aria-selected={String(company.id) === String(value)}
                  onClick={() => {
                    onChange(String(company.id));
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-800 ${String(company.id) === String(value) ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" : "text-slate-700 dark:text-slate-200"}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {company.name ||
                        company.company_name ||
                        `Company #${company.id}`}
                    </span>
                    {company.email && (
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                        {company.email}
                      </span>
                    )}
                  </span>
                  {String(company.id) === String(value) && (
                    <Check size={16} className="shrink-0" />
                  )}
                </button>
              ))
            ) : (
              <p className="px-3 py-3 text-sm text-slate-500">
                No company found
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SuperAdminLoginIPs() {
  const [ips, setIps] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [companyId, setCompanyId] = useState("");
  const [ipInput, setIpInput] = useState("");

  const loadIps = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/company-login-ips");
      setIps(Array.isArray(data?.ips) ? data.ips : []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load login IPs");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCompanies = useCallback(async () => {
    try {
      const first = await api.get("/companies", {
        params: { page: 1, limit: 1000, status: "all" },
      });
      const list = Array.isArray(first.data?.companies)
        ? [...first.data.companies]
        : [];
      const pages = Number(first.data?.totalPages || 1);
      for (let page = 2; page <= pages; page += 1) {
        const next = await api.get("/companies", {
          params: { page, limit: 1000, status: "all" },
        });
        list.push(
          ...(Array.isArray(next.data?.companies) ? next.data.companies : []),
        );
      }
      setCompanies(list);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load companies");
    }
  }, []);

  useEffect(() => {
    loadIps();
    loadCompanies();
  }, [loadIps, loadCompanies]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return ips;
    return ips.filter((item) =>
      [
        item.ip_address,
        item.company_name,
        item.company_admin,
        item.status,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [ips, search]);

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setCompanyId("");
    setIpInput("");
  };

  const openAdd = () => {
    setEditing(null);
    setCompanyId("");
    setIpInput("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setCompanyId(String(item.company_id));
    setIpInput(item.ip_address);
    setModalOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!companyId) return toast.error("Select a company");
    const addresses = ipInput
      .split(/[\n,]+/)
      .map((ip) => ip.trim())
      .filter(Boolean);
    if (!addresses.length) return toast.error("Enter at least one IP address");
    if (editing && addresses.length !== 1)
      return toast.error("Enter one IP address when editing");
    if (
      new Set(addresses.map((ip) => ip.toLowerCase())).size !== addresses.length
    ) {
      return toast.error("Remove duplicate IP addresses");
    }
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/company-login-ips/${editing.id}`, {
          ip_address: addresses[0],
        });
        toast.success("Login IP updated and approved");
      } else {
        let saved = 0;
        for (const ip_address of addresses) {
          try {
            await api.post("/company-login-ips", {
              company_id: Number(companyId),
              ip_address,
            });
            saved += 1;
          } catch (error) {
            toast.error(
              `${ip_address}: ${error.response?.data?.message || "Unable to save"}`,
            );
          }
        }
        if (saved)
          toast.success(`${saved} login IP${saved === 1 ? "" : "s"} saved`);
        if (saved !== addresses.length) {
          await loadIps();
          return;
        }
      }
      setModalOpen(false);
      setEditing(null);
      setCompanyId("");
      setIpInput("");
      await loadIps();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save login IP");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (item) => {
    try {
      await api.post("/company-login-ips", {
        company_id: item.company_id,
        ip_address: item.ip_address,
      });
      toast.success("Login IP approved");
      await loadIps();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to approve IP");
    }
  };

  const remove = (item) => {
    toast(
      (t) => (
        <div className="space-y-3 text-sm">
          <p>
            Remove {item.ip_address} from {item.company_name}? Future logins
            from this IP will be blocked.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  await api.delete(`/company-login-ips/${item.id}`);
                  toast.success("Login IP removed");
                  await loadIps();
                } catch (error) {
                  toast.error(
                    error.response?.data?.message || "Unable to remove IP",
                  );
                }
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-white"
            >
              Remove
            </button>
          </div>
        </div>
      ),
      { duration: 10000 },
    );
  };

  const statusBadge = (status) => (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "active"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
          : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
      }`}
    >
      {status === "active" ? "Active" : "Pending"}
    </span>
  );

  const actions = (item) => (
    <div className="flex flex-wrap items-center gap-2">
      {item.status !== "active" && (
        <button
          type="button"
          onClick={() => approve(item)}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          title="Approve IP"
        >
          <Check size={15} /> Approve
        </button>
      )}
      <button
        type="button"
        onClick={() => openEdit(item)}
        className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
        title="Edit IP"
        aria-label={`Edit ${item.ip_address}`}
      >
        <Pencil size={16} />
      </button>
      <button
        type="button"
        onClick={() => remove(item)}
        className="rounded-lg bg-red-50 p-2 text-red-700 hover:bg-red-100"
        title="Remove IP"
        aria-label={`Remove ${item.ip_address}`}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );

  return (
    <div className="min-w-0 space-y-5 text-slate-700 dark:text-slate-200">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Network size={16} /> Platform / Login IP Addresses
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
            Login IP Addresses
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage the IP addresses approved for each company’s login.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={17} /> Add IP Address
        </button>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              aria-label="Search login IP addresses"
              placeholder="Search IP, company or admin"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <button
            type="button"
            onClick={loadIps}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Loading login IPs…
          </p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No login IP addresses found.
          </p>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                  <tr>
                    <th className="w-[19%] px-4 py-3">IP Address</th>
                    <th className="w-[22%] px-4 py-3">Company</th>
                    <th className="w-[22%] px-4 py-3">Company Admin</th>
                    <th className="w-[13%] px-4 py-3">Date</th>
                    <th className="w-[10%] px-4 py-3">Status</th>
                    <th className="w-[14%] px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100 align-top dark:border-slate-800"
                    >
                      <td className="break-all px-4 py-4 font-medium text-slate-900 dark:text-white">
                        {item.ip_address}
                      </td>
                      <td className="break-words px-4 py-4">
                        {item.company_name || "-"}
                      </td>
                      <td className="break-words px-4 py-4">
                        {item.company_admin || "Not assigned"}
                      </td>
                      <td className="px-4 py-4">
                        {formatDate(item.created_at)}
                      </td>
                      <td className="px-4 py-4">{statusBadge(item.status)}</td>
                      <td className="px-4 py-4">{actions(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 p-3 md:hidden">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="break-all text-sm text-slate-900 dark:text-white">
                      {item.ip_address}
                    </strong>
                    {statusBadge(item.status)}
                  </div>
                  <p className="break-words text-sm">
                    <span className="text-slate-500">Company: </span>
                    {item.company_name || "-"}
                  </p>
                  <p className="break-words text-sm">
                    <span className="text-slate-500">Company Admin: </span>
                    {item.company_admin || "Not assigned"}
                  </p>
                  <p className="text-sm">
                    <span className="text-slate-500">Date: </span>
                    {formatDate(item.created_at)}
                  </p>
                  {actions(item)}
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[50000] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? "Update Login IP" : "Add Login IPs"}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900 sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  {editing ? "Update Login IP" : "Add Login IPs"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Only approved IP addresses can be used to log in.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={save} className="space-y-4">
              <div className="text-sm font-medium">
                <span>Company</span>
                <CompanyDropdown
                  companies={companies}
                  value={companyId}
                  onChange={setCompanyId}
                  editing={editing}
                />
              </div>
              <label className="block text-sm font-medium">
                {editing ? "IP Address" : "IP Addresses"}
                {editing ? (
                  <input
                    required
                    value={ipInput}
                    onChange={(e) => setIpInput(e.target.value)}
                    placeholder="Enter IP address"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                ) : (
                  <textarea
                    required
                    value={ipInput}
                    onChange={(e) => setIpInput(e.target.value)}
                    rows={4}
                    placeholder="Enter one IP address per line"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                )}
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {editing
                  ? "Saving will approve this IP."
                  : "You can add multiple IP addresses, one per line."}
              </p>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving…" : editing ? "Save IP" : "Add IPs"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminLoginIPs;
