"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Wallet } from "lucide-react";

type OutstandingStudent = {
  id: string;
  name: string;
  balance: string;
};

export function OutstandingBalanceCard({
  value,
  href,
  students,
  canViewStudents,
}: {
  value: string;
  href?: string;
  students: OutstandingStudent[];
  canViewStudents: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return <article
    data-outstanding-balance-card
    className={`relative min-w-0 overflow-visible rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-sm dark:border-amber-700 dark:bg-amber-950/50${isOpen ? " z-20" : ""}`}
  >
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm leading-5 text-amber-900 dark:text-amber-200">Outstanding fees</p>
        <p className="mt-2 text-xl font-bold text-amber-950 dark:text-amber-50">{value}</p>
        <p className="mt-1 text-[11px] leading-4 text-amber-800 dark:text-amber-200">
          {canViewStudents ? "View students with pending balances" : "Student-level fee aging access is required"}
        </p>
        {href && <Link href={href} className="mt-1 inline-block text-[11px] font-semibold text-blue-800 hover:text-blue-950 dark:text-blue-300 dark:hover:text-blue-200">
          Open fee details
        </Link>}
      </div>
      <div className="flex flex-col items-center gap-2">
        <span data-education-metric-icon data-icon-tone="amber" className="grid h-11 w-11 place-items-center rounded-xl bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200">
          <Wallet className="h-5 w-5" aria-hidden="true" />
        </span>
        <button
          type="button"
          aria-label={isOpen ? "Hide outstanding student balances" : "View outstanding student balances"}
          aria-expanded={isOpen}
          aria-controls="outstanding-student-balances"
          disabled={!canViewStudents}
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-900 transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-200 dark:hover:bg-amber-900"
        >
          {isOpen ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </div>

    {isOpen && <div
      id="outstanding-student-balances"
      className="absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-700">Students with pending balances</h2>
      {students.length ? <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700">
        {students.map((student) => <li key={student.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <span className="min-w-0 truncate font-medium">{student.name}</span>
          <span className="shrink-0 font-semibold tabular-nums">{student.balance}</span>
        </li>)}
      </ul> : <p className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300">No students currently have an outstanding balance.</p>}
      {href && <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
        <Link href={href} className="text-sm font-semibold text-blue-700 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200">
          View full outstanding list
        </Link>
      </div>}
    </div>}
  </article>;
}
