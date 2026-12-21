"use client";

import { Download, Plus, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Button, Card, PageHeading } from "@/components/UI";

type Student = {
  id: string;
  student_id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  grade_level?: string;
  section?: string;
  parent_guardian_phone: string;
  enrollment_status: string;
};

type CreatedStudent = {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
};

const api = () => process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importPreview, setImportPreview] = useState<Array<{row:number;name:string;status:string;errors?:Record<string,string[]>;data?:Record<string,string>}>>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [createdStudent, setCreatedStudent] = useState<{student: CreatedStudent; qrImage: string}|null>(null);

  async function load() {
    setError("");
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const response = await fetch(`${api()}/api/students?${params}`, { credentials: "include" });
    const body = await response.json();
    if (!response.ok) setError(body.message || "Unable to load students");
    else setStudents(body.data);
  }

  useEffect(() => { load(); }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const response = await fetch(`${api()}/api/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) setError(body.errors ? "Please complete all required fields correctly." : body.message);
    else {
      setSuccess(`${body.message}. A QR code was generated.`);
      setCreatedStudent({ student: body.data, qrImage: body.qrImage });
      setShowAdd(false);
      await load();
    }
  }

  async function downloadTemplate() {
    const response = await fetch(`${api()}/api/students/import/template`, { credentials: "include" });
    if (!response.ok) return setError("Unable to download the import template");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "alci_student_import_template.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function previewImport(file: File) {
    setImportLoading(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    const response = await fetch(`${api()}/api/students/import/preview`, {
      method: "POST",
      credentials: "include",
      body: form,
    });
    const body = await response.json();
    if (!response.ok) setError(body.message || "Unable to preview the import");
    else setImportPreview(body.data.preview);
    setImportLoading(false);
  }

  async function confirmImport() {
    const rows = importPreview.filter((row) => row.status === "Valid").map((row) => row.data).filter(Boolean);
    if (rows.length === 0) return setError("No valid rows are available to import");
    setImportLoading(true);
    const response = await fetch(`${api()}/api/students/import/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ rows }),
    });
    const body = await response.json();
    if (!response.ok) setError(body.message || "Unable to complete import");
    else {
      setSuccess(`Import complete: ${body.data.successfullyImported} imported, ${body.data.failedRows} failed, ${body.data.duplicateRecords} duplicates.`);
      setShowImport(false);
      await load();
    }
    setImportLoading(false);
  }

  return (
    <>
      <PageHeading title="Students" subtitle="Manage student profiles and enrollment" action={<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={downloadTemplate}><Download size={16}/>Template</Button><Button variant="secondary" onClick={()=>setShowImport(true)}><Upload size={16}/>Import Excel/CSV</Button><Button onClick={() => setShowAdd(true)}><Plus size={16}/>Add Student</Button></div>}/>
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 xl:flex-row xl:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-2.5 text-[#8491A3]" size={17}/><input value={search} onChange={(event)=>setSearch(event.target.value)} onKeyDown={(event)=>{if(event.key==="Enter")load();}} className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" placeholder="Search student name or ID"/></div>
          <select value={status} onChange={(event)=>setStatus(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">All statuses</option><option>Active</option><option>Graduated</option><option>Transferred</option><option>Withdrawn</option><option>Archived</option></select>
          <Button variant="secondary" onClick={load}>Search</Button>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[940px] text-left"><thead className="bg-slate-50 text-xs uppercase text-[#8491A3]"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Student ID</th><th className="px-5 py-3">Grade</th><th className="px-5 py-3">Section</th><th className="px-5 py-3">Guardian Contact</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">
          {students.length === 0 ? <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-[#8491A3]">No students found.</td></tr> : students.map((student) => {
            const name = [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ");
            return <tr key={student.id} className="text-sm hover:bg-slate-50"><td className="px-5 py-4"><Link href={`/students/${student.id}`} className="font-semibold text-[#2457A7]">{name}</Link></td><td className="px-5 py-4 font-medium">{student.student_id}</td><td className="px-5 py-4">{student.grade_level || "—"}</td><td className="px-5 py-4">{student.section || "—"}</td><td className="px-5 py-4">{student.parent_guardian_phone}</td><td className="px-5 py-4"><Badge tone={student.enrollment_status==="Active"?"green":"gray"}>{student.enrollment_status}</Badge></td></tr>;
          })}
        </tbody></table></div>
      </Card>
      {showAdd && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">Add New Student</h2><p className="text-sm text-[#8491A3]">Student ID and QR code are generated automatically</p></div><button onClick={()=>setShowAdd(false)}>✕</button></div><form onSubmit={submit}><div className="grid gap-4 sm:grid-cols-2">{[
        ["firstName","First name","text"],["middleName","Middle name (optional)","text"],["lastName","Last name","text"],["suffix","Suffix (optional)","text"],
        ["dateOfBirth","Date of birth","text"],["gender","Gender","text"],["gradeLevel","Grade level","text"],["section","Section","text"],
        ["schoolYear","School year","text"],["parentGuardianName","Parent/guardian name","text"],["parentGuardianPhone","Parent/guardian mobile","text"],["photoUrl","Photo URL (optional)","url"]
      ].map(([name,label,type])=><label key={name} className="text-sm font-medium">{label}<input name={name} type={type} required={["firstName","lastName","dateOfBirth","gender","gradeLevel","section","schoolYear","parentGuardianName","parentGuardianPhone"].includes(name)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" placeholder={name==="dateOfBirth"?"YYYY-MM-DD":name==="schoolYear"?"2026-2027":""}/></label>)}</div><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={()=>setShowAdd(false)}>Cancel</Button><Button type="submit">Save Student</Button></div></form></Card></div>}
      {showImport && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><Card className="max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">Import Students</h2><p className="text-sm text-[#8491A3]">Upload, preview, then confirm valid rows</p></div><button onClick={()=>setShowImport(false)}>✕</button></div><input type="file" accept=".xlsx,.xls,.csv" onChange={(event)=>event.target.files?.[0]&&previewImport(event.target.files[0])} className="block w-full rounded-lg border border-slate-200 p-3 text-sm"/>{importLoading&&<p className="mt-4 text-sm text-[#8491A3]">Processing...</p>}<div className="mt-4 max-h-72 overflow-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{importPreview.map((row)=><tr key={row.row} className="border-t border-slate-100"><td className="px-3 py-2">{row.row}</td><td className="px-3 py-2">{row.name || "Unnamed row"}</td><td className="px-3 py-2"><Badge tone={row.status==="Valid"?"green":"red"}>{row.status}</Badge></td></tr>)}</tbody></table></div><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={()=>setShowImport(false)}>Cancel</Button><Button onClick={confirmImport}>Confirm Import</Button></div></Card></div>}
      {createdStudent && <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 p-4"><Card className="w-full max-w-md p-6 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-xl text-emerald-700">✓</div><h2 className="mt-4 text-lg font-bold">Student Created</h2><p className="mt-1 text-sm text-[#8491A3]">{createdStudent.student.first_name} {createdStudent.student.last_name}</p><p className="mt-2 rounded-lg bg-[#EAF2FC] px-3 py-2 font-bold text-[#2457A7]">{createdStudent.student.student_id}</p>{createdStudent.qrImage&&<img src={createdStudent.qrImage} alt="Generated student QR code" className="mx-auto mt-4 h-48 w-48"/>}<div className="mt-5 grid gap-2 sm:grid-cols-2"><Button variant="secondary" onClick={()=>setCreatedStudent(null)}>Close</Button>      {createdStudent.qrImage&&<Button variant="secondary" onClick={()=>{const printWindow=window.open("","_blank","width=500,height=700");if(!printWindow)return;printWindow.document.title="Student QR Code";const style=printWindow.document.createElement("style");style.textContent="@page{margin:12mm}body{font-family:Arial;text-align:center;padding:24px}img{width:240px;height:240px}h2{color:#142B4A}";printWindow.document.head.appendChild(style);const heading=printWindow.document.createElement("h2");heading.textContent=createdStudent.student.student_id;const nameText=printWindow.document.createElement("p");nameText.textContent=`${createdStudent.student.first_name} ${createdStudent.student.last_name}`;const image=printWindow.document.createElement("img");image.src=createdStudent.qrImage;printWindow.document.body.append(heading,nameText,image);printWindow.document.close();printWindow.onload=()=>printWindow.print();}}>Print QR</Button>}<Link className="sm:col-span-2" href={`/students/${createdStudent.student.id}`}><Button className="w-full">View Profile</Button></Link></div></Card></div>}
    </>
  );
}
