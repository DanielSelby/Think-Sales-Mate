"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/sales/format";
import type { SupplierStatus } from "@/types/database";
import {
  createEducationProcurementRequest,
  payEducationSupplierInvoice,
  receiveEducationProcurementGoods,
  recordEducationSupplierInvoice,
  reviewEducationSupplierInvoice,
  saveEducationSupplier,
  setEducationSupplierStatus,
  submitEducationProcurementRequest,
  voidDisputedEducationSupplierInvoice,
  type EducationSupplierInput,
  type ProcurementActionResult,
} from "./actions";

type Campus = { id: string; name: string };
type Product = { id: string; name: string; sku: string; unit: string; cost_price: number | null };
type Supplier = {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  category: string | null;
  country: string | null;
  payment_terms: string | null;
  address: string | null;
  status: SupplierStatus;
};
type Request = {
  id: string;
  branch_id: string;
  request_number: number;
  supplier_id: string;
  title: string;
  justification: string;
  needed_by: string | null;
  status: string;
  requested_by: string;
  review_note: string | null;
  purchase_id: string | null;
  created_at: string;
};
type RequestItem = {
  id: string;
  request_id: string;
  product_id: string;
  description: string;
  quantity: number;
  unit: string;
  estimated_unit_price: number;
};
type Purchase = {
  id: string;
  purchase_number: number;
  location_id: string;
  supplier_id: string;
  status: string;
  purchase_date: string;
  total: number;
  paid_amount: number;
};
type PurchaseItem = {
  id: string;
  purchase_id: string;
  product_id: string;
  quantity: number;
  quantity_received: number;
  unit: string;
  unit_price: number;
  line_total: number;
};
type Receipt = {
  id: string;
  branch_id: string;
  purchase_id: string;
  receipt_number: number;
  delivery_reference: string | null;
  notes: string | null;
  received_at: string;
};
type Invoice = {
  id: string;
  branch_id: string;
  purchase_id: string;
  supplier_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  shipping_amount: number;
  total: number;
  status: string;
  match_status: string;
  recorded_by: string;
  notes: string | null;
  created_at: string;
};
type InvoiceItem = {
  id: string;
  invoice_id: string;
  purchase_item_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};
type InvoicePayment = {
  id: string;
  invoice_id: string;
  amount: number;
  bank_account_id: string;
  bank_transaction_id: string;
  paid_at: string;
};
type BankAccount = { id: string; name: string; account_type: string; account_number: string | null };

type ProcurementPermissions = {
  canViewRequests: boolean;
  canCreateRequests: boolean;
  canSubmitRequests: boolean;
  canApproveRequests: boolean;
  canViewPurchaseOrders: boolean;
  canViewReceipts: boolean;
  canReceiveGoods: boolean;
  canViewInvoices: boolean;
  canCreateInvoices: boolean;
  canPayInvoices: boolean;
  canApproveInvoices: boolean;
  canViewSuppliers: boolean;
  canCreateSuppliers: boolean;
  canEditSuppliers: boolean;
  canViewReports: boolean;
};
type ProcurementReportStats = {
  requisitions: number;
  pendingRequisitions: number;
  purchaseOrders: number;
  goodsReceipts: number;
  supplierInvoices: number;
  openInvoices: number;
  outstandingInvoiceBalance: number;
};

interface ProcurementWorkspaceProps {
  campuses: Campus[];
  suppliers: Supplier[];
  products: Product[];
  requests: Request[];
  requestItems: RequestItem[];
  purchases: Purchase[];
  purchaseItems: PurchaseItem[];
  receipts: Receipt[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  invoicePayments: InvoicePayment[];
  bankAccounts: BankAccount[];
  campusNameById: Record<string, string>;
  currency: string;
  reportStats: ProcurementReportStats;
  currentUserId: string;
  permissions: ProcurementPermissions;
}

type RequestLineDraft = {
  productId: string;
  description: string;
  quantity: string;
  unit: string;
  estimatedUnitPrice: string;
};

const emptyRequestLine = (): RequestLineDraft => ({
  productId: "",
  description: "",
  quantity: "1",
  unit: "pcs",
  estimatedUnitPrice: "0",
});

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
const labelClass = "block text-xs font-medium text-slate-600 dark:text-slate-300";
const cardClass = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const secondaryButtonClass = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";

function StatusBadge({ children }: { children: ReactNode }) {
  return <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-200">{children}</span>;
}

function SectionHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return <div id={id} className="scroll-mt-24">
    <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>
  </div>;
}

