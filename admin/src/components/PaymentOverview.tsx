import React from "react";
import { DEMO_PAYMENT_RECORDS, PaymentRecord } from "@/lib/demo-data";

export function PaymentOverview() {
  function getPaymentBadge(status: PaymentRecord["status"]) {
    switch (status) {
      case "Paid":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Paid in Full
          </span>
        );
      case "Partial":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Partial
          </span>
        );
      case "Overdue":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Pending / Due
          </span>
        );
    }
  }

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Transport Fee Collection
            </h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Demo Data
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Term 2 transport fee status and recent parent payments summary.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500">Total Billed:</span>{" "}
            <span className="font-bold text-slate-900">₦5,470,000</span>
          </div>
          <div>
            <span className="text-slate-500">Received:</span>{" "}
            <span className="font-bold text-emerald-700">₦4,850,000</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <th className="pb-3 pr-4">Student</th>
              <th className="pb-3 px-4">Bus Route</th>
              <th className="pb-3 px-4 text-right">Amount</th>
              <th className="pb-3 px-4">Date Recorded</th>
              <th className="pb-3 pl-4 text-right">Payment Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {DEMO_PAYMENT_RECORDS.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3.5 pr-4 font-semibold text-slate-900">
                  {item.studentName}
                </td>
                <td className="py-3.5 px-4 text-slate-600">
                  {item.busRoute}
                </td>
                <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                  {item.amount}
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-500">
                  {item.date}
                </td>
                <td className="py-3.5 pl-4 text-right">
                  {getPaymentBadge(item.status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
