"use client";

import * as React from "react";
import { Search, Download, History, Upload, Save, RefreshCw, TrendingUp, Package, Clock3, Layers3 } from "lucide-react";
import { bulkUpdateProductPrices, getPriceHistory, setUseSystemPrices, updateProductPrices } from "@/app/(dashboard)/inventory/prices/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/currency";

export type PriceProduct = {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  category: string | null;
  brand: string | null;
  sellingPrice: number;
  costPrice: number;
  wholesalePrice: number | null;
  vipPrice: number | null;
  specialPrice: number | null;
  stockQuantity: number;
  imageUrl: string | null;
  updatedAt: string;
};

type Tab = "update" | "import" | "groups";

type PriceGroup = {
  id: string;
  name: string;
  description: string;
};

type PriceDraft = {
  sellingPrice?: string;
  wholesalePrice?: string;
  vipPrice?: string;
  specialPrice?: string;
};

export function PriceManagementView({ products, currency, canManage, useSystemPrices }: { products: PriceProduct[]; currency: string; canManage: boolean; useSystemPrices: boolean }) {
  const [priceProducts, setPriceProducts] = React.useState(products);
  const [tab, setTab] = React.useState<Tab>("update");
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [brand, setBrand] = React.useState("all");
  const [drafts, setDrafts] = React.useState<Record<string, PriceDraft>>({});
  const [notice, setNotice] = React.useState<string | null>(null);
  const [systemPrices, setSystemPrices] = React.useState(useSystemPrices);
  const [history, setHistory] = React.useState<any[] | null>(null);
  const [groups, setGroups] = React.useState<PriceGroup[]>([
    { id: "retail", name: "Retail", description: "Standard customer pricing" },
    { id: "wholesale", name: "Wholesale", description: "Bulk customer pricing" },
    { id: "vip", name: "VIP", description: "Preferred customer pricing" },
    { id: "special", name: "S.P", description: "Special customer pricing" },
  ]);
  const [groupsLoaded, setGroupsLoaded] = React.useState(false);
  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = window.localStorage.getItem("salesmate:price-groups");
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as PriceGroup[];
          if (Array.isArray(parsed)) setGroups(parsed);
        } catch {
          window.localStorage.removeItem("salesmate:price-groups");
        }
      }
      setGroupsLoaded(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  React.useEffect(() => {
    if (!groupsLoaded) return;
    window.localStorage.setItem("salesmate:price-groups", JSON.stringify(groups));
  }, [groups, groupsLoaded]);
  const bulkFileRef = React.useRef<HTMLInputElement>(null);
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))] as string[];
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))] as string[];
  const filtered = priceProducts.filter((product) => {
    const needle = query.toLowerCase();
    return (!needle || [product.name, product.sku, product.barcode, product.category].some((value) => value?.toLowerCase().includes(needle)))
      && (category === "all" || product.category === category)
      && (brand === "all" || product.brand === brand);
  });
  const money = (value: number) => formatMoney(value, currency);

  async function toggleSystemPrices(next: boolean) {
    const result = await setUseSystemPrices(next);
    setNotice(result.ok ? (next ? "System prices are locked for transactions." : "Price changes are now allowed.") : result.error ?? "Could not update price mode.");
    if (result.ok) setSystemPrices(next);
  }

  async function save(product: PriceProduct) {
    const draft = drafts[product.id] ?? {};
    const value = Number(draft.sellingPrice ?? product.sellingPrice);
    const wholesalePrice = draft.wholesalePrice === undefined
      ? product.wholesalePrice
      : draft.wholesalePrice === "" ? null : Number(draft.wholesalePrice);
    const vipPrice = draft.vipPrice === undefined
      ? product.vipPrice
      : draft.vipPrice === "" ? null : Number(draft.vipPrice);
    const specialPrice = draft.specialPrice === undefined
      ? product.specialPrice
      : draft.specialPrice === "" ? null : Number(draft.specialPrice);
    if (systemPrices) {
      setNotice("Disable Use System Prices before changing product prices.");
      return;
    }
    const result = await updateProductPrices(product.id, {
      sellingPrice: value,
      wholesalePrice,
      vipPrice,
      specialPrice,
    });
    setNotice(result.ok ? `${product.name} price updated.` : result.error ?? "Price update failed.");
    if (result.ok) {
      setPriceProducts((current) => current.map((item) => item.id === product.id ? {
        ...item,
        sellingPrice: value,
        wholesalePrice,
        vipPrice,
        specialPrice,
        updatedAt: new Date().toISOString(),
      } : item));
      setDrafts((current) => { const next = { ...current }; delete next[product.id]; return next; });
    }
  }

  async function updateAll() {
    const pending = Object.fromEntries(
      Object.entries(drafts)
        .map(([id, draft]) => [id, {
          sellingPrice: Number(draft.sellingPrice ?? priceProducts.find((product) => product.id === id)?.sellingPrice),
          wholesalePrice: draft.wholesalePrice === undefined
            ? priceProducts.find((product) => product.id === id)?.wholesalePrice ?? null
            : draft.wholesalePrice === "" ? null : Number(draft.wholesalePrice),
          vipPrice: draft.vipPrice === undefined
            ? priceProducts.find((product) => product.id === id)?.vipPrice ?? null
            : draft.vipPrice === "" ? null : Number(draft.vipPrice),
          specialPrice: draft.specialPrice === undefined
            ? priceProducts.find((product) => product.id === id)?.specialPrice ?? null
            : draft.specialPrice === "" ? null : Number(draft.specialPrice),
        }] as const)
        .filter(([, value]) => Number.isFinite(value.sellingPrice) && value.sellingPrice >= 0
          && (value.wholesalePrice === null || (Number.isFinite(value.wholesalePrice) && value.wholesalePrice >= 0))
          && (value.vipPrice === null || (Number.isFinite(value.vipPrice) && value.vipPrice >= 0))
          && (value.specialPrice === null || (Number.isFinite(value.specialPrice) && value.specialPrice >= 0)))
    );
    if (Object.keys(pending).length === 0) {
      setNotice("There are no pending price changes.");
      return;
    }
    if (systemPrices) {
      setNotice("Disable Use System Prices before applying price changes.");
      return;
    }
    const result = await bulkUpdateProductPrices(pending);
    setNotice(result.ok ? `${result.updatedCount} prices updated successfully.` : result.error ?? "Price update failed.");
    if (result.ok) {
      setPriceProducts((current) => current.map((product) => pending[product.id] ? {
        ...product,
        sellingPrice: pending[product.id].sellingPrice,
        wholesalePrice: pending[product.id].wholesalePrice,
        vipPrice: pending[product.id].vipPrice,
        specialPrice: pending[product.id].specialPrice,
        updatedAt: new Date().toISOString(),
      } : product));
      setDrafts({});
    }
  }

  async function updateAll() {
    const pending = products.filter((product) => drafts[product.id] !== undefined);
    if (!pending.length) {
      setNotice("There are no pending price changes.");
      return;
    }
    const results = await Promise.all(pending.map((product) => updateProductPrice(product.id, Number(drafts[product.id]))));
    const failed = results.filter((result) => !result.ok);
    if (failed.length) {
      setNotice(`${pending.length - failed.length} price(s) updated; ${failed.length} failed.`);
      return;
    }
    setDrafts({});
    setNotice(`${pending.length} price(s) updated successfully.`);
  }

  function downloadTemplate() {
    const csv = "Product Name,SKU,Barcode,Current Price,New Price,Retail Price,Wholesale Price,VIP Price,S.P Price\n" + products.map((p) => `${p.name},${p.sku},${p.barcode ?? ""},${p.sellingPrice},,${p.sellingPrice},${p.wholesalePrice ?? ""},${p.vipPrice ?? ""},${p.specialPrice ?? ""}`).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "price-import-template.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function showHistory() {
    const result = await getPriceHistory();
    if (!result.ok) {
      setNotice(result.error ?? "Could not load price history.");
      return;
    }
    setHistory(result.entries);
  }

  function importBulkPrices(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const rows = String(reader.result ?? "").split(/\r?\n/).filter(Boolean);
      if (rows.length < 2) {
        setNotice("The price file must include a header and at least one row.");
        return;
      }
      const headers = rows[0].split(",").map((header) => header.trim().toLowerCase());
      const skuIndex = headers.indexOf("sku");
      const priceIndex = headers.findIndex((header) => ["new price", "new_price", "price"].includes(header));
      const wholesaleIndex = headers.findIndex((header) => ["wholesale price", "wholesale_price"].includes(header));
      const vipIndex = headers.findIndex((header) => ["vip price", "vip_price"].includes(header));
      const specialIndex = headers.findIndex((header) => ["s.p price", "special price", "special_price", "sp price", "sp_price"].includes(header));
      if (skuIndex < 0 || priceIndex < 0) {
        setNotice("CSV must include SKU and New Price columns.");
        return;
      }
      const bySku = new Map(products.map((product) => [product.sku.toLowerCase(), product]));
      const nextDrafts: Record<string, PriceDraft> = {};
      let matched = 0;
      for (const row of rows.slice(1)) {
        const cells = row.split(",");
        const product = bySku.get((cells[skuIndex] ?? "").trim().toLowerCase());
        const value = Number((cells[priceIndex] ?? "").trim());
        if (product && Number.isFinite(value) && value >= 0) {
          nextDrafts[product.id] = {
            sellingPrice: String(value),
            ...(wholesaleIndex >= 0 && (cells[wholesaleIndex] ?? "").trim() ? { wholesalePrice: (cells[wholesaleIndex] ?? "").trim() } : {}),
            ...(vipIndex >= 0 && (cells[vipIndex] ?? "").trim() ? { vipPrice: (cells[vipIndex] ?? "").trim() } : {}),
            ...(specialIndex >= 0 && (cells[specialIndex] ?? "").trim() ? { specialPrice: (cells[specialIndex] ?? "").trim() } : {}),
          };
          matched++;
        }
      }
      setDrafts(nextDrafts);
      setNotice(matched ? `${matched} price changes loaded. Review them, then click Update.` : "No matching valid SKU prices were found.");
    };
    reader.readAsText(file);
  }

  return <div className="price-management-page mx-auto max-w-[1600px] space-y-5 pb-12">
    <div>
      <p className="text-xs text-ledger-400">Inventory &gt; Price Management</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-ink-900 dark:text-white">Product Price Management</h1>
      <p className="mt-1 text-sm text-ledger-500">Manage product pricing manually, import prices in bulk, and maintain price groupings for different customer types and sales channels.</p>
    </div>
    <Card className="border-white dark:border-white"><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div><p className="font-semibold text-ink-900 dark:text-white">Transaction price mode</p><p className="mt-1 text-sm text-ledger-500">{systemPrices ? "Transactions use saved system prices and manual price changes are locked." : "Authorized users can change transaction prices."}</p></div>
      <button type="button" role="switch" aria-checked={systemPrices} disabled={!canManage} onClick={() => toggleSystemPrices(!systemPrices)} className={cn("relative h-8 w-14 rounded-full transition-colors", systemPrices ? "bg-signal" : "bg-ledger-300")}><span className={cn("absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform", systemPrices ? "translate-x-7" : "translate-x-1")} /></button>
    </CardContent></Card>
    <div className="flex flex-wrap gap-2 border-b border-ledger-200 dark:border-ledger-700">
      {([["update", "Update Price"], ["import", "Import Price"], ["groups", "Price Groupings"]] as const).map(([key, label]) => <button key={key} onClick={() => setTab(key)} className={cn("border-b-2 px-4 py-3 text-sm font-semibold", tab === key ? "border-signal text-signal" : "border-transparent text-ledger-500")}>{label}</button>)}
    </div>
    {notice && <div className="rounded-xl border border-signal/30 bg-signal-soft px-4 py-3 text-sm text-ink-900">{notice}</div>}
