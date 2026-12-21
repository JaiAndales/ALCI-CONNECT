import { Coins, MessageSquareText, Settings } from "lucide-react";
import { Badge, Card, PageHeading } from "@/components/UI";

const rows=[
["Maria Santos","+63 917 *** 1024","Time-in","ALCI Notice: Your child Maria Santos has arrived at school at 7:15 AM.","12-21-2026 • 7:16 AM","Sent"],
["Miguel Torres","+63 919 *** 6610","Time-out","ALCI Notice: Your child Miguel Torres has recorded departure from school at 4:10 PM.","12-21-2026 • 4:11 PM","Sent"],
["Isabella Garcia","+63 917 *** 4420","Time-in","ALCI Notice: Your child Isabella Garcia has arrived at school at 7:41 AM.","12-21-2026 • 7:42 AM","Pending"],
["Juan Dela Cruz","+63 918 *** 4412","Time-in","ALCI Notice: Your child Juan Dela Cruz has arrived at school at 7:22 AM.","12-21-2026 • 7:23 AM","Failed"],
];

export default function SmsPage(){
 return <>
  <PageHeading title="SMS Notifications" subtitle="Monitor parent and guardian messages"/>
  <div className="mb-6 grid gap-4 md:grid-cols-3"><Card className="p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-blue-700"><Coins size={20}/></div><div><p className="text-sm text-[#8491A3]">SMS Balance</p><p className="text-xl font-bold">₱2,450.00</p></div></div></Card><Card className="p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><MessageSquareText size={20}/></div><div><p className="text-sm text-[#8491A3]">Sent Today</p><p className="text-xl font-bold">284</p></div></div></Card><Card className="p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-slate-700"><Settings size={20}/></div><div><p className="text-sm text-[#8491A3]">Provider</p><p className="text-base font-bold">Not configured</p></div></div></Card></div>
  <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-slate-200 p-5"><h2 className="font-bold">Notification History</h2><select className="h-9 rounded-lg border border-slate-200 px-3 text-sm"><option>All statuses</option></select></div><div className="divide-y divide-slate-100">{rows.map(row=><div key={row[0]} className="grid gap-3 px-5 py-4 md:grid-cols-[150px_150px_180px_1fr_180px] md:items-center"><div><div className="text-sm font-semibold">{row[0]}</div><div className="text-xs text-[#8491A3]">{row[1]}</div></div><Badge tone="blue">{row[2]}</Badge><p className="truncate text-sm text-[#8491A3]">{row[3]}</p><div className="text-sm">{row[3]}</div><div className="text-right"><Badge tone={row[5]==="Sent"?"green":row[5]==="Pending"?"amber":"red"}>{row[5]}</Badge><div className="mt-1 text-xs text-[#8491A3]">{row[4]}</div></div></div>)}</div></Card>
 </>;
}