function SupplierEditor({
  supplier,
  disabled,
  onSave,
}: {
  supplier: Supplier | null;
  disabled: boolean;
  onSave: (supplierId: string | null, input: EducationSupplierInput) => Promise<boolean>;
}) {
  const [values, setValues] = useState<EducationSupplierInput>({
    name: supplier?.name ?? "",
    contactPerson: supplier?.contact_person ?? "",
    phone: supplier?.phone ?? "",
    email: supplier?.email ?? "",
    category: supplier?.category ?? "",
    country: supplier?.country ?? "",
    paymentTerms: supplier?.payment_terms ?? "",
    address: supplier?.address ?? "",
  });
  const [saving, setSaving] = useState(false);

  function change(field: keyof EducationSupplierInput, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const saved = await onSave(supplier?.id ?? null, values);
    setSaving(false);
    if (saved && !supplier) setValues({
      name: "", contactPerson: "", phone: "", email: "",
      category: "", country: "", paymentTerms: "", address: "",
    });
  }

  return <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
    <label className={labelClass}>Supplier name
      <input className={inputClass} value={values.name} onChange={(event) => change("name", event.target.value)} maxLength={200} required />
    </label>
    <label className={labelClass}>Contact person
      <input className={inputClass} value={values.contactPerson} onChange={(event) => change("contactPerson", event.target.value)} maxLength={200} />
    </label>
    <label className={labelClass}>Phone
      <input className={inputClass} value={values.phone} onChange={(event) => change("phone", event.target.value)} maxLength={80} />
    </label>
    <label className={labelClass}>Email
      <input className={inputClass} type="email" value={values.email} onChange={(event) => change("email", event.target.value)} maxLength={254} />
    </label>
    <label className={labelClass}>Category
      <input className={inputClass} value={values.category} onChange={(event) => change("category", event.target.value)} maxLength={120} />
    </label>
    <label className={labelClass}>Country
      <input className={inputClass} value={values.country} onChange={(event) => change("country", event.target.value)} maxLength={120} />
    </label>
    <label className={labelClass}>Payment terms
      <input className={inputClass} value={values.paymentTerms} onChange={(event) => change("paymentTerms", event.target.value)} maxLength={120} placeholder="e.g. 30 days" />
    </label>
    <label className={labelClass}>Address
      <input className={inputClass} value={values.address} onChange={(event) => change("address", event.target.value)} maxLength={1000} />
    </label>
    <div className="sm:col-span-2">
      <button className={primaryButtonClass} disabled={disabled || saving}>
        {saving ? "Saving supplier..." : supplier ? "Save supplier details" : "Add supplier"}
      </button>
    </div>
  </form>;
}