<<<<<<< HEAD
    {tab === "update" && <UpdateTab products={filtered} allProducts={products} currency={currency} query={query} setQuery={setQuery} category={category} setCategory={setCategory} brand={brand} setBrand={setBrand} categories={categories} brands={brands} drafts={drafts} setDrafts={setDrafts} save={save} updateAll={updateAll} canManage={canManage} money={money} />}
    {tab === "import" && <Card><CardContent className="space-y-5 p-6"><h2 className="text-base font-bold">Import Price</h2><p className="text-sm text-ledger-500">Download the template, update prices in Excel or CSV, then upload it for validation before applying changes.</p><Button variant="secondary" onClick={downloadTemplate}><Download className="h-4 w-4" /> Download CSV Template</Button><label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-ledger-200 bg-ledger-50/50 text-center dark:border-ledger-700 dark:bg-white/[0.03]"><Upload className="h-7 w-7 text-signal" /><span className="mt-2 text-sm font-semibold">Drop CSV or Excel file here</span><span className="text-xs text-ledger-500">Validation preview will appear before import</span><input type="file" accept=".csv,.xlsx" className="hidden" onChange={(event) => setNotice(event.target.files?.[0] ? `${event.target.files[0].name} selected. Review and import after validation.` : null)} /></label></CardContent></Card>}
    {tab === "groups" && <GroupsTab products={products} currency={currency} />}
=======
    {tab === "update" && <UpdateTabV2 products={filtered} allProducts={priceProducts} currency={currency} query={query} setQuery={setQuery} category={category} setCategory={setCategory} brand={brand} setBrand={setBrand} categories={categories} brands={brands} drafts={drafts} setDrafts={setDrafts} save={save} updateAll={updateAll} showHistory={showHistory} bulkFileRef={bulkFileRef} canManage={canManage && !systemPrices} money={money} />}
    {history && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setHistory(null)}><Card className="max-h-[80vh] w-full max-w-2xl overflow-hidden border-white dark:border-white" onClick={(event: React.MouseEvent) => event.stopPropagation()}><CardContent className="space-y-4 p-5"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Price History</h2><p className="text-xs text-ledger-500">A simple record of recent price changes.</p></div><Button variant="outline" onClick={() => setHistory(null)}>Close</Button></div><div className="max-h-[60vh] space-y-2 overflow-y-auto">{history.length === 0 ? <p className="rounded-xl bg-ledger-50 p-5 text-sm text-ledger-500 dark:bg-white/[0.03]">No price changes recorded yet.</p> : history.map((entry) => <div key={entry.id} className="rounded-xl border border-ledger-100 bg-ledger-50/60 p-4 dark:border-ledger-700 dark:bg-white/[0.03]"><div className="flex items-start justify-between gap-4"><div><p className="font-semibold">{entry.product_name ?? "Product price"}</p><p className="mt-1 text-xs text-ledger-500">{new Date(entry.created_at).toLocaleString()}</p></div><span className="rounded-full bg-signal-soft px-2.5 py-1 text-xs font-semibold text-signal">Updated</span></div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span>Retail: <strong>{entry.metadata?.new_price ?? "—"}</strong></span><span>Wholesale: <strong>{entry.metadata?.wholesale_price ?? "—"}</strong></span>    <span>VIP: <strong>{entry.metadata?.vip_price ?? "—"}</strong></span><span>S.P: <strong>{entry.metadata?.special_price ?? "—"}</strong></span></div></div>)}</div></CardContent></Card></div>}
    {tab === "import" && <Card className="border-white dark:border-white"><CardContent className="space-y-5 p-6"><h2 className="text-base font-bold">Import Price</h2><p className="text-sm text-ledger-500">Download the template, update prices in Excel or CSV, then upload it for validation before applying changes.</p><Button variant="secondary" onClick={downloadTemplate}><Download className="h-4 w-4" /> Download CSV Template</Button><label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-ledger-200 bg-ledger-50/50 text-center dark:border-ledger-700 dark:bg-white/[0.03]"><Upload className="h-7 w-7 text-signal" /><span className="mt-2 text-sm font-semibold">Drop CSV or Excel file here</span><span className="text-xs text-ledger-500">Validation preview will appear before import</span><input type="file" accept=".csv,.xlsx" className="hidden" onChange={(event) => setNotice(event.target.files?.[0] ? `${event.target.files[0].name} selected. Review and import after validation.` : null)} /></label></CardContent></Card>}
    {tab === "groups" && <GroupsTab products={priceProducts} currency={currency} canManage={canManage} groups={groups} setGroups={setGroups} setNotice={setNotice} />}
  </div>;
}

