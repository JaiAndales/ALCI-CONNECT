import { Download, Search } from "lucide-react";
import { Badge, Button, Card, PageHeading } from "@/components/UI";

const rows = [
["Maria Santos","ALCI-2027-0001","Grade 7 - Rizal","12-21-2026","7:15 AM","4:02 PM","Present"],
["Juan Dela Cruz","ALCI-2027-0002","Grade 8 - Luna","12-21-2026","7:22 AM","4:05 PM","Present"],
["Sofia Reyes","ALCI-2027-0015","Grade 6 - Aguinaldo","12-21-2026","7:30 AM","—","Incomplete"],
["Miguel Torres","ALCI-2027-0034","Grade 9 - Bonifacio","12-21-2026","7:18 AM","4:10 PM","Present"],
["Elena Ramos","ALCI-2026-0088","Grade 10 - Mabini","12-21-2026","—","—","Absent"],
];

export default function AttendancePage() {
  return (
    <>
      <PageHeading title="Attendance Records" subtitle="View and filter daily attendance" action={<Button variant="secondary"><Download size={16}/>Export</Button>}/>
      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-2 xl:grid-cols-5"><div className="relative"><Search className="absolute left-3 top-2.5 text-[#8491A3]" size={17}/><input className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" placeholder="Search"/></div><input type="text" defaultValue="12-21-2026" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><select className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option>All grades</option></select><select className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option>All sections</option></select><select className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option>All statuses</option></select></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-slate-50 text-xs uppercase text-[#8491A3]"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Student ID</th><th className="px-5 py-3">Grade / Section</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Time-in</th><th className="px-5 py-3">Time-out</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map(row=><tr key={row[1]} className="text-sm"><td className="px-5 py-4 font-semibold">{row[0]}</td><td className="px-5 py-4">{row[1]}</td><td className="px-5 py-4">{row[2]}</td><td className="px-5 py-4">{row[3]}</td><td className="px-5 py-4">{row[4]}</td><td className="px-5 py-4">{row[5]}</td><td className="px-5 py-4"><Badge tone={row[6]==="Present"?"green":row[6]==="Incomplete"?"amber":"red"}>{row[6]}</Badge></td></tr>)}</tbody></table></div>
      </Card>
    </>
  );
}
