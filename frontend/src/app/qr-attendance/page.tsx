"use client";

import { Camera, CameraOff, CircleCheck, CircleX, RefreshCw, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, PageHeading } from "@/components/UI";

type CameraDevice = { id: string; label: string };
type ScanStudent = {
  studentId: string;
  name: string;
  gradeLevel?: string;
  section?: string;
  photoUrl?: string;
};
type ScanResult = {
  success: boolean;
  code?: string;
  message: string;
  date?: string;
  displayDate?: string;
  displayTime?: string;
  student?: ScanStudent;
};
type TodaySummary = {
  totalTimeIn: number;
  totalTimeOut: number;
  incomplete: number;
  recent: Array<{
    studentId: string;
    name: string;
    date: string;
    timeIn: string | null;
    timeOut: string | null;
    scanType: string;
    time: string | null;
  }>;
};

const api = () => process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function formatManilaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.month}-${values.day}-${values.year}`;
}

export default function QrAttendancePage() {
  const [status, setStatus] = useState("Scanner Ready");
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraId, setCameraId] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [summary, setSummary] = useState<TodaySummary>({
    totalTimeIn: 0,
    totalTimeOut: 0,
    incomplete: 0,
    recent: [],
  });
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void | Promise<void> } | null>(null);
  const processingRef = useRef(false);
  const lastTokenRef = useRef("");
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function loadSummary() {
    try {
      const response = await fetch(`${api()}/api/attendance/today`, { credentials: "include" });
      const body = await response.json();
      if (response.ok) setSummary(body.data);
    } catch {
      setCameraError("Unable to load today's attendance summary.");
    }
  }

  useEffect(() => {
    loadSummary();
    let active = true;
    import("html5-qrcode").then(({ Html5Qrcode }) => {
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (!active) return;
          const options = devices.map((device) => ({ id: device.id, label: device.label || `Camera ${device.id}` }));
          setCameras(options);
          if (options[0]) setCameraId(options[0].id);
          if (!options.length) setCameraError("No camera was detected. Connect or enable a camera, then retry.");
        })
        .catch(() => {
          if (active) setCameraError("Camera permission was denied or a camera is unavailable.");
        });
    }).catch(() => {
      if (active) setCameraError("Unable to initialize the QR scanner library.");
    });
    return () => {
      active = false;
      if (cooldownRef.current) clearTimeout(cooldownRef.current);
      if (resultResetRef.current) clearTimeout(resultResetRef.current);
      if (scannerRef.current) void scannerRef.current.stop();
    };
  }, []);

  async function startScanner() {
    setCameraError("");
    if (!cameraId) {
      setCameraError("Select an available camera before starting.");
      return;
    }
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      await scannerRef.current?.clear();
      const scanner = new Html5Qrcode("qr-camera");
      scannerRef.current = scanner;
      setStatus("Scanner Active");
      await scanner.start(
        cameraId,
        { fps: 10, qrbox: { width: 260, height: 260 } },
        async (decodedText) => {
          if (processingRef.current || decodedText === lastTokenRef.current) return;
          processingRef.current = true;
          lastTokenRef.current = decodedText;
          setScanResult(null);
          try {
            const response = await fetch(`${api()}/api/attendance/scan`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ qrToken: decodedText }),
            });
            const body: ScanResult = await response.json();
            setScanResult(body);
            await loadSummary();
            if (resultResetRef.current) clearTimeout(resultResetRef.current);
            resultResetRef.current = setTimeout(() => {
              setScanResult(null);
            }, body.success ? 8000 : 6000);
          } catch {
            setScanResult({ success: false, message: "Unable to connect to the attendance server." });
          } finally {
            cooldownRef.current = setTimeout(() => {
              processingRef.current = false;
              lastTokenRef.current = "";
            }, 2500);
          }
        },
        () => undefined,
      );
    } catch (error) {
      setStatus("Scanner Ready");
      setCameraError(error instanceof Error ? error.message : "Unable to start the camera.");
    }
  }

  async function stopScanner() {
    if (!scannerRef.current) return;
    try {
      await scannerRef.current.stop();
      await scannerRef.current.clear();
      scannerRef.current = null;
      setStatus("Scanner Ready");
    } catch {
      setCameraError("Unable to stop the camera cleanly.");
    }
  }

  async function switchCamera(event: React.ChangeEvent<HTMLSelectElement>) {
    const nextId = event.target.value;
    setCameraId(nextId);
    if (status === "Scanner Active") {
      await stopScanner();
    }
  }

  const resultTone =
    scanResult?.code === "TIME_IN_RECORDED" ? "green" :
    scanResult?.code === "TIME_OUT_RECORDED" ? "blue" :
    scanResult ? "red" : "gray";

  return (
    <>
      <PageHeading title="QR Attendance" subtitle={`Main entrance scanner • ${formatManilaDate()}`} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Camera Scanner</h2>
            <Badge tone={status === "Scanner Active" ? "green" : "gray"}>
              <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${status === "Scanner Active" ? "bg-emerald-500" : "bg-slate-400"}`} />
              {status}
            </Badge>
          </div>
          {cameras.length > 0 && (
            <label className="mb-3 block text-sm font-medium">
              Camera
              <select value={cameraId} onChange={switchCamera} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3">
                {cameras.map((camera) => <option key={camera.id} value={camera.id}>{camera.label}</option>)}
              </select>
            </label>
          )}
          <div className="relative grid min-h-[390px] place-items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-950 text-white">
            <div id="qr-camera" className="h-[390px] w-full overflow-hidden rounded-xl [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
            {status !== "Scanner Active" && (
              <div className="pointer-events-none absolute text-center">
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white/10"><Camera size={38} /></div>
                <p className="mt-4 font-semibold">Live camera preview</p>
                <p className="mt-1 text-sm text-slate-400">Select a camera and start the scanner</p>
                <div className="mx-auto mt-6 h-36 w-36 rounded-lg border-2 border-emerald-400 p-2">
                  <div className="grid h-full place-items-center border border-dashed border-white/40"><ScanLine size={28} className="text-emerald-400" /></div>
                </div>
              </div>
            )}
          </div>
          {cameraError && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{cameraError}</div>}
          <div className="mt-4 flex gap-2">
            <Button onClick={startScanner}><Camera size={16} />Start Scanner</Button>
            <Button variant="secondary" onClick={stopScanner}><CameraOff size={16} />Stop Scanner</Button>
            <Button variant="secondary" onClick={loadSummary}><RefreshCw size={16} />Refresh</Button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="min-h-[330px] overflow-hidden">
            <div className="border-b border-slate-200 p-5"><h2 className="font-bold">Student Identity Result</h2></div>
            {!scanResult ? (
              <div className="grid min-h-[260px] place-items-center text-center">
                <div>
                  <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#EAF2FC] text-[#2457A7]"><ScanLine size={32} /></div>
                  <p className="mt-4 font-semibold text-[#202B3C]">Ready to Scan</p>
                  <p className="mt-1 text-sm text-[#8491A3]">Hold a student QR code in front of the camera</p>
                </div>
              </div>
            ) : (
              <div className="p-5">
                <div className={`mb-5 flex items-center justify-center gap-3 rounded-xl px-4 py-4 text-xl font-bold ${
                  resultTone === "green" ? "bg-emerald-50 text-emerald-700" :
                  resultTone === "blue" ? "bg-[#EAF2FC] text-[#2457A7]" : "bg-red-50 text-red-700"
                }`}>
                  {resultTone === "red" ? <CircleX size={28} /> : <CircleCheck size={28} />}
                  {scanResult.message}
                </div>
                {scanResult.success && scanResult.student && (
                  <div className="text-center">
                    <div className="mx-auto grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-[#EAF2FC] bg-[#EAF2FC] text-3xl font-bold text-[#2457A7]">
                      {scanResult.student.photoUrl
                        ? <img src={scanResult.student.photoUrl} alt={`${scanResult.student.name} profile`} className="h-full w-full object-cover" />
                        : scanResult.student.name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2)}
                    </div>
                    <p className="mt-4 text-2xl font-bold leading-tight text-[#202B3C]">{scanResult.student.name}</p>
                    <p className="mt-1 text-lg font-bold text-[#2457A7]">{scanResult.student.studentId}</p>
                    <p className="mt-2 text-base font-semibold text-[#8491A3]">{scanResult.student.gradeLevel || "—"} • {scanResult.student.section || "—"}</p>
                  </div>
                )}
                {scanResult.displayTime && (
                  <div className="mt-5 border-t border-slate-200 pt-4 text-center">
                    <p className="text-sm font-medium text-[#8491A3]">Exact scan date and time</p>
                    <p className="mt-1 text-lg font-bold text-[#202B3C]">{scanResult.displayDate || scanResult.date} • {scanResult.displayTime}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="font-bold">Scanner Rules</h2>
            <ol className="mt-4 space-y-3 text-sm">
              <li><span className="mr-2 font-bold text-[#2457A7]">1.</span>First valid scan = Time-in</li>
              <li><span className="mr-2 font-bold text-[#2457A7]">2.</span>Second valid scan = Time-out</li>
              <li><span className="mr-2 font-bold text-[#2457A7]">3.</span>Further scans = Attendance already completed</li>
              <li className="flex gap-2"><CircleX size={17} className="text-red-500" />Invalid or inactive QR = Access rejected</li>
            </ol>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-[#8491A3]">Time-ins Today</p><p className="mt-2 text-3xl font-bold">{summary.totalTimeIn}</p></Card>
        <Card className="p-5"><p className="text-sm text-[#8491A3]">Time-outs Today</p><p className="mt-2 text-3xl font-bold">{summary.totalTimeOut}</p></Card>
        <Card className="p-5"><p className="text-sm text-[#8491A3]">Incomplete Attendance</p><p className="mt-2 text-3xl font-bold text-amber-600">{summary.incomplete}</p></Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-slate-200 p-5"><h2 className="font-bold">Recent Scan History</h2></div>
        {summary.recent.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#8491A3]">No attendance scans today.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary.recent.map((row, index) => (
              <div key={`${row.studentId}-${index}`} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_180px_100px_120px] sm:items-center">
                <div><div className="text-sm font-semibold">{row.name}</div><div className="text-xs text-[#8491A3]">{row.studentId}</div></div>
                <Badge tone={row.scanType === "Time-out" ? "blue" : "green"}>{row.scanType}</Badge>
                <span className="text-sm text-[#8491A3]">{row.date}</span>
                <span className="text-sm">{row.time}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
