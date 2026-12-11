import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, CreditCard, Receipt } from "lucide-react";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { getProductAppPath } from "@/lib/product-app-routes";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { cancelEducationFeePaymentPlan, createEducationFeePaymentPlan } from "../../actions";
import { FeePaymentDialog } from "../../students/[studentId]/fee-payment-dialog";

type SearchParams = Record<string, string | string[] | undefined>;
type PaymentPlan = Database["public"]["Tables"]["education_fee_payment_plans"]["Row"];
type PaymentPlanInstallment = Database["public"]["Tables"]["education_fee_payment_plan_installments"]["Row"];

function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

function paymentProgress(plan: PaymentPlan, balance: number) {
  return Math.min(plan.planned_amount, Math.max(0, Number((plan.planned_amount - balance).toFixed(2))));
}

export default async function EducationFeePaymentPlansPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  const [params, { campuses }, currencyConfig, canView, canCreate, canEdit] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "payments", "view"),
    canTabPermission("education_finance", "finance", "payments", "create"),
    canTabPermission("education_finance", "finance", "payments", "edit"),
  ]);
  if (!canView) redirect("/dashboard?accessDenied=think-education.payment-plans");
  const branchIds = campuses.map((campus) => campus.id);
  const supabase = await createClient();
  const [plansResult, chargesResult] = await Promise.all([
    branchIds.length
      ? supabase.from("education_fee_payment_plans")
        .select("*")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("created_at", { ascending: false })
        .limit(100)
      : Promise.resolve({ data: [], error: null }),
    branchIds.length
      ? supabase.rpc("education_get_open_fee_charge_balances", {
        p_org_id: context.orgId,
        p_branch_ids: branchIds,
        p_limit: 1000,
      })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (plansResult.error) throw new Error(`Could not load fee payment plans: ${plansResult.error.message}`);
  if (chargesResult.error) throw new Error(`Could not load open fee charges: ${chargesResult.error.message}`);

  const plans = (plansResult.data ?? []) as PaymentPlan[];
  const openCharges = chargesResult.data ?? [];
  const planIds = plans.map((plan) => plan.id);
  const chargeIds = [...new Set([
    ...plans.map((plan) => plan.charge_id),
    ...openCharges.map((charge) => charge.id),
  ])];
  const studentIds = [...new Set([
    ...plans.map((plan) => plan.student_id),
    ...openCharges.map((charge) => charge.student_id),
  ])];
  const [installmentsResult, chargeRowsResult, studentsResult] = await Promise.all([
    planIds.length
      ? supabase.from("education_fee_payment_plan_installments")
        .select("*")
        .eq("org_id", context.orgId)
        .in("plan_id", planIds)
        .order("installment_number")
      : Promise.resolve({ data: [] as PaymentPlanInstallment[], error: null }),
    chargeIds.length
      ? supabase.from("education_fee_charges")
        .select("id, description")
        .eq("org_id", context.orgId)
        .in("id", chargeIds)
      : Promise.resolve({ data: [], error: null }),
    studentIds.length
      ? supabase.from("education_students")
        .select("id, first_name, last_name, student_number")
        .eq("org_id", context.orgId)
        .in("id", studentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (installmentsResult.error) throw new Error(`Could not load payment plan installments: ${installmentsResult.error.message}`);
  if (chargeRowsResult.error) throw new Error(`Could not load fee charges for payment plans: ${chargeRowsResult.error.message}`);
  if (studentsResult.error) throw new Error(`Could not load students for payment plans: ${studentsResult.error.message}`);

  const installments = (installmentsResult.data ?? []) as PaymentPlanInstallment[];
  const installmentRows = new Map<string, PaymentPlanInstallment[]>();
  for (const installment of installments) {
    const rows = installmentRows.get(installment.plan_id) ?? [];
    rows.push(installment);
    installmentRows.set(installment.plan_id, rows);
  }
  const chargeNames = new Map((chargeRowsResult.data ?? []).map((charge) => [charge.id, charge.description]));
  const studentNames = new Map((studentsResult.data ?? []).map((student) => [
    student.id,
    `${student.first_name} ${student.last_name} · ${student.student_number}`,
  ]));
  const outstandingByCharge = new Map(openCharges.map((charge) => [charge.id, Number(charge.balance)]));
  const payableCharges = openCharges.filter((charge) => Number(charge.balance) > 0);
  const today = new Date().toISOString().slice(0, 10);
  const nextMonthStart = new Date();
  nextMonthStart.setUTCDate(1);
  nextMonthStart.setUTCMonth(nextMonthStart.getUTCMonth() + 1);
  const defaultFirstDueOn = nextMonthStart.toISOString().slice(0, 10);

  const error = getSingleParam(params, "error");
  const errorMessage = error === "invalid"
    ? "Check that the charge, installment count, interval, and first due date are valid."
    : error === "exists"
      ? "An active payment plan already exists for that fee charge."
      : error === "workflow"
        ? "Only active payment plans can be cancelled."
        : error === "not-found"
          ? "The selected fee charge or payment plan could not be found."
          : error === "accounting-mapping"
            ? "Configure the required campus account mappings before recording a payment."
            : error === "accounting-period"
              ? "The payment date is outside an open accounting period."
              : error === "payment"
                ? "The payment could not be applied to this fee balance."
                : error
                  ? "The payment plan could not be saved. Check your permissions and try again."
                  : "";

  return <main className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link href={getProductAppPath("think-education", "/finance/payments")} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900"><Receipt className="h-4 w-4" /> Fee Payments</Link>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Payment plans</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">Schedule an existing outstanding fee balance into monthly installments. Payments stay on the original charge and are applied to the earliest installments in this display; no duplicate charges or automatic debits are created.</p>
      </div>
    </header>

    {getSingleParam(params, "created") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Payment plan created. Record payments through Fee Payments as they are received.</p>}
    {getSingleParam(params, "cancelled") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Payment plan cancelled. The fee balance remains payable.</p>}
    {getSingleParam(params, "paid") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Payment recorded against the original fee charge; installment progress has been reconciled.</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{errorMessage}</p>}

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-xl bg-blue-50 p-2 text-blue-700"><CalendarClock className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-slate-900">Create a payment schedule</h2>
          <p className="text-sm text-slate-500">The plan covers the current outstanding amount on one fee charge.</p>
        </div>
      </div>
      {canCreate
        ? payableCharges.length
          ? <form action={createEducationFeePaymentPlan} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm font-medium text-slate-700">Student fee charge
              <select required name="charge_id" defaultValue="" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="">Select a charge</option>
                {payableCharges.map((charge) => <option key={charge.id} value={charge.id}>
                  {studentNames.get(charge.student_id) ?? "Student"} · {charge.description} · {formatCurrencyAmount(Number(charge.balance), currencyConfig)} due
                </option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">Number of installments
              <select name="installment_count" defaultValue="3" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                {[2, 3, 4, 6, 8, 10, 12, 18, 24, 36].map((count) => <option key={count} value={count}>{count} installments</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">First due date
              <input required name="first_due_on" type="date" min={today} defaultValue={defaultFirstDueOn} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium text-slate-700">Months between installments
              <select name="interval_months" defaultValue="1" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                {[1, 2, 3, 6, 12].map((months) => <option key={months} value={months}>{months === 1 ? "Every month" : `Every ${months} months`}</option>)}
              </select>
            </label>
            <button type="submit" className="md:col-span-2 xl:col-span-4 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
              <CreditCard className="h-4 w-4" /> Create payment plan
            </button>
          </form>
          : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">There are no outstanding fee charges to schedule.</p>
        : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">You can view payment plans but do not have permission to create them.</p>}
    </section>

    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-950">Recent payment plans</h2>
          <p className="text-sm text-slate-500">Progress is reconciled from the original charge balance; paid amounts are shown against installments in due-date order.</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{plans.length}</span>
      </div>
      {plans.length
        ? <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => {
            const balance = outstandingByCharge.get(plan.charge_id) ?? 0;
            const paidAmount = paymentProgress(plan, balance);
            const complete = plan.status === "active" && paidAmount >= plan.planned_amount;
            const rows = installmentRows.get(plan.id) ?? [];
            let cumulativeAmount = 0;
            return <article key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-950">{studentNames.get(plan.student_id) ?? "Student"}</h3>
                  <p className="mt-1 text-sm text-slate-600">{chargeNames.get(plan.charge_id) ?? "Fee charge"}</p>
                  <p className="mt-1 text-xs text-slate-500">{plan.installment_count} installments · every {plan.interval_months} {plan.interval_months === 1 ? "month" : "months"}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${plan.status === "cancelled" ? "bg-rose-100 text-rose-800" : complete ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"}`}>
                  {plan.status === "cancelled" ? "Cancelled" : complete ? "Completed" : "Active"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                <div><p className="text-xs text-slate-500">Scheduled</p><p className="mt-1 font-semibold text-slate-900">{formatCurrencyAmount(plan.planned_amount, currencyConfig)}</p></div>
                <div><p className="text-xs text-slate-500">Paid</p><p className="mt-1 font-semibold text-emerald-700">{formatCurrencyAmount(paidAmount, currencyConfig)}</p></div>
                <div><p className="text-xs text-slate-500">Balance</p><p className="mt-1 font-semibold text-slate-900">{formatCurrencyAmount(Math.max(0, balance), currencyConfig)}</p></div>
              </div>
              <ol className="mt-4 divide-y divide-slate-100">
                {rows.map((installment) => {
                  const amountPaid = Math.min(installment.amount, Math.max(0, paidAmount - cumulativeAmount));
                  cumulativeAmount += installment.amount;
                  const amountRemaining = Math.max(0, Number((installment.amount - amountPaid).toFixed(2)));
                  const installmentStatus = amountRemaining === 0
                    ? "Paid"
                    : plan.status === "cancelled"
                      ? "Cancelled"
                      : installment.due_on < today
                        ? "Overdue"
                        : amountPaid > 0
                          ? "Partially paid"
                          : "Upcoming";
                  return <li key={installment.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span className="text-slate-600">#{installment.installment_number} · due {installment.due_on}</span>
                    <span className="text-right">
                      <span className="block font-medium text-slate-900">{formatCurrencyAmount(installment.amount, currencyConfig)}</span>
                      <span className={`text-xs ${installmentStatus === "Overdue" ? "font-semibold text-rose-700" : installmentStatus === "Paid" ? "text-emerald-700" : "text-slate-500"}`}>
                        {installmentStatus}{amountRemaining > 0 ? ` · ${formatCurrencyAmount(amountRemaining, currencyConfig)} remaining` : ""}
                      </span>
                    </span>
                  </li>;
                })}
              </ol>
              {plan.status === "active" && !complete && canEdit && <form action={cancelEducationFeePaymentPlan} className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                <input type="hidden" name="plan_id" value={plan.id} />
                <input required name="reason" minLength={3} maxLength={500} placeholder="Reason for cancellation" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <button type="submit" className="rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Cancel</button>
              </form>}
              {plan.status === "active" && !complete && canCreate && balance > 0 && <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs text-slate-500">Payments are recorded against the original fee charge and automatically reduce the remaining installment balance.</p>
                <FeePaymentDialog
                  chargeId={plan.charge_id}
                  studentId={plan.student_id}
                  studentName={studentNames.get(plan.student_id) ?? "Student"}
                  chargeDescription={chargeNames.get(plan.charge_id) ?? "Fee charge"}
                  balance={balance}
                  currencyConfig={currencyConfig}
                  returnToPaymentPlans
                  buttonLabel="Record installment payment"
                />
              </div>}
            </article>;
          })}
        </div>
        : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No payment plans have been created.</p>}
    </section>
  </main>;
}