function UpdateTabV2({ products, allProducts, currency, query, setQuery, category, setCategory, brand, setBrand, categories, brands, drafts, setDrafts, save, updateAll, showHistory, bulkFileRef, canManage, money }: any) {
  const today = new Date().toISOString().slice(0, 10);
  const cards = [
    ["Total Products", allProducts.length, Package, "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400", "All active products"],
    ["Updated Today", allProducts.filter((p: PriceProduct) => p.updatedAt.slice(0, 10) === today).length, TrendingUp, "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400", "Price changes today"],
    ["Pending Updates", Object.keys(drafts).length, Clock3, "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400", "Changes awaiting update"],
    ["Price Groups", 2, Layers3, "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400", "Configured price groups"],
  ];
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(([label, value, Icon, iconStyle, description]: any) => <div key={label} className="rounded-2xl border border-white bg-white p-4 shadow-card dark:border-white dark:bg-ink-900">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}><Icon className="h-5 w-5" /></div>
          <div>
            <p className="text-[11px] font-medium text-ledger-400">{label}</p>
            <p className="font-display text-xl font-bold text-ink-900 dark:text-white">{value}</p>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-ledger-400">{description}</p>
      </div>)}
    </div>
    <div className="space-y-5">
      <div className="space-y-4">
        <Card className="border-white dark:border-white"><CardContent className="flex flex-wrap items-center gap-3 p-4"><h3 className="mr-2 text-sm font-bold">Quick Actions</h3><Button variant="secondary" onClick={showHistory}><History className="h-4 w-4" /> View Price History</Button><Button variant="secondary" disabled={!canManage} onClick={() => bulkFileRef.current?.click()}><Upload className="h-4 w-4" /> Bulk Update Prices</Button><input ref={bulkFileRef} type="file" accept=".csv" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onload = () => { const rows = String(reader.result ?? "").split(/\r?\n/).filter(Boolean); if (rows.length < 2) return; const headers = rows[0].split(",").map((header) => header.trim().toLowerCase()); const skuIndex = headers.indexOf("sku"); const priceIndex = headers.findIndex((header) => ["new price", "new_price", "price"].includes(header)); const wholesaleIndex = headers.findIndex((header) => ["wholesale price", "wholesale_price"].includes(header)); const vipIndex = headers.findIndex((header) => ["vip price", "vip_price"].includes(header)); if (skuIndex < 0 || priceIndex < 0) return; const bySku = new Map(allProducts.map((product: PriceProduct) => [product.sku.toLowerCase(), product])); const next: Record<string, PriceDraft> = {}; rows.slice(1).forEach((row) => { const cells = row.split(","); const product = bySku.get((cells[skuIndex] ?? "").trim().toLowerCase()) as PriceProduct | undefined; const value = Number((cells[priceIndex] ?? "").trim()); if (product && Number.isFinite(value) && value >= 0) next[product.id] = { sellingPrice: String(value), ...(wholesaleIndex >= 0 && (cells[wholesaleIndex] ?? "").trim() ? { wholesalePrice: (cells[wholesaleIndex] ?? "").trim() } : {}), ...(vipIndex >= 0 && (cells[vipIndex] ?? "").trim() ? { vipPrice: (cells[vipIndex] ?? "").trim() } : {}) }; }); setDrafts(next); }; reader.readAsText(file); } event.target.value = ""; }} /></CardContent></Card>
        <Card className="price-filter-panel border-white dark:border-white"><CardContent className="price-filter-fields flex flex-wrap gap-2 p-4">
          <div className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-ledger-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search product name, SKU, barcode or category" className="price-filter-control h-9 w-full rounded-lg border border-ledger-200 bg-white pl-9 pr-3 text-xs dark:border-ledger-700 dark:bg-ink-900" /></div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="price-filter-control h-9 rounded-lg border border-ledger-200 px-3 text-xs dark:border-ledger-700 dark:bg-ink-900"><option value="all">All Categories</option>{categories.map((value: string) => <option key={value}>{value}</option>)}</select>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className="price-filter-control h-9 rounded-lg border border-ledger-200 px-3 text-xs dark:border-ledger-700 dark:bg-ink-900"><option value="all">All Brands</option>{brands.map((value: string) => <option key={value}>{value}</option>)}</select>
          <Button variant="secondary" onClick={() => { setQuery(""); setCategory("all"); setBrand("all"); }}><RefreshCw className="h-3.5 w-3.5" /> Reset</Button>
          <Button variant="primary" className="bg-emerald-600 hover:bg-emerald-700" disabled={!canManage || Object.keys(drafts).length === 0} onClick={updateAll}><Save className="h-3.5 w-3.5" /> Update</Button>
        </CardContent></Card>
        <Card className="border-white dark:border-white"><CardContent className="overflow-x-auto p-0"><table className="price-management-grid w-full min-w-[1200px] table-fixed text-left text-[11px]"><thead className="bg-ledger-50 text-[10px] uppercase tracking-wider text-ledger-500 dark:bg-white/[0.03]"><tr><th className="w-[18%] p-2">Product</th><th className="w-[8%] p-2">SKU</th><th className="w-[8%] p-2">Category</th><th className="w-[8%] p-2">Cost</th><th className="w-[9%] p-2">Current</th><th className="w-[10%] p-2">New Price</th><th className="w-[10%] p-2">Wholesale</th>        <th className="w-[10%] p-2">VIP</th><th className="w-[10%] p-2">S.P</th><th className="w-[7%] p-2">Change</th><th className="w-[7%] p-2">Profit Margin</th><th className="w-[7%] p-2">Updated</th><th className="w-[8%] p-2">Action</th></tr></thead><tbody className="divide-y divide-ledger-100 dark:divide-ledger-800">
          {products.map((product: PriceProduct) => { const draft = drafts[product.id]; const nextValue = draft?.sellingPrice === undefined ? product.sellingPrice : Number(draft.sellingPrice); const change = product.sellingPrice ? ((nextValue - product.sellingPrice) / product.sellingPrice) * 100 : 0; const profitMargin = product.sellingPrice - product.costPrice; const setDraft = (field: keyof PriceDraft, value: string) => setDrafts((current: Record<string, PriceDraft>) => ({ ...current, [product.id]: { ...(current[product.id] ?? {}), [field]: value } })); return <tr key={product.id}><td className="p-2"><div className="flex min-w-0 items-center gap-2">{product.imageUrl ? <img src={product.imageUrl} alt="" className="h-7 w-7 shrink-0 rounded object-cover" /> : <div className="h-7 w-7 shrink-0 rounded bg-ledger-100" />}<span className="truncate font-semibold text-ink-900 dark:text-white">{product.name}</span></div></td><td className="truncate p-2 font-mono text-ledger-500">{product.sku}</td><td className="truncate p-2">{product.category ?? "—"}</td><td className="truncate p-2">{money(product.costPrice)}</td><td className="truncate p-2">{money(product.sellingPrice)}</td><td className="p-2"><input disabled={!canManage} value={draft?.sellingPrice ?? product.sellingPrice} onChange={(e) => setDraft("sellingPrice", e.target.value)} className="h-8 w-full rounded border border-ledger-200 px-2 text-xs dark:border-ledger-700 dark:bg-ink-900" /></td><td className="p-2"><input disabled={!canManage} value={draft?.wholesalePrice ?? product.wholesalePrice ?? ""} onChange={(e) => setDraft("wholesalePrice", e.target.value)} className="h-8 w-full rounded border border-ledger-200 px-2 text-xs dark:border-ledger-700 dark:bg-ink-900" placeholder="—" /></td>          <td className="p-2"><input disabled={!canManage} value={draft?.vipPrice ?? product.vipPrice ?? ""} onChange={(e) => setDraft("vipPrice", e.target.value)} className="h-8 w-full rounded border border-ledger-200 px-2 text-xs dark:border-ledger-700 dark:bg-ink-900" placeholder="—" /></td><td className="p-2"><input disabled={!canManage} value={draft?.specialPrice ?? product.specialPrice ?? ""} onChange={(e) => setDraft("specialPrice", e.target.value)} className="h-8 w-full rounded border border-ledger-200 px-2 text-xs dark:border-ledger-700 dark:bg-ink-900" placeholder="—" /></td><td className={cn("p-2 font-semibold", change > 0 ? "text-signal" : change < 0 ? "text-alert" : "text-ledger-400")}>{change.toFixed(1)}%</td><td className="p-2 font-semibold text-emerald-500">{money(profitMargin)}</td><td className="truncate p-2 text-ledger-500">{product.updatedAt.slice(0, 10) === today ? "Today" : product.updatedAt.slice(0, 10)}</td><td className="p-2"><Button size="sm" variant="primary" className="bg-emerald-600 px-2 hover:bg-emerald-700" disabled={!canManage || !draft} onClick={() => save(product)}><Save className="h-3.5 w-3.5" /> Save</Button></td></tr>; })}
        </tbody></table>{products.length === 0 && <p className="p-8 text-center text-sm text-ledger-500">No products match your filters.</p>}</CardContent></Card>
      </div>
    </div>
