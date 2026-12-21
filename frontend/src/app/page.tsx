"use client";

import { AlertTriangle, Clock3, TrendingUp, UserCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Card, PageHeading } from "@/components/UI";

export default function Home() {
  const [summary,setSummary] = useState({ totalActiveStudents:0,presentToday:0,notYetArrived:0,incompleteAttendance:0,recentActivity:[] as Array<{student_id:string;first_name:string;last_name:string;time_in:string|null;time_out:string|null;attendance_status:string}> });

  useEffect(()=>{
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/dashboard/summary`, { credentials:"include" })
      .then(async response=>{if(response.ok){const body=await response.json();setSummary(body.data)}})
      .catch(()=>undefined);
  },[]);

  const stats = [
    { label:"Total Active Students", value:summary.totalActiveStudents, note:"Active enrollment", icon:Users, tone:"bg-blue-50 text-blue-700" },
    { label:"Present Today", value:summary.presentToday, note:"Asia/Manila school time", icon:UserCheck, tone:"bg-emerald-50 text-emerald-700" },
    { label:"Not Yet Arrived", value:summary.notYetArrived, note:"Active students without time-in", icon:Clock3, tone:"bg-amber-50 text-amber-700" },
    { label:"Incomplete Attendance", value:summary.incompleteAttendance, note:"Missing time-out", icon:AlertTriangle, tone:"bg-red-50 text-red-700" },
  ];
  return (
    <>
      <PageHeading title="Dashboard" subtitle="Today, 12-21-2026"/>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item)=>{const Icon=item.icon;return <Card key={item.label} className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-[#8491A3]">{item.label}</p><p className="mt-2 text-3xl font-bold">{item.value}</p></div><div className={`grid h-10 w-10 place-items-center rounded-lg ${item.tone}`}><Icon size={20}/></div></div><p className="mt-3 flex items-center gap-1 text-xs text-[#8491A3]"><TrendingUp size={13}/>{item.note}</p></Card>;})}</div>
      <Card className="mt-6 overflow-hidden"><div className="border-b border-slate-200 p-5"><h2 className="font-bold">Recent Student Attendance</h2></div>{summary.recentActivity.length===0?<div className="p-10 text-center text-sm text-[#8491A3]">No attendance records yet.</div>:<div className="divide-y divide-slate-100">{summary.recentActivity.map((row,index)=><div key={`${row.student_id}-${index}`} className="flex items-center gap-3 px-5 py-3.5"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#EAF2FC] text-xs font-bold text-[#2457A7]">{row.first_name[0]}{row.last_name[0]}</div><div className="flex-1"><div className="text-sm font-semibold">{row.first_name} {row.last_name}</div><div className="text-xs text-[#8491A3]">{row.student_id}</div></div><Badge tone={row.attendance_status==="Present"?"green":row.attendance_status==="Incomplete"?"amber":"red"}>{row.attendance_status}</Badge></div>)}</div>}</Card>
    </>
  );
}
