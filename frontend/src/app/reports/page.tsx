import { Download, FileBarChart, PieChart, Timer, TriangleAlert } from "lucide-react";
import { Button, Card, PageHeading } from "@/components/UI";

export default function ReportsPage(){
 const cards=[
 ["Daily Attendance Summary","1,106 present • 142 absent","12-21-2026",FileBarChart,"bg-blue-50 text-blue-700"],
 ["Attendance by Grade","Average daily attendance: 88.6%","12-21-2026",PieChart,"bg-emerald-50 text-emerald-700"],
 ["Time-in / Time-out","Average time-in: 7:24 AM","12-21-2026",Timer,"bg-violet-50 text-violet-700"],
 ["Incomplete Attendance","37 records require review","12-21-2026",TriangleAlert,"bg-amber-50 text-amber-700"],
 ] as const;
 return <>
  <PageHeading title="Reports" subtitle="Attendance summaries and school reports" action={<Button variant="secondary"><Download size={16}/>Export Report</Button>}/>
  <Card className="mb-6 p-4"><div className="grid gap-3 md:grid-cols-4"><label className="text-xs font-medium text-[#8491A3]">Start date<input defaultValue="12-14-2026" className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#202B3C]"/></label><label className="text-xs font-medium text-[#8491A3]">End date<input defaultValue="12-21-2026" className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#202B3C]"/></label><label className="text-xs font-medium text-[#8491A3]">Grade level<select className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#202B3C]"><option>All grade levels</option></select></label><div className="flex items-end"><Button className="w-full">Apply Filters</Button></div></div></Card>
  <div className="grid gap-4 md:grid-cols-2">{cards.map(([title,value,date,Icon,tone])=><Card key={title} className="p-5"><div className="flex items-start justify-between"><div><h2 className="font-bold">{title}</h2><p className="mt-2 text-sm text-[#8491A3]">{value}</p><p className="mt-1 text-xs text-[#8491A3]">{date}</p></div><div className={`grid h-11 w-11 place-items-center rounded-lg ${tone}`}><Icon size={21}/></div></div><Button variant="ghost" className="mt-5 px-0"><Download size={15}/>Download report</Button></Card>)}</div>
 </>;
}