>>>>>>> 7c0f7bf35e8922c151ef4679a1db4d2e6af14651
  </div>;
}

function UpdateTab({ products, allProducts, currency, query, setQuery, category, setCategory, brand, setBrand, categories, brands, drafts, setDrafts, save, updateAll, canManage, money }: any) {
  const today = new Date().toISOString().slice(0, 10);
  return <div className="grid gap-5"><aside className="order-first space-y-4"><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[["Total Products", allProducts.length, Package], ["Updated Today", allProducts.filter((p: PriceProduct) => p.updatedAt.slice(0, 10) === today).length, TrendingUp], ["Pending Updates", Object.keys(drafts).length, Clock3], ["Price Groups", 2, Layers3]].map(([label, value, Icon]: any) => <Card key={label}><CardContent className="p-4"><div className="flex items-center justify-between text-xs text-ledger-500"><span>{label}</span><Icon className="h-4 w-4 text-signal" /></div><p className="mt-2 text-2xl font-bold text-ink-900 dark:text-white">{value}</p></CardContent></Card>)}</div><Card><CardContent className="flex flex-wrap items-center gap-3 p-4"><h3 className="mr-auto text-sm font-bold">Quick Actions</h3><Button variant="secondary"><History className="h-4 w-4" /> View Price History</Button><Button variant="secondary"><Upload className="h-4 w-4" /> Bulk Update Prices</Button><Button variant="primary" disabled={!canManage || Object.keys(drafts).length === 0} onClick={updateAll}><Save className="h-4 w-4" /> Update</Button></CardContent></Card></aside><div className="order-last space-y-4"><Card><CardContent className="flex flex-wrap gap-2 p-4"><div className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-ledger-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search product name, SKU, barcode or category" className="h-9 w-full rounded-lg border border-ledger-200 bg-white pl-9 pr-3 text-xs dark:border-ledger-700 dark:bg-ink-900" /></div><select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 rounded-lg border border-ledger-200 px-3 text-xs dark:border-ledger-700 dark:bg-ink-900"><option value="all">All Categories</option>{categories.map((value: string) => <option key={value}>{value}</option>)}</select><select value={brand} onChange={(e) => setBrand(e.target.value)} className="h-9 rounded-lg border border-ledger-200 px-3 text-xs dark:border-ledger-700 dark:bg-ink-900"><option value="all">All Brands</option>{brands.map((value: string) => <option key={value}>{value}</option>)}</select><Button variant="secondary" onClick={() => { setQuery(""); setCategory("all"); setBrand("all"); }}><RefreshCw className="h-3.5 w-3.5" /> Reset</Button><Button variant="primary"><Download className="h-3.5 w-3.5" /> Export Prices</Button></CardContent></Card><Card><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[950px] text-left text-xs"><thead className="bg-ledger-50 text-[10px] uppercase tracking-wider text-ledger-500 dark:bg-white/[0.03]"><tr><th className="p-3">Product</th><th className="p-3">SKU</th><th className="p-3">Category</th><th className="p-3">Cost Price</th><th className="p-3">Current Price</th><th className="p-3">New Price</th><th className="p-3">Change</th><th className="p-3">Updated</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y divide-ledger-100 dark:divide-ledger-800">{products.map((product: PriceProduct) => { const next = drafts[product.id]; const nextValue = next === undefined ? product.sellingPrice : Number(next); const change = product.sellingPrice ? ((nextValue - product.sellingPrice) / product.sellingPrice) * 100 : 0; return <tr key={product.id}><td className="p-3"><div className="flex items-center gap-2">{product.imageUrl ? <img src={product.imageUrl} alt="" className="h-8 w-8 rounded object-cover" /> : <div className="h-8 w-8 rounded bg-ledger-100" />}<span className="font-semibold text-ink-900 dark:text-white">{product.name}</span></div></td><td className="p-3 font-mono text-ledger-500">{product.sku}</td><td className="p-3">{product.category ?? "—"}</td><td className="p-3">{money(product.costPrice)}</td><td className="p-3">{money(product.sellingPrice)}</td><td className="p-3"><input disabled={!canManage} value={next === undefined ? product.sellingPrice : next} onChange={(e) => setDrafts((current: Record<string, string>) => ({ ...current, [product.id]: e.target.value }))} className="h-8 w-28 rounded border border-ledger-200 px-2 text-xs dark:border-ledger-700 dark:bg-ink-900" /></td><td className={cn("p-3 font-semibold", change > 0 ? "text-signal" : change < 0 ? "text-alert" : "text-ledger-400")}>{change.toFixed(1)}%</td><td className="p-3 text-ledger-500">{product.updatedAt.slice(0, 10) === today ? "Today" : product.updatedAt.slice(0, 10)}</td><td className="p-3"><Button size="sm" variant="primary" disabled={!canManage || next === undefined} onClick={() => save(product)}><Save className="h-3.5 w-3.5" /> Save</Button></td></tr>; })}</tbody></table>{products.length === 0 && <p className="p-8 text-center text-sm text-ledger-500">No products match your filters.</p>}</CardContent></Card></div></div>;
}

