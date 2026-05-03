"use client";
import { useEffect, useState } from "react";
import PageShell from "@/components/shared/PageShell";
import Link from "next/link";

interface NavNode {
  id: string;
  name: string;
  category: string;
  floorId: string;
}

const EMPTY_FORM = {
  nodeId: "",
  nodeName: "",
  nodeCategory: "",
  floorId: "",
  title: "",
  description: "",
  discount: "",
  valid_from: "",
  valid_till: "",
  priority: "medium" as "low" | "medium" | "high",
  terms: "",
};

const PRIORITY_COLORS = {
  low: "bg-gray-100 text-gray-600 border-gray-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-red-50 text-red-700 border-red-200",
};

export default function OfferInputPage() {
  const [nodes, setNodes] = useState<NavNode[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [nodeSearch, setNodeSearch] = useState("");

  useEffect(() => {
    fetch("/api/nodes")
      .then((r) => r.json())
      .then((d) => setNodes(d.nodes ?? []));
  }, []);

  const filteredNodes = nodes.filter(
    (n) =>
      n.name.toLowerCase().includes(nodeSearch.toLowerCase()) ||
      n.category.toLowerCase().includes(nodeSearch.toLowerCase()) ||
      n.floorId.toLowerCase().includes(nodeSearch.toLowerCase())
  );

  function selectNode(node: NavNode) {
    setForm((f) => ({
      ...f,
      nodeId: node.id,
      nodeName: node.name,
      nodeCategory: node.category,
      floorId: node.floorId,
    }));
    setNodeSearch(node.name);
  }

  function set(key: keyof typeof EMPTY_FORM, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nodeId) {
      setErrorMsg("Please select a node/shop.");
      setStatus("error");
      return;
    }

    setLoading(true);
    setStatus("idle");

    const payload = {
      ...form,
      terms: form.terms
        ? form.terms.split("\n").map((t) => t.trim()).filter(Boolean)
        : [],
    };

    try {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save offer");

      setStatus("success");
      setForm(EMPTY_FORM);
      setNodeSearch("");
    } catch (err: any) {
      setErrorMsg(err.message ?? "Unknown error");
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell title="Add Offer">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Add New Offer</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Attach a promotional offer to a shop or POI node.
            </p>
          </div>
          <Link
            href="/offers/manage"
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 shadow-sm"
          >
            Manage Offers →
          </Link>
        </div>

        {status === "success" && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20,6 9,17 4,12" />
            </svg>
            Offer saved successfully!
          </div>
        )}

        {status === "error" && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100"
        >
          {/* Node selector */}
          <div className="p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">
              1. Select Shop / Node
            </h2>

            <div className="relative mb-3">
              <input
                type="text"
                placeholder="Search by name, category or floor…"
                value={nodeSearch}
                onChange={(e) => {
                  setNodeSearch(e.target.value);
                  if (!e.target.value) set("nodeId", "");
                }}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {nodeSearch && !form.nodeId && (
              <div className="border border-gray-200 rounded-lg overflow-hidden max-h-52 overflow-y-auto">
                {filteredNodes.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-gray-400">No nodes found.</p>
                ) : (
                  filteredNodes.slice(0, 20).map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => selectNode(node)}
                      className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-0"
                    >
                      <span className="text-[10px] font-mono bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                        {node.id}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{node.name}</p>
                        <p className="text-xs text-gray-400 truncate">
                          {node.category} · {node.floorId}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {form.nodeId && (
              <div className="flex items-center gap-3 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="text-[10px] font-mono bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">
                  {form.nodeId}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-blue-800">{form.nodeName}</p>
                  <p className="text-xs text-blue-500">
                    {form.nodeCategory} · {form.floorId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    set("nodeId", "");
                    setNodeSearch("");
                  }}
                  className="text-blue-400 hover:text-blue-600 text-lg leading-none"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* Offer details */}
          <div className="p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">
              2. Offer Details
            </h2>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Buy 1 Get 1 Free"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Brief description of the offer…"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Discount / Value <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.discount}
                    onChange={(e) => set("discount", e.target.value)}
                    placeholder="e.g. 20% or ₹99 Combo"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) => set("priority", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Valid From <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="date"
                    value={form.valid_from}
                    onChange={(e) => set("valid_from", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Valid Till <span className="text-red-400">*</span>
                  </label>
                  <input
                    required
                    type="date"
                    value={form.valid_till}
                    onChange={(e) => set("valid_till", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Terms & Conditions{" "}
                  <span className="text-gray-400 font-normal">(one per line)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.terms}
                  onChange={(e) => set("terms", e.target.value)}
                  placeholder={"Valid on dine-in only\nCannot be combined with other offers"}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Preview badge */}
          {form.title && (
            <div className="p-5 bg-gray-50">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">
                Preview
              </h2>
              <div className="inline-flex items-start gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm max-w-sm">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{form.title}</p>
                  {form.description && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{form.description}</p>
                  )}
                  {form.valid_from && form.valid_till && (
                    <p className="text-[10px] text-gray-400 mt-1">
                      {form.valid_from} → {form.valid_till}
                    </p>
                  )}
                </div>
                {form.discount && (
                  <span className="shrink-0 text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg">
                    {form.discount}
                  </span>
                )}
                {form.priority && (
                  <span
                    className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      PRIORITY_COLORS[form.priority as keyof typeof PRIORITY_COLORS]
                    }`}
                  >
                    {form.priority}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="p-5 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2 rounded-lg text-sm font-semibold shadow-sm transition-all border ${
                loading
                  ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                  : "bg-[#2563EB] text-white border-[#1d4ed8] hover:bg-[#1d4ed8]"
              }`}
            >
              {loading ? "Saving…" : "Save Offer"}
            </button>
          </div>
        </form>
      </div>
    </PageShell>
  );
}
