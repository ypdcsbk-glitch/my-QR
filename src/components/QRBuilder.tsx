import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import {
  Link as LinkIcon,
  Type,
  Phone,
  Mail,
  Wifi,
  Download,
  Trash2,
  History as HistoryIcon,
} from "lucide-react";

type QRType = "url" | "text" | "phone" | "email" | "wifi";

type HistoryEntry = {
  id: string;
  type: QRType;
  value: string;
  preview: string;
  fg: string;
  bg: string;
  createdAt: number;
};

const TYPES: { id: QRType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "url", label: "URL", icon: LinkIcon },
  { id: "text", label: "Text", icon: Type },
  { id: "phone", label: "Phone", icon: Phone },
  { id: "email", label: "Email", icon: Mail },
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
];

const PRESETS = [
  { fg: "#0f172a", bg: "#ffffff" },
  { fg: "#2563eb", bg: "#ffffff" },
  { fg: "#059669", bg: "#ffffff" },
  { fg: "#dc2626", bg: "#ffffff" },
  { fg: "#7c3aed", bg: "#ffffff" },
  { fg: "#ffffff", bg: "#0f172a" },
];

const STORAGE_KEY = "qr-history-v1";

function buildPayload(
  type: QRType,
  fields: { text: string; phone: string; email: string; emailSubject: string; emailBody: string; url: string; wifiSsid: string; wifiPass: string; wifiEnc: string; wifiHidden: boolean },
): string {
  switch (type) {
    case "url":
      return fields.url.trim();
    case "text":
      return fields.text;
    case "phone":
      return fields.phone ? `tel:${fields.phone.trim()}` : "";
    case "email": {
      if (!fields.email.trim()) return "";
      const params = new URLSearchParams();
      if (fields.emailSubject) params.set("subject", fields.emailSubject);
      if (fields.emailBody) params.set("body", fields.emailBody);
      const q = params.toString();
      return `mailto:${fields.email.trim()}${q ? `?${q}` : ""}`;
    }
    case "wifi": {
      if (!fields.wifiSsid) return "";
      const esc = (s: string) => s.replace(/([\\;,":])/g, "\\$1");
      return `WIFI:T:${fields.wifiEnc};S:${esc(fields.wifiSsid)};P:${esc(fields.wifiPass)};${fields.wifiHidden ? "H:true;" : ""};`;
    }
  }
}

export default function QRBuilder() {
  const [type, setType] = useState<QRType>("url");
  const [url, setUrl] = useState("https://lovable.dev");
  const [text, setText] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiEnc, setWifiEnc] = useState("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);

  const [fg, setFg] = useState("#0f172a");
  const [bg, setBg] = useState("#ffffff");
  const [margin, setMargin] = useState(2);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgString, setSvgString] = useState<string>("");

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const payload = useMemo(
    () =>
      buildPayload(type, {
        url,
        text,
        phone,
        email,
        emailSubject,
        emailBody,
        wifiSsid,
        wifiPass,
        wifiEnc,
        wifiHidden,
      }),
    [type, url, text, phone, email, emailSubject, emailBody, wifiSsid, wifiPass, wifiEnc, wifiHidden],
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  // Render QR
  useEffect(() => {
    let cancelled = false;
    async function render() {
      if (!payload) {
        setPngDataUrl("");
        setSvgString("");
        return;
      }
      const opts = {
        errorCorrectionLevel: "H" as const,
        margin,
        color: { dark: fg, light: bg },
        width: 512,
      };
      try {
        const png = await QRCode.toDataURL(payload, opts);
        const svg = await QRCode.toString(payload, { ...opts, type: "svg" });
        if (cancelled) return;

        if (logoUrl) {
          const merged = await overlayLogo(png, logoUrl);
          setPngDataUrl(merged);
        } else {
          setPngDataUrl(png);
        }
        setSvgString(svg);
      } catch (e) {
        console.error(e);
      }
    }
    render();
    return () => {
      cancelled = true;
    };
  }, [payload, fg, bg, margin, logoUrl]);

  function overlayLogo(qrDataUrl: string, logo: string): Promise<string> {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      const qrImg = new Image();
      qrImg.onload = () => {
        ctx.drawImage(qrImg, 0, 0, size, size);
        const logoImg = new Image();
        logoImg.crossOrigin = "anonymous";
        logoImg.onload = () => {
          const ls = size * 0.22;
          const lx = (size - ls) / 2;
          const ly = (size - ls) / 2;
          ctx.fillStyle = bg;
          ctx.fillRect(lx - 6, ly - 6, ls + 12, ls + 12);
          ctx.drawImage(logoImg, lx, ly, ls, ls);
          resolve(canvas.toDataURL("image/png"));
        };
        logoImg.onerror = () => resolve(qrDataUrl);
        logoImg.src = logo;
      };
      qrImg.src = qrDataUrl;
    });
  }

  function saveToHistory() {
    if (!payload || !pngDataUrl) return;
    const entry: HistoryEntry = {
      id: crypto.randomUUID(),
      type,
      value: payload,
      preview: pngDataUrl,
      fg,
      bg,
      createdAt: Date.now(),
    };
    const next = [entry, ...history].slice(0, 30);
    setHistory(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function clearHistory() {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  function downloadPNG() {
    if (!pngDataUrl) return;
    saveToHistory();
    const a = document.createElement("a");
    a.href = pngDataUrl;
    a.download = `qrcode-${Date.now()}.png`;
    a.click();
  }

  function downloadSVG() {
    if (!svgString) return;
    saveToHistory();
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qrcode-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadPDF() {
    if (!pngDataUrl) return;
    saveToHistory();
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const size = 120;
    const x = (210 - size) / 2;
    pdf.addImage(pngDataUrl, "PNG", x, 40, size, size);
    pdf.setFontSize(12);
    pdf.text("QR Code", 105, 30, { align: "center" });
    pdf.save(`qrcode-${Date.now()}.pdf`);
  }

  function onLogoUpload(file: File | null) {
    if (!file) {
      setLogoUrl(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setLogoUrl(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_420px]">
      {/* Left: form */}
      <div className="space-y-6">
        {/* Type selector */}
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="grid grid-cols-5 gap-2">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const active = type === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setType(t.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:bg-accent"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Content</h2>
          {type === "url" && (
            <Field label="URL">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className={inputCls}
              />
            </Field>
          )}
          {type === "text" && (
            <Field label="Text">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder="Any plain text…"
                className={inputCls}
              />
            </Field>
          )}
          {type === "phone" && (
            <Field label="Phone">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 123 4567"
                className={inputCls}
              />
            </Field>
          )}
          {type === "email" && (
            <div className="space-y-3">
              <Field label="Email address">
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={inputCls}
                />
              </Field>
              <Field label="Subject (optional)">
                <input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Body (optional)">
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  rows={3}
                  className={inputCls}
                />
              </Field>
            </div>
          )}
          {type === "wifi" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Network name (SSID)">
                <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Password">
                <input
                  type="text"
                  value={wifiPass}
                  onChange={(e) => setWifiPass(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Encryption">
                <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value)} className={inputCls}>
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None</option>
                </select>
              </Field>
              <label className="flex items-end gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="h-4 w-4"
                />
                Hidden network
              </label>
            </div>
          )}
        </div>

        {/* Customization */}
        <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Customize</h2>

          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Presets</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setFg(p.fg);
                    setBg(p.bg);
                  }}
                  className="h-9 w-9 rounded-lg border shadow-sm"
                  style={{ background: p.bg }}
                  aria-label={`Preset ${i + 1}`}
                >
                  <span
                    className="block h-3 w-3 rounded-sm m-auto"
                    style={{ background: p.fg }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Foreground">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={fg}
                  onChange={(e) => setFg(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border"
                />
                <input value={fg} onChange={(e) => setFg(e.target.value)} className={inputCls} />
              </div>
            </Field>
            <Field label="Background">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => setBg(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border"
                />
                <input value={bg} onChange={(e) => setBg(e.target.value)} className={inputCls} />
              </div>
            </Field>
          </div>

          <Field label={`Margin: ${margin}`}>
            <input
              type="range"
              min={0}
              max={8}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full"
            />
          </Field>

          <Field label="Logo (optional)">
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onLogoUpload(e.target.files?.[0] ?? null)}
                className="text-sm"
              />
              {logoUrl && (
                <button
                  onClick={() => setLogoUrl(null)}
                  className="rounded-md border px-3 py-1 text-xs hover:bg-accent"
                >
                  Remove
                </button>
              )}
            </div>
          </Field>
        </div>
      </div>

      {/* Right: preview */}
      <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Live preview</h2>
          <div
            className="flex aspect-square items-center justify-center rounded-xl border"
            style={{ background: bg }}
          >
            {pngDataUrl ? (
              <img src={pngDataUrl} alt="QR preview" className="h-full w-full rounded-xl object-contain p-3" />
            ) : (
              <p className="text-sm text-muted-foreground">Enter content to generate</p>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />

          <div className="mt-4 grid grid-cols-3 gap-2">
            <button onClick={downloadPNG} disabled={!pngDataUrl} className={btnPrimary}>
              <Download className="h-4 w-4" /> PNG
            </button>
            <button onClick={downloadSVG} disabled={!svgString} className={btnSecondary}>
              <Download className="h-4 w-4" /> SVG
            </button>
            <button onClick={downloadPDF} disabled={!pngDataUrl} className={btnSecondary}>
              <Download className="h-4 w-4" /> PDF
            </button>
          </div>
        </div>
      </div>

      {/* History full width */}
      <div className="lg:col-span-2">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <HistoryIcon className="h-5 w-5" /> History
            </h2>
            {history.length > 0 && (
              <button
                onClick={clearHistory}
                className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs hover:bg-accent"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Your generated QR codes will appear here.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {history.map((h) => (
                <a
                  key={h.id}
                  href={h.preview}
                  download={`qrcode-${h.id}.png`}
                  className="group block overflow-hidden rounded-xl border bg-background transition hover:shadow-md"
                  title={h.value}
                >
                  <div className="aspect-square" style={{ background: h.bg }}>
                    <img src={h.preview} alt="" className="h-full w-full object-contain p-2" />
                  </div>
                  <div className="border-t p-2">
                    <p className="truncate text-xs font-medium">{h.type.toUpperCase()}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{h.value}</p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-ring/40";
const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50";
const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-md border bg-background px-3 py-2 text-sm font-medium transition hover:bg-accent disabled:opacity-50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
