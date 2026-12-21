"use client";

import { ArrowLeft, Pencil, Printer, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, PageHeading } from "@/components/UI";

type StudentData = {
  id: string; student_id: string; first_name: string; middle_name?: string; last_name: string; suffix?: string;
  date_of_birth: string; gender: string; parent_guardian_name: string; parent_guardian_phone: string;
  photo_url?: string; enrollment_status: string;
  address?: string;
  enrollment?: { grade_level: string; section: string; school_year_name: string };
  attendance: Array<{ attendance_date:string; time_in?:string; time_out?:string; attendance_status:string }>;
};

function formatDate(value: string) {
  if (!value) return "—";
  const datePart = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return value;
  const [year, month, day] = datePart.split("-");
  return `${month}-${day}-${year}`;
}

export default function StudentProfilePage() {
  const params = useParams<{ id: string }>();
  const [student,setStudent] = useState<StudentData|null>(null);
  const [error,setError] = useState("");
  const [qrImage,setQrImage] = useState("");
  const [showEdit,setShowEdit] = useState(false);
  const [success,setSuccess] = useState("");
  const [saving,setSaving] = useState(false);

  async function load() {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/students/${params.id}`, { credentials:"include" });
    const body = await response.json();
    if (!response.ok) setError(body.message || "Unable to load student");
    else setStudent(body.data);
  }

  useEffect(()=>{ load(); loadQr(); }, [params.id]);

  async function loadQr() {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/students/${params.id}/qr`, { credentials:"include" });
    const body = await response.json();
    if (response.ok) setQrImage(body.qrImage);
  }

  async function regenerate() {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/students/${params.id}/qr/regenerate`, { method:"POST", credentials:"include" });
    const body = await response.json();
    if (response.ok) setQrImage(body.qrImage);
    else setError(body.message);
  }

  async function changeStatus(status: string) {
    if (!confirm(`Change this student to ${status}?`)) return;
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/students/${params.id}/status`, {
      method:"PATCH", headers:{ "Content-Type":"application/json" }, credentials:"include",
      body: JSON.stringify({ status, reactivate: status==="Active" }),
    });
    const body = await response.json();
    if (response.ok) await load();
    else setError(body.message);
  }

  async function saveStudent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!student) return;
    setSaving(true);
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const payload = {
      fullName: String(form.get("fullName") ?? "").trim(),
      dateOfBirth: String(form.get("dateOfBirth") ?? ""),
      gender: String(form.get("gender") ?? ""),
      gradeLevel: String(form.get("gradeLevel") ?? "").trim(),
      section: String(form.get("section") ?? "").trim(),
      parentGuardianName: String(form.get("parentGuardianName") ?? "").trim(),
      parentGuardianPhone: String(form.get("parentGuardianPhone") ?? "").trim(),
      address: String(form.get("address") ?? "").trim(),
      status: String(form.get("status") ?? "Active"),
    };
    if (!payload.fullName || !payload.dateOfBirth || !payload.gender || !payload.gradeLevel || !payload.section || !payload.parentGuardianName || !payload.parentGuardianPhone) {
      setError("Complete all required fields before saving.");
      setSaving(false);
      return;
    }
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/students/${params.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.message || "Unable to update student");
    } else {
      setSuccess(body.message || "Student information updated successfully");
      setShowEdit(false);
      await load();
    }
    setSaving(false);
  }

  function printStudentCard() {
    if (!student) return;
    const printWindow = window.open("", "_blank", "width=720,height=900");
    if (!printWindow) return;
    printWindow.document.title = "ALCI Student ID Card";
    const style = printWindow.document.createElement("style");
    style.textContent = "@page{size:auto;margin:12mm}body{font-family:Arial,sans-serif;text-align:center}#card{width:320px;margin:20px auto;border:2px solid #142B4A;border-radius:12px;padding:18px;text-align:left;color:#142B4A}h1{font-size:18px;margin:0 0 16px}h2{font-size:16px;margin:8px 0}p{margin:5px 0;font-size:13px}.qr{display:block;width:180px;height:180px;margin:12px auto}.muted{color:#8491A3}";
    printWindow.document.head.appendChild(style);
    const card = printWindow.document.createElement("div");
    card.id = "card";
    const heading = printWindow.document.createElement("h1");
    heading.textContent = "Asian Learning Center Inc.";
    const studentName = printWindow.document.createElement("h2");
    studentName.textContent = name;
    const id = printWindow.document.createElement("p");
    id.textContent = `Student ID: ${student.student_id}`;
    const enrollment = printWindow.document.createElement("p");
    enrollment.textContent = `${student.enrollment?.grade_level || ""} • ${student.enrollment?.section || ""} • ${student.enrollment?.school_year_name || ""}`;
    card.append(heading, studentName, id, enrollment);
    if (qrImage) {
      const image = printWindow.document.createElement("img");
      image.className = "qr";
      image.src = qrImage;
      card.appendChild(image);
    }
    printWindow.document.body.appendChild(card);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => printWindow.print();
  }

  if (!student) return <Card className="p-8 text-center text-sm text-[#8491A3]">{error || "Loading student..."}</Card>;
  const name = [student.first_name, student.middle_name, student.last_name, student.suffix].filter(Boolean).join(" ");
  return (
    <>
      <PageHeading title="Student Profile" subtitle={student.student_id} action={<div className="flex gap-2"><Button variant="secondary" onClick={()=>setShowEdit(true)}><Pencil size={16}/>Edit Student</Button><Link href="/students"><Button variant="secondary"><ArrowLeft size={16}/>Back to Students</Button></Link></div>}/>
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-6"><h2 className="mb-5 font-bold">Personal Information</h2><div className="flex flex-col gap-6 sm:flex-row"><div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#EAF2FC] text-[#2457A7]">{student.photo_url?<img src={student.photo_url} alt={name} className="h-full w-full object-cover"/>:<UserRound size={48}/>}</div><div className="grid flex-1 gap-4 sm:grid-cols-2"><div><p className="text-xs text-[#8491A3]">Student name</p><p className="mt-1 font-semibold">{name}</p></div><div><p className="text-xs text-[#8491A3]">Student ID</p><p className="mt-1 font-semibold">{student.student_id}</p></div><div><p className="text-xs text-[#8491A3]">Date of birth</p><p className="mt-1 font-semibold">{formatDate(student.date_of_birth)}</p></div><div><p className="text-xs text-[#8491A3]">Gender</p><p className="mt-1 font-semibold">{student.gender}</p></div></div></div></Card>
          <Card className="p-6"><h2 className="mb-5 font-bold">Enrollment Information</h2><div className="grid gap-5 sm:grid-cols-2"><div><p className="text-xs text-[#8491A3]">Grade level</p><p className="mt-1 font-semibold">{student.enrollment?.grade_level || "—"}</p></div><div><p className="text-xs text-[#8491A3]">Section</p><p className="mt-1 font-semibold">{student.enrollment?.section || "—"}</p></div><div><p className="text-xs text-[#8491A3]">School year</p><p className="mt-1 font-semibold">{student.enrollment?.school_year_name || "—"}</p></div><div><p className="text-xs text-[#8491A3]">Enrollment status</p><div className="mt-1"><Badge tone={student.enrollment_status==="Active"?"green":"gray"}>{student.enrollment_status}</Badge></div></div><div><p className="text-xs text-[#8491A3]">Parent/guardian</p><p className="mt-1 font-semibold">{student.parent_guardian_name}</p></div><div><p className="text-xs text-[#8491A3]">Mobile number</p><p className="mt-1 font-semibold">{student.parent_guardian_phone}</p></div><div className="sm:col-span-2"><p className="text-xs text-[#8491A3]">Address</p><p className="mt-1 font-semibold">{student.address || "—"}</p></div></div><div className="mt-6 flex flex-wrap gap-2"><select onChange={(event)=>changeStatus(event.target.value)} value="" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="" disabled>Change status</option><option>Active</option><option>Graduated</option><option>Transferred</option><option>Withdrawn</option><option>Archived</option></select></div></Card>
          <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5"><h2 className="font-bold">Attendance History</h2></div>{student.attendance.length===0?<div className="p-8 text-center text-sm text-[#8491A3]">No attendance records.</div>:<div className="divide-y divide-slate-100">{student.attendance.map(row=><div key={row.attendance_date} className="grid grid-cols-4 px-5 py-3 text-sm"><span>{formatDate(row.attendance_date)}</span><span>{row.time_in || "—"}</span><span>{row.time_out || "—"}</span><Badge tone={row.attendance_status==="Present"?"green":"amber"}>{row.attendance_status}</Badge></div>)}</div>}</Card>
        </div>
        <Card className="h-fit p-5 print:hidden"><h2 className="mb-4 font-bold">Student ID Card Preview</h2><div id="student-id-card" className="rounded-xl bg-[#142B4A] p-5 text-white"><div className="flex items-center justify-between"><div><p className="text-xs text-blue-200">ALCI CONNECT</p><p className="mt-1 font-bold">STUDENT ID</p></div><div className="grid h-10 w-10 place-items-center rounded-md border border-white/40 text-xs">ALCI</div></div><div className="mt-5 flex gap-4"><div className="grid h-24 w-20 place-items-center overflow-hidden rounded-md bg-slate-200 text-[#142B4A]">{student.photo_url?<img src={student.photo_url} alt="" className="h-full w-full object-cover"/>:<UserRound size={32}/>}</div><div className="grid flex-1 content-center"><p className="font-bold">{name}</p><p className="mt-1 text-xs text-blue-100">{student.student_id}</p><p className="mt-3 text-xs text-blue-100">{student.enrollment?.grade_level} • {student.enrollment?.section}</p></div></div>{qrImage&&<div className="mt-4 rounded-lg bg-white p-2"><img src={qrImage} alt="Student QR code" className="mx-auto h-32 w-32"/></div>}</div><div className="mt-4 flex gap-2"><Button className="flex-1" onClick={printStudentCard}><Printer size={16}/>Print ID Card</Button><Button variant="secondary" onClick={regenerate}>Replace QR</Button></div></Card>
      </div>
      {showEdit && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">Edit Student</h2><p className="text-sm text-[#8491A3]">Student ID and QR token will remain unchanged</p></div><button onClick={()=>setShowEdit(false)} aria-label="Close edit form">✕</button></div><form onSubmit={saveStudent}><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium sm:col-span-2">Full name<input name="fullName" defaultValue={name} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium">Date of birth<input name="dateOfBirth" type="date" defaultValue={student.date_of_birth.slice(0,10)} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium">Sex<select name="gender" defaultValue={student.gender} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></label><label className="text-sm font-medium">Grade level<input name="gradeLevel" defaultValue={student.enrollment?.grade_level || ""} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium">Section<input name="section" defaultValue={student.enrollment?.section || ""} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium">Parent/guardian name<input name="parentGuardianName" defaultValue={student.parent_guardian_name} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium">Parent/guardian contact<input name="parentGuardianPhone" defaultValue={student.parent_guardian_phone} required className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"/></label><label className="text-sm font-medium sm:col-span-2">Address<textarea name="address" defaultValue={student.address || ""} rows={2} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2"/></label><label className="text-sm font-medium sm:col-span-2">Student status<select name="status" defaultValue={student.enrollment_status} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"><option>Active</option><option>Graduated</option><option>Transferred</option><option>Withdrawn</option><option>Archived</option></select></label></div><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={()=>setShowEdit(false)}>Cancel</Button><Button type="submit">{saving?"Saving...":"Save Changes"}</Button></div></form></Card></div>}
    </>
  );
}
