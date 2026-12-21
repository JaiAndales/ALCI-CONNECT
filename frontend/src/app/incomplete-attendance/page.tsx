import { AlertTriangle, Search } from "lucide-react";
import { Badge, Card, PageHeading } from "@/components/UI";

const rows = [
["Sofia Reyes","ALCI-2027-0015","Grade 6 - Aguinaldo","12-21-2026","7:30 AM","—","Missing time-out"],
["Gabriel Flores","ALCI-2027-0021","Grade 7 - Luna","12-21-2026","7:12 AM","—","Missing time-out"],
["Anna Villanueva","ALCI-2027-0040","Grade 8 - Rizal","12-21-2026","—","—","No attendance"],
];

export default function IncompletePage() {
  return (
    <>
      <PageHeading title="Incomplete Attendance" subtitle="12-21-2026 • Missing records remain incomplete"/>
      <Card className="mb-6 flex items-start gap-3 border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><AlertTriangle size={20} className="shrink-0"/><p>These records require review. A student is not marked as having left school until a valid time-out scan is recorded.</p></Card>
      <Card className="overflow-hidden"><div className="flex gap-3 border-b border-slate-200 p-4"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 text-[#8491A3]" size={17}/><input className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" placeholder="Search students"/></div><input defaultValue="12-21-2026" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-slate-50 text-xs uppercase text-[#8491A3]"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Student ID</th><th className="px-5 py-3">Grade / Section</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Time-in</th><th className="px-5 py-3">Time-out</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map(row=><tr key={row[1]} className="text-sm"><td className="px-5 py-4 font-semibold">{row[0]}</td><td className="px-5 py-4">{row[1]}</td><td className="px-5 py-4">{row[2]}</td><td className="px-5 py-4">{row[3]}</td><td className="px-5 py-4">{row[4]}</td><td className="px-5 py-4">{row[5]}</td><td className="px-5 py-4"><Badge tone="amber">{row[6]}</Badge></td></tr>)}</tbody></table></div></Card>
    </>
  );
}
