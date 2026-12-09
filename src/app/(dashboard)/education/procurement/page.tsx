import { redirect } from "next/navigation";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ProcurementWorkspace } from "./workspace";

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
  status: "active" | "inactive" | "blacklisted";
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
type ProcurementReportStats = {
  requisitions: number;
  pendingRequisitions: number;
  purchaseOrders: number;
  goodsReceipts: number;
  supplierInvoices: number;
  openInvoices: number;
  outstandingInvoiceBalance: number;
};

function dataOrThrow<T>(result: { data: T | null; error: { message: string } | null }, label: string): T {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  if (result.data === null) throw new Error(`${label}: no data returned.`);
  return result.data;
}

async function loadPurchasableProducts(orgId: string, branchIds: string[]): Promise<Product[]> {
  if (!branchIds.length) return [];
  const admin = createAdminClient();
  const products: Product[] = [];
  for (let from = 0; ; from += 500) {
    const result = await admin.from("products")
      .select("id, name, sku, unit, cost_price")
      .eq("org_id", orgId)
      .eq("is_active", true)
      .eq("status", "active")
      .eq("allow_purchase", true)
      .or(`location_id.is.null,location_id.in.(${branchIds.join(",")})`)
      .order("name")
      .range(from, from + 499);
    const page = dataOrThrow(result, "Could not load purchasable products");
    products.push(...page);
    if (page.length < 500) return products;
  }
}

