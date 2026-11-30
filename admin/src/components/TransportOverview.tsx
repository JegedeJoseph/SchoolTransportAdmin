import React from "react";
import { DEMO_BUS_ALLOCATIONS, BusAllocation } from "@/lib/demo-data";

export function TransportOverview() {
  function getStatusBadge(status: BusAllocation["status"]) {
    switch (status) {
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            Morning Run Done
          </span>
        );
      case "En Route":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            En Route
          </span>
        );
      case "Standby":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Standby (Depot)
          </span>
        );
      case "Maintenance":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Inspection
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
              Fleet & Route Allocation
            </h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Demo Data
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Live bus status, driver assignment, passenger load, and designated school routes.
          </p>
        </div>

        <div className="text-xs text-slate-500">
          Total Capacity: <span className="font-semibold text-slate-800">138 seats</span> • Assigned: <span className="font-semibold text-blue-700">110 students</span>
        </div>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <th className="pb-3 pr-4">Vehicle</th>
              <th className="pb-3 px-4">Route Area</th>
              <th className="pb-3 px-4">Assigned Driver</th>
              <th className="pb-3 px-4 text-center">Load / Capacity</th>
              <th className="pb-3 pl-4 text-right">Trip Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {DEMO_BUS_ALLOCATIONS.map((bus) => {
              const loadPercent = Math.round(
                (bus.assignedStudents / bus.capacity) * 100
              );
              return (
                <tr key={bus.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                      <span>{bus.busNumber}</span>
                      <span className="text-xs font-normal text-slate-500">
                        ({bus.plateNumber})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{bus.model}</div>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    {bus.route}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="text-slate-800 font-medium">{bus.driverName}</div>
                    <div className="text-xs text-slate-500">{bus.driverPhone}</div>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-block text-center">
                      <span className="font-semibold text-slate-800">
                        {bus.assignedStudents}
                      </span>
                      <span className="text-xs text-slate-500"> / {bus.capacity}</span>
                      <div className="w-20 bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            loadPercent >= 90
                              ? "bg-amber-500"
                              : "bg-blue-600"
                          }`}
                          style={{ width: `${Math.min(loadPercent, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 pl-4 text-right">
                    {getStatusBadge(bus.status)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