function GroupsTab({ products, currency, canManage, groups, setGroups, setNotice }: {
  products: PriceProduct[];
  currency: string;
  canManage: boolean;
  groups: PriceGroup[];
  setGroups: React.Dispatch<React.SetStateAction<PriceGroup[]>>;
  setNotice: (notice: string | null) => void;
}) {
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const money = (value: number | null) => value == null ? "—" : formatMoney(value, currency);
  function closeCreate() {
    setIsCreateOpen(false);
    setName("");
    setDescription("");
  }

  function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    if (groups.some((group) => group.name.toLowerCase() === trimmedName.toLowerCase())) {
      setNotice(`A price group named "${trimmedName}" already exists.`);
      return;
    }
    setGroups((current) => [...current, {
      id: `${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
      name: trimmedName,
      description: description.trim() || "Custom customer pricing",
    }]);
    setNotice(`Price group "${trimmedName}" created.`);
    closeCreate();
  }

  return <Card><CardContent className="p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold">Price Groupings</h2><p className="mt-1 text-sm text-ledger-500">  Manage retail, wholesale, VIP, and S.P prices connected to the existing product catalog.</p></div><Button variant="primary" disabled={!canManage} onClick={() => setIsCreateOpen(true)}>Create Group</Button></div>  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{groups.map((group) => <div key={group.id} className="rounded-xl border border-ledger-200 p-4 dark:border-ledger-700"><p className="font-semibold">{group.name}</p><p className="mt-1 text-xs text-ledger-500">{group.description}</p></div>)}</div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[800px] text-left text-xs"><thead className="bg-ledger-50 text-[10px] uppercase tracking-wider text-ledger-500 dark:bg-white/[0.03]"><tr><th className="p-3">Product</th><th className="p-3">SKU</th><th className="p-3">Cost</th><th className="p-3">Retail</th><th className="p-3">Wholesale</th>  <th className="p-3">VIP</th><th className="p-3">S.P</th><th className="p-3">Last Updated</th></tr></thead><tbody className="divide-y divide-ledger-100 dark:divide-ledger-800">{products.map((product) => <tr key={product.id}><td className="p-3 font-semibold">{product.name}</td><td className="p-3 font-mono text-ledger-500">{product.sku}</td><td className="p-3">{money(product.costPrice)}</td><td className="p-3">{money(product.sellingPrice)}</td><td className="p-3">{money(product.wholesalePrice)}</td>  <td className="p-3">{money(product.vipPrice)}</td><td className="p-3">{money(product.specialPrice)}</td><td className="p-3 text-ledger-500">{product.updatedAt.slice(0, 10)}</td></tr>)}</tbody></table></div></CardContent>{isCreateOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeCreate}><Card className="w-full max-w-md" onClick={(event: React.MouseEvent) => event.stopPropagation()}><CardContent className="space-y-4 p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Create Price Group</h2><Button variant="ghost" size="sm" type="button" onClick={closeCreate}>Close</Button></div><form className="space-y-4" onSubmit={createGroup}><label className="block text-sm font-semibold">Group name<input required autoFocus value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-ledger-200 px-3 text-sm dark:border-ledger-700 dark:bg-ink-900" placeholder="e.g. VIP Customers" /></label><label className="block text-sm font-semibold">Description<span className="mt-1 block text-xs font-normal text-ledger-500">Optional</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 min-h-20 w-full rounded-lg border border-ledger-200 px-3 py-2 text-sm dark:border-ledger-700 dark:bg-ink-900" placeholder="Describe when this group should be used" /></label><div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={closeCreate}>Cancel</Button><Button variant="primary" type="submit">Create Group</Button></div></form></CardContent></Card></div>}</Card>;
}
