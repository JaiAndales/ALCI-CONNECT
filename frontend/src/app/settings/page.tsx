"use client";

import { useState } from "react";
import { Bell, Building2, CalendarDays, ShieldCheck, UserRound } from "lucide-react";
import { Button, Card, PageHeading } from "@/components/UI";

export default function SettingsPage(){
 const [tab,setTab]=useState("School Information");
 const tabs=[
 ["School Information",Building2],
 ["School Year",CalendarDays],
 ["Attendance Settings",ShieldCheck],
 ["Notification Settings",Bell],
 ["Admin Profile",UserRound],
 ] as const;
 return <>
  <PageHeading title="Settings" subtitle="Configure ALCI Connect preferences"/>
  <div className="grid gap-6 lg:grid-cols-[220px_1fr]"><Card className="h-fit p-2">{tabs.map(([name,Icon])=><button key={name} onClick={()=>setTab(name)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${tab===name?"bg-[#EAF2FC] font-semibold text-[#2457A7]":"text-[#8491A3] hover:bg-slate-50"}`}><Icon size={17}/>{name}</button>)}</Card>
  <Card className="p-6"><h2 className="text-lg font-bold">{tab}</h2><p className="mt-1 text-sm text-[#8491A3]">Sample configuration for the Phase 1 interface</p><div className="mt-6 grid gap-4 sm:grid-cols-2">
   {tab==="School Information" && <>
    <label className="text-sm font-medium">School name<input defaultValue="Asian Learning Center Inc." className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">School address<input defaultValue="Main Campus, Manila, Philippines" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Phone number<input defaultValue="+63 2 8123 4567" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Email address<input defaultValue="admin@alci.edu.ph" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
   </>}
   {tab==="School Year" && <>
    <label className="text-sm font-medium">Current school year<input defaultValue="2026-2027" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Start date<input defaultValue="06-15-2026" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
   </>}
   {tab==="Attendance Settings" && <>
    <label className="text-sm font-medium">First scan time-in deadline<input defaultValue="8:00 AM" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Main entrance name<input defaultValue="Main Gate" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
   </>}
   {tab==="Notification Settings" && <>
    <label className="text-sm font-medium">SMS provider<input defaultValue="Not configured" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Sender name<input defaultValue="ALCI Notice" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
   </>}
   {tab==="Admin Profile" && <>
    <label className="text-sm font-medium">Admin name<input defaultValue="Admin User" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
    <label className="text-sm font-medium">Email<input defaultValue="admin@alci.edu.ph" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label>
   </>}
  </div><div className="mt-6 flex justify-end"><Button>Save Changes</Button></div></Card></div>
 </>;
}