export default async function EducationProcurementPage() {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  const branchIds = campuses.map((campus) => campus.id);
  const permissionRows = await Promise.all([
    ["requests", "view"],
    ["requests", "create"],
    ["requests", "edit"],
    ["approvals", "approve"],
    ["purchase_orders", "view"],
    ["goods_receipts", "view"],
    ["goods_receipts", "create"],
    ["invoices", "view"],
    ["invoices", "create"],
    ["invoices", "edit"],
    ["invoices", "approve"],
    ["suppliers", "view"],
    ["suppliers", "create"],
    ["suppliers", "edit"],
    ["reports", "view"],
  ].map(([tab, action]) =>
    canTabPermission("education_procurement", "procurement", tab, action as "view" | "create" | "edit" | "approve")
  ));
  const [
    canViewRequests, canCreateRequests, canSubmitRequests, canApproveRequests,
    canViewPurchaseOrders, canViewReceipts, canReceiveGoods, canViewInvoices,
    canCreateInvoices, canPayInvoices, canApproveInvoices, canViewSuppliers,
    canCreateSuppliers, canEditSuppliers, canViewReports,
  ] = permissionRows;
  if (!canViewRequests && !canCreateRequests && !canSubmitRequests && !canApproveRequests
    && !canViewPurchaseOrders && !canViewReceipts && !canReceiveGoods
    && !canViewInvoices && !canCreateInvoices && !canPayInvoices && !canApproveInvoices
    && !canViewSuppliers && !canCreateSuppliers && !canEditSuppliers && !canViewReports) {
    redirect("/dashboard?accessDenied=think-education.procurement");
  }

  const supabase = await createClient();
  const [
    requestsResult, requestItemsResult, receiptsResult, invoicesResult,
    invoiceItemsResult, invoicePaymentsResult, suppliersResult, bankAccountsResult,
    products,
  ] = await Promise.all([
    branchIds.length
      ? supabase.from("education_procurement_requests")
        .select("id, branch_id, request_number, supplier_id, title, justification, needed_by, status, requested_by, review_note, purchase_id, created_at")
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .order("created_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.from("education_procurement_request_items")
        .select("id, request_id, product_id, description, quantity, unit, estimated_unit_price")
        .eq("org_id", context.orgId).limit(2000)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.from("education_procurement_goods_receipts")
        .select("id, branch_id, purchase_id, receipt_number, delivery_reference, notes, received_at")
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .order("received_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.from("education_procurement_supplier_invoices")
        .select("id, branch_id, purchase_id, supplier_id, invoice_number, invoice_date, due_date, subtotal, tax_amount, discount_amount, shipping_amount, total, status, match_status, recorded_by, notes, created_at")
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .order("created_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.from("education_procurement_supplier_invoice_items")
        .select("id, invoice_id, purchase_item_id, product_id, quantity, unit_price, line_total")
        .eq("org_id", context.orgId).limit(2000)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.from("education_procurement_supplier_invoice_payments")
        .select("id, invoice_id, amount, bank_account_id, bank_transaction_id, paid_at")
        .eq("org_id", context.orgId).limit(2000)
      : Promise.resolve({ data: [], error: null }),
    (canViewSuppliers || canViewRequests || canCreateRequests || canViewPurchaseOrders
      || canViewReceipts || canReceiveGoods || canViewInvoices || canCreateInvoices || canPayInvoices
      || canCreateSuppliers || canEditSuppliers)
      ? supabase.from("suppliers")
        .select("id, name, contact_person, phone, email, category, country, payment_terms, address, status")
        .eq("org_id", context.orgId).order("name").limit(1000)
      : Promise.resolve({ data: [], error: null }),
    canPayInvoices
      ? supabase.from("bank_accounts").select("id, name, account_type, account_number")
        .eq("org_id", context.orgId).order("name")
      : Promise.resolve({ data: [], error: null }),
    canCreateRequests
      ? loadPurchasableProducts(context.orgId, branchIds)
      : Promise.resolve([]),
  ]);
  const requests = dataOrThrow(requestsResult, "Could not load procurement requests") as Request[];
  const requestItems = dataOrThrow(requestItemsResult, "Could not load requisition lines") as RequestItem[];
  const receipts = dataOrThrow(receiptsResult, "Could not load goods receipts") as Receipt[];
  const invoices = dataOrThrow(invoicesResult, "Could not load supplier invoices") as Invoice[];
  const invoiceItems = dataOrThrow(invoiceItemsResult, "Could not load supplier invoice lines") as InvoiceItem[];
  const invoicePayments = dataOrThrow(invoicePaymentsResult, "Could not load invoice payments") as InvoicePayment[];
  const suppliers = dataOrThrow(suppliersResult, "Could not load suppliers") as Supplier[];
  const bankAccounts = dataOrThrow(bankAccountsResult, "Could not load bank accounts") as BankAccount[];
  const admin = createAdminClient();
  const canLoadEducationPurchaseIds = canViewPurchaseOrders || canReceiveGoods
    || canCreateInvoices || canViewReports;
  const educationPurchaseIdsResult = canLoadEducationPurchaseIds && branchIds.length
    ? await admin.from("education_procurement_requests").select("purchase_id")
      .eq("org_id", context.orgId).in("branch_id", branchIds).not("purchase_id", "is", null)
    : { data: [], error: null };
  const educationPurchaseRows = dataOrThrow(
    educationPurchaseIdsResult,
    "Could not load education purchase order references",
  ) as Array<{ purchase_id: string | null }>;
  const educationPurchaseIds = Array.from(new Set(
    educationPurchaseRows.flatMap((request) => request.purchase_id ? [request.purchase_id] : []),
  ));
  const canSeePurchaseDetails = canViewPurchaseOrders || canViewReceipts || canReceiveGoods
    || canCreateInvoices || canViewInvoices || canPayInvoices;
  const purchaseIds = Array.from(new Set([
    ...(canViewPurchaseOrders || canReceiveGoods || canCreateInvoices ? educationPurchaseIds : []),
    ...(canViewReceipts ? receipts.map((receipt) => receipt.purchase_id) : []),
    ...(canViewInvoices || canPayInvoices ? invoices.map((invoice) => invoice.purchase_id) : []),
  ]));
  const [purchasesResult, purchaseItemsResult] = purchaseIds.length
    ? await Promise.all([
      admin.from("purchases")
        .select("id, purchase_number, location_id, supplier_id, status, purchase_date, total, paid_amount")
        .eq("org_id", context.orgId).in("id", purchaseIds).in("location_id", branchIds),
      admin.from("purchase_items")
        .select("id, purchase_id, product_id, quantity, quantity_received, unit, unit_price, line_total")
        .eq("org_id", context.orgId).in("purchase_id", purchaseIds),
    ])
    : [
      { data: [], error: null },
      { data: [], error: null },
    ];
  const purchases = dataOrThrow(purchasesResult, "Could not load approved purchase orders") as Purchase[];
  const purchaseItems = dataOrThrow(purchaseItemsResult, "Could not load purchase order lines") as PurchaseItem[];
  const campusNameById = new Map(campuses.map((campus) => [campus.id, campus.name]));
  const canViewRequestWorkflow = canViewRequests || canCreateRequests || canSubmitRequests;
  const visibleRequests = canViewRequestWorkflow ? requests : [];
  const visibleRequestItems = canViewRequestWorkflow ? requestItems : [];
  const visibleReceipts = canViewReceipts || canReceiveGoods ? receipts : [];
  const visibleInvoices = canViewInvoices || canCreateInvoices || canPayInvoices ? invoices : [];
  const visibleInvoiceIds = new Set(visibleInvoices.map((invoice) => invoice.id));
  const visibleInvoiceItems = canViewInvoices || canCreateInvoices || canPayInvoices
    ? invoiceItems.filter((item) => visibleInvoiceIds.has(item.invoice_id))
    : [];
  const visibleInvoicePayments = canViewInvoices || canCreateInvoices || canPayInvoices
    ? invoicePayments.filter((payment) => visibleInvoiceIds.has(payment.invoice_id))
    : [];
  const visibleSuppliers = canViewSuppliers || canEditSuppliers
    ? suppliers
    : suppliers.map((supplier) => ({
      ...supplier,
      contact_person: null,
      phone: null,
      email: null,
      category: null,
      country: null,
      payment_terms: null,
      address: null,
    }));
  const paidByInvoiceId = new Map<string, number>();
  for (const payment of invoicePayments) {
    paidByInvoiceId.set(payment.invoice_id, (paidByInvoiceId.get(payment.invoice_id) ?? 0) + payment.amount);
  }
  const reportStats: ProcurementReportStats = {
    requisitions: requests.length,
    pendingRequisitions: requests.filter((request) => request.status === "pending_approval").length,
    purchaseOrders: canViewReports ? educationPurchaseIds.length : purchases.length,
    goodsReceipts: receipts.length,
    supplierInvoices: invoices.length,
    openInvoices: invoices.filter((invoice) => !["paid", "rejected", "voided"].includes(invoice.status)).length,
    outstandingInvoiceBalance: invoices.reduce((sum, invoice) => {
      if (["rejected", "voided"].includes(invoice.status)) return sum;
      return sum + Math.max(0, invoice.total - (paidByInvoiceId.get(invoice.id) ?? 0));
    }, 0),
  };
  const visibleReportStats: ProcurementReportStats = {
    requisitions: canViewReports || canViewRequests || canSubmitRequests ? reportStats.requisitions : 0,
    pendingRequisitions: canViewReports || canViewRequests ? reportStats.pendingRequisitions : 0,
    purchaseOrders: canViewReports || canViewPurchaseOrders ? reportStats.purchaseOrders : 0,
    goodsReceipts: canViewReports || canViewReceipts ? reportStats.goodsReceipts : 0,
    supplierInvoices: canViewReports || canViewInvoices || canCreateInvoices || canPayInvoices ? reportStats.supplierInvoices : 0,
    openInvoices: canViewReports || canViewInvoices || canCreateInvoices ? reportStats.openInvoices : 0,
    outstandingInvoiceBalance: canViewReports || canViewInvoices || canPayInvoices
      ? reportStats.outstandingInvoiceBalance
      : 0,
  };

  return <ProcurementWorkspace
    campuses={campuses.map((campus) => ({ id: campus.id, name: campus.name }))}
    suppliers={visibleSuppliers}
    products={canCreateRequests ? products : []}
    requests={visibleRequests}
    requestItems={visibleRequestItems}
    purchases={canSeePurchaseDetails ? purchases : []}
    purchaseItems={canSeePurchaseDetails ? purchaseItems : []}
    receipts={visibleReceipts}
    invoices={visibleInvoices}
    invoiceItems={visibleInvoiceItems}
    invoicePayments={visibleInvoicePayments}
    bankAccounts={canPayInvoices ? bankAccounts : []}
    campusNameById={Object.fromEntries(campusNameById)}
    currency={context.currency}
    reportStats={visibleReportStats}
    currentUserId={context.userId}
    permissions={{
      canViewRequests, canCreateRequests, canSubmitRequests, canApproveRequests, canViewPurchaseOrders,
      canViewReceipts, canReceiveGoods, canViewInvoices, canCreateInvoices, canPayInvoices,
      canApproveInvoices, canViewSuppliers, canCreateSuppliers, canEditSuppliers, canViewReports,
    }}
  />;
}