export function ProcurementWorkspace(props: ProcurementWorkspaceProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const [requestLines, setRequestLines] = useState<RequestLineDraft[]>([emptyRequestLine()]);
  const [selectedCampusId, setSelectedCampusId] = useState(props.campuses[0]?.id ?? "");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [selectedPurchaseId, setSelectedPurchaseId] = useState("");
  const [invoiceQuantities, setInvoiceQuantities] = useState<Record<string, string>>({});
  const [invoicePrices, setInvoicePrices] = useState<Record<string, string>>({});
  const [invoiceTax, setInvoiceTax] = useState("0");
  const [invoiceDiscount, setInvoiceDiscount] = useState("0");
  const [invoiceShipping, setInvoiceShipping] = useState("0");

  const supplierById = useMemo(() => new Map(props.suppliers.map((supplier) => [supplier.id, supplier])), [props.suppliers]);
  const productById = useMemo(() => new Map(props.products.map((product) => [product.id, product])), [props.products]);
  const requestItemsById = useMemo(() => {
    const map = new Map<string, RequestItem[]>();
    for (const item of props.requestItems) map.set(item.request_id, [...(map.get(item.request_id) ?? []), item]);
    return map;
  }, [props.requestItems]);
  const purchaseItemsById = useMemo(() => {
    const map = new Map<string, PurchaseItem[]>();
    for (const item of props.purchaseItems) map.set(item.purchase_id, [...(map.get(item.purchase_id) ?? []), item]);
    return map;
  }, [props.purchaseItems]);
  const invoiceItemsById = useMemo(() => {
    const map = new Map<string, InvoiceItem[]>();
    for (const item of props.invoiceItems) map.set(item.invoice_id, [...(map.get(item.invoice_id) ?? []), item]);
    return map;
  }, [props.invoiceItems]);
  const paymentsByInvoiceId = useMemo(() => {
    const map = new Map<string, InvoicePayment[]>();
    for (const payment of props.invoicePayments) map.set(payment.invoice_id, [...(map.get(payment.invoice_id) ?? []), payment]);
    return map;
  }, [props.invoicePayments]);
  const invoiceStatusById = useMemo(() => new Map(props.invoices.map((invoice) => [invoice.id, invoice.status])), [props.invoices]);
  const invoicedQuantityByPurchaseItem = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of props.invoiceItems) {
      const status = invoiceStatusById.get(item.invoice_id);
      if (status === "rejected" || status === "voided") continue;
      map.set(item.purchase_item_id, (map.get(item.purchase_item_id) ?? 0) + item.quantity);
    }
    return map;
  }, [props.invoiceItems, invoiceStatusById]);
  const selectedPurchase = props.purchases.find((purchase) => purchase.id === selectedPurchaseId) ?? null;
  const selectedPurchaseItems = selectedPurchase ? purchaseItemsById.get(selectedPurchase.id) ?? [] : [];
  const invoiceSubtotal = selectedPurchaseItems.reduce((sum, item) => {
    const quantity = Number(invoiceQuantities[item.id] ?? "0");
    const price = Number(invoicePrices[item.id] ?? String(item.unit_price));
    return sum + (Number.isFinite(quantity) && Number.isFinite(price)
      ? Math.round(quantity * price * 100) / 100
      : 0);
  }, 0);
  const invoiceTotal = Math.round((invoiceSubtotal
    + (Number(invoiceTax) || 0)
    + (Number(invoiceShipping) || 0)
    - (Number(invoiceDiscount) || 0)) * 100) / 100;
  async function execute(
    action: () => Promise<ProcurementActionResult>,
    successMessage: string,
  ): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await action();
      if (!result.ok) {
        setFeedback({ message: result.error, error: true });
        return false;
      }
      setFeedback({ message: successMessage, error: false });
      router.refresh();
      return true;
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "The action could not be completed.",
        error: true,
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const ok = await execute(() => createEducationProcurementRequest({
      branchId: selectedCampusId,
      supplierId: selectedSupplierId,
      title: String(formData.get("title") ?? ""),
      justification: String(formData.get("justification") ?? ""),
      neededBy: String(formData.get("neededBy") ?? "") || null,
      items: requestLines.map((line) => ({
        productId: line.productId,
        description: line.description,
        quantity: Number(line.quantity),
        unit: line.unit,
        estimatedUnitPrice: Number(line.estimatedUnitPrice),
      })),
    }), "Procurement request saved as a draft.");
    if (ok) {
      setRequestLines([emptyRequestLine()]);
      setSelectedSupplierId("");
      form.reset();
    }
  }

  function updateRequestLine(index: number, patch: Partial<RequestLineDraft>) {
    setRequestLines((current) => current.map((line, lineIndex) => lineIndex === index
      ? { ...line, ...patch }
      : line));
  }

  function changeRequestProduct(index: number, productId: string) {
    const product = productById.get(productId);
    updateRequestLine(index, {
      productId,
      description: product?.name ?? "",
      unit: product?.unit ?? "pcs",
      estimatedUnitPrice: product?.cost_price === null || product?.cost_price === undefined
        ? "0"
        : String(product.cost_price),
    });
  }

  async function handleReceive(event: FormEvent<HTMLFormElement>, purchase: Purchase, items: PurchaseItem[]) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const lines = items.flatMap((item) => {
      const quantity = Number(formData.get(`quantity-${item.id}`) ?? 0);
      return quantity > 0 ? [{
        purchaseItemId: item.id,
        quantity,
        notes: String(formData.get(`line-note-${item.id}`) ?? ""),
      }] : [];
    });
    if (!lines.length) {
      setFeedback({ message: "Enter a received quantity for at least one purchase line.", error: true });
      return;
    }
    await execute(() => receiveEducationProcurementGoods({
      purchaseId: purchase.id,
      deliveryReference: String(formData.get("deliveryReference") ?? ""),
      notes: String(formData.get("receiptNotes") ?? ""),
      items: lines,
    }), "Goods receipt recorded and stock updated.");
  }

  async function handleInvoiceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!selectedPurchase) {
      setFeedback({ message: "Select an education purchase order first.", error: true });
      return;
    }
    const formData = new FormData(form);
    const items = selectedPurchaseItems.flatMap((item) => {
      const quantity = Number(invoiceQuantities[item.id] ?? "0");
      if (quantity <= 0) return [];
      return [{
        purchaseItemId: item.id,
        quantity,
        unitPrice: Number(invoicePrices[item.id] ?? item.unit_price),
      }];
    });
    const ok = await execute(() => recordEducationSupplierInvoice({
      purchaseId: selectedPurchase.id,
      invoiceNumber: String(formData.get("invoiceNumber") ?? ""),
      invoiceDate: String(formData.get("invoiceDate") ?? ""),
      dueDate: String(formData.get("dueDate") ?? "") || null,
      taxAmount: Number(invoiceTax),
      discountAmount: Number(invoiceDiscount),
      shippingAmount: Number(invoiceShipping),
      total: invoiceTotal,
      notes: String(formData.get("invoiceNotes") ?? ""),
      items,
    }), "Supplier invoice recorded and sent for matching review.");
    if (ok) {
      setSelectedPurchaseId("");
      setInvoiceQuantities({});
      setInvoicePrices({});
      form.reset();
    }
  }

  async function handlePayInvoice(event: FormEvent<HTMLFormElement>, invoiceId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const bankAccountId = String(formData.get("bankAccountId") ?? "");
    const amount = Number(formData.get("amount") ?? 0);
    if (!globalThis.crypto?.randomUUID) {
      setFeedback({ message: "This browser cannot create a secure payment request key. Update the browser and retry.", error: true });
      return;
    }
    const storageKey = `education-procurement-payment:${invoiceId}:${bankAccountId}:${amount.toFixed(2)}`;
    let requestKey: string;
    try {
      requestKey = localStorage.getItem(storageKey) ?? globalThis.crypto.randomUUID();
      localStorage.setItem(storageKey, requestKey);
    } catch {
      setFeedback({ message: "Browser storage is unavailable, so payment retry protection cannot be guaranteed.", error: true });
      return;
    }
    const ok = await execute(() => payEducationSupplierInvoice(
      invoiceId,
      bankAccountId,
      amount,
      requestKey,
    ), "Supplier payment recorded against the invoice and shared payable balance.");
    if (ok) {
      localStorage.removeItem(storageKey);
      form.reset();
    }
  }

  async function saveSupplier(supplierId: string | null, input: EducationSupplierInput): Promise<boolean> {
    return execute(() => saveEducationSupplier(supplierId, input), supplierId ? "Supplier profile updated." : "Supplier added to the shared supplier directory.");
  }

  async function changeSupplierStatus(supplierId: string, status: SupplierStatus) {
    await execute(() => setEducationSupplierStatus(supplierId, status), "Supplier status updated.");
  }

  const activeSuppliers = props.suppliers.filter((supplier) => supplier.status === "active");

  return <main className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">Think Education · Campus Operations</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">Procurement &amp; Suppliers</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Request supplies by campus, approve into shared purchase orders, receive stock, and reconcile supplier invoices and payments.
        </p>
      </div>
      <a href="/education/approvals" className={secondaryButtonClass}>Open Approvals &amp; Attention</a>
    </header>

    {feedback && <p role={feedback.error ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${feedback.error
      ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
      : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"}`}>
      {feedback.message}
    </p>}

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Procurement overview">
      <Metric label="Requisitions awaiting approval" value={props.permissions.canViewRequests || props.permissions.canViewReports ? props.reportStats.pendingRequisitions.toLocaleString() : "—"} />
      <Metric label="Approved purchase orders" value={props.permissions.canViewPurchaseOrders || props.permissions.canViewReports ? props.reportStats.purchaseOrders.toLocaleString() : "—"} />
      <Metric label="Open supplier invoices" value={props.permissions.canViewInvoices || props.permissions.canCreateInvoices || props.permissions.canViewReports ? props.reportStats.openInvoices.toLocaleString() : "—"} />
      <Metric label="Invoice balance outstanding" value={props.permissions.canViewInvoices || props.permissions.canPayInvoices || props.permissions.canViewReports
        ? formatCurrency(props.reportStats.outstandingInvoiceBalance, props.currency)
        : "—"} />
    </section>

    <nav className="flex flex-wrap gap-2" aria-label="Procurement sections">
      {[
        (props.permissions.canViewRequests || props.permissions.canCreateRequests || props.permissions.canSubmitRequests) && ["requests", "Requisitions"],
        (props.permissions.canViewPurchaseOrders || props.permissions.canReceiveGoods) && ["purchase-orders", "Purchase orders"],
        (props.permissions.canViewReceipts || props.permissions.canReceiveGoods) && ["receipts", "Goods receipts"],
        (props.permissions.canViewInvoices || props.permissions.canCreateInvoices || props.permissions.canPayInvoices) && ["invoices", "Supplier invoices"],
        (props.permissions.canViewSuppliers || props.permissions.canCreateSuppliers || props.permissions.canEditSuppliers) && ["suppliers", "Supplier directory"],
        props.permissions.canViewReports && ["reports", "Reports"],
      ].filter((item): item is [string, string] => Array.isArray(item)).map(([id, label]) =>
        <a key={id} href={`#${id}`} className={secondaryButtonClass}>{label}</a>
      )}
    </nav>

    {(props.permissions.canViewRequests || props.permissions.canCreateRequests || props.permissions.canSubmitRequests) && <section className={cardClass}>
      <SectionHeading id="requests" title="Campus requisitions" description="Draft a campus request using shared organization suppliers and purchasable inventory products." />
      {props.permissions.canCreateRequests && <details className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900 dark:text-slate-100">Create requisition</summary>
        <form onSubmit={handleRequestSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className={labelClass}>Campus
              <select className={inputClass} value={selectedCampusId} onChange={(event) => setSelectedCampusId(event.target.value)} required>
                <option value="">Select a campus</option>
                {props.campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
              </select>
            </label>
            <label className={labelClass}>Supplier
              <select className={inputClass} value={selectedSupplierId} onChange={(event) => setSelectedSupplierId(event.target.value)} required>
                <option value="">Select a supplier</option>
                {activeSuppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
            </label>
            <label className={labelClass}>Request title
              <input className={inputClass} name="title" maxLength={160} required />
            </label>
            <label className={labelClass}>Needed by
              <input className={inputClass} name="neededBy" type="date" />
            </label>
          </div>
          <label className={labelClass}>Justification
            <textarea className={inputClass} name="justification" rows={3} maxLength={2000} required />
          </label>
          <div className="space-y-3">
            {requestLines.map((line, index) => <div key={index} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 xl:grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto] dark:border-slate-700">
              <label className={labelClass}>Product
                <select className={inputClass} value={line.productId} onChange={(event) => changeRequestProduct(index, event.target.value)} required>
                  <option value="">Select product</option>
                  {props.products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku}</option>)}
                </select>
              </label>
              <label className={labelClass}>Description
                <input className={inputClass} value={line.description} onChange={(event) => updateRequestLine(index, { description: event.target.value })} maxLength={240} required />
              </label>
              <label className={labelClass}>Quantity
                <input className={inputClass} type="number" min="0.001" step="0.001" value={line.quantity} onChange={(event) => updateRequestLine(index, { quantity: event.target.value })} required />
              </label>
              <label className={labelClass}>Unit
                <input className={inputClass} value={line.unit} onChange={(event) => updateRequestLine(index, { unit: event.target.value })} maxLength={32} required />
              </label>
              <label className={labelClass}>Est. unit price
                <input className={inputClass} type="number" min="0" step="0.01" value={line.estimatedUnitPrice} onChange={(event) => updateRequestLine(index, { estimatedUnitPrice: event.target.value })} required />
              </label>
              <button type="button" className={`${secondaryButtonClass} self-end`} disabled={requestLines.length === 1} onClick={() => setRequestLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}>Remove</button>
            </div>)}
            <button type="button" className={secondaryButtonClass} onClick={() => setRequestLines((current) => [...current, emptyRequestLine()])}>Add line</button>
          </div>
          <button type="submit" className={primaryButtonClass} disabled={busy || !props.campuses.length || !activeSuppliers.length || !props.products.length}>
            {busy ? "Saving requisition..." : "Save draft"}
          </button>
          {!props.products.length && <p className="text-sm text-amber-700 dark:text-amber-300">No active purchasable products are available for the campuses in your access scope.</p>}
        </form>
      </details>}
      {(props.permissions.canViewRequests || props.permissions.canCreateRequests || props.permissions.canSubmitRequests) && <div className="mt-4 space-y-3">
        {props.requests.length ? props.requests.map((request) => <article key={request.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-950 dark:text-white">REQ-{request.request_number} · {request.title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {props.campusNameById[request.branch_id] ?? "Campus"} · {supplierById.get(request.supplier_id)?.name ?? "Supplier"} · Needed by {request.needed_by ?? "Not specified"}
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{request.justification}</p>
            </div>
            <StatusBadge>{request.status.replaceAll("_", " ")}</StatusBadge>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
            {(requestItemsById.get(request.id) ?? []).map((item) => <li key={item.id}>
              {item.description} · {item.quantity} {item.unit} · {formatCurrency(item.quantity * item.estimated_unit_price, props.currency)}
            </li>)}
          </ul>
          {request.review_note && <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">Review note: {request.review_note}</p>}
          {request.status === "draft" && request.requested_by === props.currentUserId
            && props.permissions.canSubmitRequests && <button type="button" className={`${primaryButtonClass} mt-3`} disabled={busy} onClick={() => void execute(
            () => submitEducationProcurementRequest(request.id),
            "Requisition submitted to the campus approval queue.",
          )}>{busy ? "Submitting..." : "Submit for approval"}</button>}
          {request.status === "pending_approval" && props.permissions.canApproveRequests && <a className="mt-3 inline-block text-sm font-semibold text-blue-700 underline dark:text-blue-400" href="/education/approvals">Review in Approvals &amp; Attention</a>}
        </article>) : <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">No requisitions are available in your campus scope.</p>}
      </div>}
    </section>}

    {(props.permissions.canViewPurchaseOrders || props.permissions.canReceiveGoods || props.permissions.canCreateInvoices) && <section className={cardClass}>
      <SectionHeading id="purchase-orders" title="Approved purchase orders" description="These are canonical ERP purchase orders created from approved Education requisitions." />
      <div className="mt-4 space-y-3">
        {props.purchases.length ? props.purchases.map((purchase) => {
          const items = purchaseItemsById.get(purchase.id) ?? [];
          const remaining = items.reduce((sum, item) => sum + Math.max(0, item.quantity - item.quantity_received), 0);
          return <article key={purchase.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-950 dark:text-white">PO-{purchase.purchase_number} · {supplierById.get(purchase.supplier_id)?.name ?? "Supplier"}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {props.campusNameById[purchase.location_id] ?? "Campus"} · {purchase.purchase_date} · Total {formatCurrency(purchase.total, props.currency)} · Paid {formatCurrency(purchase.paid_amount, props.currency)}
                </p>
              </div>
              <StatusBadge>{purchase.status.replaceAll("_", " ")}</StatusBadge>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              {items.map((item) => <li key={item.id}>
                {productById.get(item.product_id)?.name ?? "Product"} · {item.quantity_received}/{item.quantity} {item.unit} received · {formatCurrency(item.line_total, props.currency)}
              </li>)}
            </ul>
            {props.permissions.canReceiveGoods && remaining > 0 && <details className="mt-4 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800 dark:text-slate-200">Record goods receipt</summary>
              <form className="mt-3 space-y-3" onSubmit={(event) => void handleReceive(event, purchase, items)}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={labelClass}>Delivery reference
                    <input className={inputClass} name="deliveryReference" maxLength={120} />
                  </label>
                  <label className={labelClass}>Receipt notes
                    <input className={inputClass} name="receiptNotes" maxLength={2000} />
                  </label>
                </div>
                <div className="space-y-2">
                  {items.filter((item) => item.quantity > item.quantity_received).map((item) => <div key={item.id} className="grid items-end gap-2 sm:grid-cols-[1fr_180px]">
                    <p className="text-sm text-slate-700 dark:text-slate-300">{productById.get(item.product_id)?.name ?? "Product"} · Remaining {item.quantity - item.quantity_received} {item.unit}</p>
                    <label className={labelClass}>Quantity received
                      <input className={inputClass} name={`quantity-${item.id}`} type="number" min="0" max={item.quantity - item.quantity_received} step="0.001" defaultValue="0" />
                    </label>
                  </div>)}
                </div>
                <button className={primaryButtonClass} disabled={busy}>{busy ? "Recording receipt..." : "Record receipt"}</button>
              </form>
            </details>}
          </article>;
        }) : <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Approved Education purchase orders will appear here.</p>}
      </div>
    </section>}

    {(props.permissions.canViewReceipts || props.permissions.canReceiveGoods) && <section className={cardClass}>
      <SectionHeading id="receipts" title="Goods receipts" description="Each receipt updates the shared purchase line quantities and inventory stock transactionally." />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <tr><th className="py-2 pr-3">Receipt</th><th className="py-2 pr-3">Purchase order</th><th className="py-2 pr-3">Campus</th><th className="py-2 pr-3">Delivery ref.</th><th className="py-2">Received</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {props.receipts.map((receipt) => <tr key={receipt.id}>
              <td className="py-3 pr-3 font-medium text-slate-900 dark:text-slate-100">GR-{receipt.receipt_number}</td>
              <td className="py-3 pr-3 text-slate-700 dark:text-slate-300">PO-{props.purchases.find((purchase) => purchase.id === receipt.purchase_id)?.purchase_number ?? "—"}</td>
              <td className="py-3 pr-3 text-slate-700 dark:text-slate-300">{props.campusNameById[receipt.branch_id] ?? "Campus"}</td>
              <td className="py-3 pr-3 text-slate-700 dark:text-slate-300">{receipt.delivery_reference ?? "—"}</td>
              <td className="py-3 text-slate-700 dark:text-slate-300">{new Date(receipt.received_at).toLocaleDateString()}</td>
            </tr>)}
            {!props.receipts.length && <tr><td colSpan={5} className="py-4 text-slate-500 dark:text-slate-400">No receipts have been recorded.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>}

    {(props.permissions.canViewInvoices || props.permissions.canCreateInvoices || props.permissions.canPayInvoices) && <section className={cardClass}>
      <SectionHeading id="invoices" title="Supplier invoices &amp; payments" description="Invoices are matched against received PO lines. Approved invoice payments update the shared payable balance and accounting journal." />
      {props.permissions.canCreateInvoices && <details className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900 dark:text-slate-100">Record supplier invoice</summary>
        <form onSubmit={handleInvoiceSubmit} className="mt-4 space-y-4">
          <label className={labelClass}>Education purchase order
            <select className={inputClass} value={selectedPurchaseId} onChange={(event) => {
              const nextPurchaseId = event.target.value;
              setSelectedPurchaseId(nextPurchaseId);
              const nextItems = purchaseItemsById.get(nextPurchaseId) ?? [];
              setInvoiceQuantities(Object.fromEntries(nextItems.map((item) => [item.id, "0"])));
              setInvoicePrices(Object.fromEntries(nextItems.map((item) => [item.id, String(item.unit_price)])));
            }} required>
              <option value="">Select purchase order</option>
              {props.purchases.filter((purchase) => purchase.status !== "cancelled").map((purchase) =>
                <option key={purchase.id} value={purchase.id}>PO-{purchase.purchase_number} · {supplierById.get(purchase.supplier_id)?.name ?? "Supplier"} · {formatCurrency(purchase.total, props.currency)}</option>
              )}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className={labelClass}>Supplier invoice number
              <input className={inputClass} name="invoiceNumber" maxLength={120} required />
            </label>
            <label className={labelClass}>Invoice date
              <input className={inputClass} name="invoiceDate" type="date" required />
            </label>
            <label className={labelClass}>Due date
              <input className={inputClass} name="dueDate" type="date" />
            </label>
            <label className={labelClass}>Tax
              <input className={inputClass} type="number" min="0" step="0.01" value={invoiceTax} onChange={(event) => setInvoiceTax(event.target.value)} />
            </label>
            <label className={labelClass}>Discount
              <input className={inputClass} type="number" min="0" step="0.01" value={invoiceDiscount} onChange={(event) => setInvoiceDiscount(event.target.value)} />
            </label>
            <label className={labelClass}>Shipping
              <input className={inputClass} type="number" min="0" step="0.01" value={invoiceShipping} onChange={(event) => setInvoiceShipping(event.target.value)} />
            </label>
          </div>
          {selectedPurchaseItems.length > 0 && <div className="space-y-2">
            {selectedPurchaseItems.map((item) => {
              const quantityAvailableToInvoice = Math.max(
                0,
                item.quantity_received - (invoicedQuantityByPurchaseItem.get(item.id) ?? 0),
              );
              return <div key={item.id} className="grid items-end gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_160px_180px] dark:border-slate-700">
                <p className="text-sm text-slate-800 dark:text-slate-200">{productById.get(item.product_id)?.name ?? "Product"} · Received {item.quantity_received}/{item.quantity} · Available to invoice {quantityAvailableToInvoice}</p>
                <label className={labelClass}>Invoice quantity
                  <input className={inputClass} type="number" min="0" max={quantityAvailableToInvoice} step="0.001" value={invoiceQuantities[item.id] ?? "0"} onChange={(event) => setInvoiceQuantities((current) => ({ ...current, [item.id]: event.target.value }))} />
                </label>
                <label className={labelClass}>Unit price
                  <input className={inputClass} type="number" min="0" step="0.01" value={invoicePrices[item.id] ?? String(item.unit_price)} onChange={(event) => setInvoicePrices((current) => ({ ...current, [item.id]: event.target.value }))} />
                </label>
              </div>;
            })}
          </div>}
          <label className={labelClass}>Invoice notes
            <textarea className={inputClass} name="invoiceNotes" rows={2} maxLength={2000} />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Calculated invoice total: {formatCurrency(invoiceTotal, props.currency)}</p>
            <button className={primaryButtonClass} disabled={busy || !selectedPurchase || invoiceTotal <= 0}>{busy ? "Recording invoice..." : "Record invoice"}</button>
          </div>
        </form>
      </details>}
      <div className="mt-4 space-y-3">
        {props.invoices.map((invoice) => {
          const payments = paymentsByInvoiceId.get(invoice.id) ?? [];
          const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
          const purchase = props.purchases.find((row) => row.id === invoice.purchase_id);
          const purchaseBalance = purchase ? Math.max(0, purchase.total - purchase.paid_amount) : 0;
          const paymentMax = Math.min(Math.max(0, invoice.total - paid), purchaseBalance);
          return <article key={invoice.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-950 dark:text-white">Invoice {invoice.invoice_number} · {supplierById.get(invoice.supplier_id)?.name ?? "Supplier"}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  PO-{purchase?.purchase_number ?? "—"} · {props.campusNameById[invoice.branch_id] ?? "Campus"} · Dated {invoice.invoice_date} · Due {invoice.due_date ?? "Not specified"}
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">Total {formatCurrency(invoice.total, props.currency)} · Paid {formatCurrency(paid, props.currency)} · Balance {formatCurrency(Math.max(0, invoice.total - paid), props.currency)}</p>
              </div>
              <div className="flex flex-wrap gap-2"><StatusBadge>{invoice.status.replaceAll("_", " ")}</StatusBadge><StatusBadge>Match: {invoice.match_status.replaceAll("_", " ")}</StatusBadge></div>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              {(invoiceItemsById.get(invoice.id) ?? []).map((item) => <li key={item.id}>
                {productById.get(item.product_id)?.name ?? "Product"} · {item.quantity} × {formatCurrency(item.unit_price, props.currency)} = {formatCurrency(item.line_total, props.currency)}
              </li>)}
            </ul>
            {invoice.status === "disputed" && <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Matching exception: this invoice needs correction before it can be approved or paid.
            </p>}
            {props.permissions.canPayInvoices && invoice.status === "disputed" && <button type="button" className={`${secondaryButtonClass} mt-3`} disabled={busy} onClick={() => {
              const note = window.prompt("Explain why this invoice must be corrected. It will be voided so the same supplier invoice number can be re-entered.");
              if (note?.trim()) void execute(
                () => voidDisputedEducationSupplierInvoice(invoice.id, note),
                "Disputed invoice voided. Re-enter the corrected invoice using the same supplier invoice number.",
              );
            }}>Void for correction</button>}
            {props.permissions.canApproveInvoices && invoice.recorded_by !== props.currentUserId && invoice.status === "pending_review" && <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className={primaryButtonClass} disabled={busy} onClick={() => void execute(
                () => reviewEducationSupplierInvoice(invoice.id, "approved", ""),
                "Supplier invoice approved.",
              )}>{busy ? "Saving..." : "Approve invoice"}</button>
              <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => {
                const note = window.prompt("Reason for rejecting this supplier invoice:");
                if (note?.trim()) void execute(
                  () => reviewEducationSupplierInvoice(invoice.id, "rejected", note),
                  "Supplier invoice rejected.",
                );
              }}>Reject invoice</button>
            </div>}
            {props.permissions.canPayInvoices && ["approved", "partially_paid"].includes(invoice.status) && <form className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_220px_auto]" onSubmit={(event) => void handlePayInvoice(event, invoice.id)}>
              <label className={labelClass}>Payment amount
                <input className={inputClass} name="amount" type="number" min="0.01" max={paymentMax} step="0.01" required />
              </label>
              <label className={labelClass}>Pay from account
                <select className={inputClass} name="bankAccountId" required>
                  <option value="">Select bank account</option>
                  {props.bankAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}{account.account_number ? ` · ${account.account_number}` : ""}</option>)}
                </select>
              </label>
              <button className={primaryButtonClass} disabled={busy || !props.bankAccounts.length || paymentMax <= 0}>{busy ? "Recording payment..." : "Record payment"}</button>
              {!props.bankAccounts.length && <p className="text-sm text-amber-700 dark:text-amber-300">Configure a bank account before recording payments.</p>}
            </form>}
          </article>;
        })}
        {!props.invoices.length && <p className="text-sm text-slate-600 dark:text-slate-400">No supplier invoices have been recorded.</p>}
      </div>
    </section>}

    {(props.permissions.canViewSuppliers || props.permissions.canCreateSuppliers || props.permissions.canEditSuppliers) && <section className={cardClass}>
      <SectionHeading id="suppliers" title="Shared supplier directory" description="These are the existing organization suppliers used by Purchases and other ERP workflows; Education does not create a duplicate supplier ledger." />
      {props.permissions.canCreateSuppliers && <details className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
        <summary className="cursor-pointer font-semibold text-slate-900 dark:text-slate-100">Add supplier</summary>
        <div className="mt-4"><SupplierEditor supplier={null} disabled={busy} onSave={saveSupplier} /></div>
      </details>}
      {(props.permissions.canViewSuppliers || props.permissions.canEditSuppliers) && <div className="mt-4 space-y-3">
        {props.suppliers.map((supplier) => <article key={supplier.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-950 dark:text-white">{supplier.name}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {supplier.contact_person ?? "No contact"} · {supplier.phone ?? "No phone"} · {supplier.email ?? "No email"}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {supplier.category ?? "Uncategorized"} · {supplier.country ?? "Country not set"} · {supplier.payment_terms ?? "Terms not set"}
              </p>
            </div>
            <label className={labelClass}>Status
              <select className="mt-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                value={supplier.status}
                disabled={!props.permissions.canEditSuppliers || busy}
                onChange={(event) => void changeSupplierStatus(supplier.id, event.target.value as SupplierStatus)}>
                <option value="active">Active</option><option value="inactive">Inactive</option><option value="blacklisted">Blacklisted</option>
              </select>
            </label>
          </div>
          {props.permissions.canEditSuppliers && <details className="mt-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">Edit supplier details</summary>
            <div className="mt-3"><SupplierEditor key={supplier.id} supplier={supplier} disabled={busy} onSave={saveSupplier} /></div>
          </details>}
        </article>)}
        {!props.suppliers.length && <p className="text-sm text-slate-600 dark:text-slate-400">No suppliers are available in this organization.</p>}
      </div>}
    </section>}

    {props.permissions.canViewReports && <section id="reports" className={`${cardClass} scroll-mt-24`}>
      <SectionHeading id="reports-heading" title="Procurement summary" description="Campus requisition and invoice exposure, calculated from the shared purchase orders and invoice allocations." />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Requisitions" value={props.reportStats.requisitions.toLocaleString()} />
        <Metric label="Goods receipts" value={props.reportStats.goodsReceipts.toLocaleString()} />
        <Metric label="Supplier invoices" value={props.reportStats.supplierInvoices.toLocaleString()} />
      </div>
    </section>}
  </main>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-950 dark:text-white">{value}</p>
  </div>;
}
