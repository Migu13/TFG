import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Globe,
  Search,
  Eye,
  RefreshCw,
  Plus,
  Loader2,
  Trash2,
  Home,
  Code,
  Server,
  Shield,
  BarChart3,
  FileText,
  Hash,
  Box,
  FileDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Target {
  id: number;
  name: string;
  target_value: string;
  type: string;
  status: string | null;
  tech_stack: Record<string, unknown> | null;
}
interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}
interface WappTech {
  name: string;
  version: string;
  categories: { id: number; slug: string; name: string }[];
  confidence: number;
  website: string;
  icon: string;
  cpe: string;
}

type CatType =
  | "cms"
  | "language"
  | "server"
  | "security"
  | "analytics"
  | "library"
  | "framework"
  | "other";

function getCat(cats: WappTech["categories"]): CatType {
  const slugs = cats.map((c) => c.slug);
  const names = cats.map((c) => c.name.toLowerCase()).join(" ");
  if (slugs.some((s) => ["cms"].includes(s)) || names.includes("cms"))
    return "cms";
  if (
    slugs.some((s) => ["programming-languages"].includes(s)) ||
    names.includes("programming")
  )
    return "language";
  if (
    slugs.some((s) => ["web-servers", "reverse-proxies", "cdn"].includes(s)) ||
    names.includes("server")
  )
    return "server";
  if (
    slugs.some((s) => ["security"].includes(s)) ||
    names.includes("security") ||
    names.includes("ssl")
  )
    return "security";
  if (
    slugs.some((s) => ["analytics"].includes(s)) ||
    names.includes("analytics")
  )
    return "analytics";
  if (
    slugs.some((s) => ["javascript-libraries", "font-scripts"].includes(s)) ||
    names.includes("library") ||
    names.includes("font")
  )
    return "library";
  if (
    slugs.some((s) =>
      ["javascript-frameworks", "web-frameworks"].includes(s),
    ) ||
    names.includes("framework")
  )
    return "framework";
  return "other";
}

function CatIcon({
  cat,
  className = "w-3.5 h-3.5",
}: {
  cat: CatType;
  className?: string;
}) {
  const m: Record<CatType, JSX.Element> = {
    cms: <Home className={className} />,
    language: <Code className={className} />,
    server: <Server className={className} />,
    security: <Shield className={className} />,
    analytics: <BarChart3 className={className} />,
    library: <Box className={className} />,
    framework: <FileText className={className} />,
    other: <Hash className={className} />,
  };
  return m[cat] || m.other;
}

const badgeStyles = [
  "bg-blue-50 border-blue-200 text-blue-800",
  "bg-emerald-50 border-emerald-200 text-emerald-800",
  "bg-violet-50 border-violet-200 text-violet-800",
  "bg-amber-50 border-amber-200 text-amber-800",
  "bg-pink-50 border-pink-200 text-pink-800",
  "bg-orange-50 border-orange-200 text-orange-800",
  "bg-cyan-50 border-cyan-200 text-cyan-800",
  "bg-teal-50 border-teal-200 text-teal-800",
  "bg-rose-50 border-rose-200 text-rose-800",
  "bg-indigo-50 border-indigo-200 text-indigo-800",
];

function getTechs(ts: Record<string, unknown> | null): WappTech[] {
  if (!ts || typeof ts !== "object") return [];
  const techs = (ts as any).technologies;
  return Array.isArray(techs) ? techs : [];
}

// ─── Create Dialog ─────────────────────────────────────────────────
function CreateWebTargetDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [tv, setTv] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setError("No hay sesión activa");
        return;
      }
      await axios.post(
        "http://localhost:8000/api/v1/targets/",
        { name, target_value: tv, type: "DOMAIN", scan_category: "whatweb" },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );
      setOpen(false);
      setName("");
      setTv("");
      onCreated();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Error al crear el objetivo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setName("");
          setTv("");
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md shadow-violet-200">
          <Plus className="w-4 h-4" /> Nuevo Objetivo Web
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nuevo Objetivo Web</DialogTitle>
          <DialogDescription>
            Añade un dominio o URL para analizar sus tecnologías web.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="web-name">Nombre</Label>
              <Input
                id="web-name"
                placeholder="Mi sitio web"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="web-target">Dominio o URL</Label>
              <Input
                id="web-target"
                placeholder="example.com"
                value={tv}
                onChange={(e) => setTv(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-violet-50 border border-violet-200">
              <Globe className="w-4 h-4 text-violet-500 shrink-0" />
              <span className="text-xs text-violet-700">
                El tipo se configurará automáticamente como{" "}
                <strong>DOMAIN</strong>
              </span>
            </div>
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20">
                {error}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700"
            >
              {loading ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Results Dialog ────────────────────────────────────────────────
function TechResultsDialog({
  open,
  onClose,
  targetName,
  techStack,
}: {
  open: boolean;
  onClose: () => void;
  targetName: string;
  techStack: Record<string, unknown> | null;
}) {
  const techs = getTechs(techStack);
  const hasError =
    techStack && typeof techStack === "object" && "error" in techStack;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div>Tecnologías Detectadas</div>
              <div className="text-sm font-normal text-slate-400 mt-0.5">
                {targetName}
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className="mt-4">
          {!techStack ? (
            <div className="text-center py-12">
              <Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">
                No hay resultados disponibles.
              </p>
              <p className="text-slate-400 text-xs mt-1">
                Ejecuta un escaneo Wappalyzer primero.
              </p>
            </div>
          ) : hasError ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
              <p className="font-semibold mb-1">Error durante el escaneo</p>
              <p className="font-mono text-xs">
                {String((techStack as any).error)}
              </p>
            </div>
          ) : techs.length === 0 ? (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">
                No se detectaron tecnologías web
              </p>
              <p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto">
                El escaneo finalizó pero Wappalyzer no detectó tecnologías.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-100">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold text-lg">
                  {techs.length}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Tecnologías detectadas
                  </p>
                  <p className="text-xs text-slate-500">
                    Resultados de Wappalyzer
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {techs.map((tech, i) => {
                  const cat = getCat(tech.categories);
                  const catLabel = tech.categories?.[0]?.name || "Otro";
                  return (
                    <div
                      key={`${tech.name}-${i}`}
                      className={`flex flex-col px-4 py-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] hover:shadow-md ${badgeStyles[i % badgeStyles.length]}`}
                    >
                      <div className="flex items-center gap-2">
                        <CatIcon
                          cat={cat}
                          className="w-4 h-4 shrink-0 opacity-70"
                        />
                        <span className="font-bold text-sm leading-tight">
                          {tech.name}
                        </span>
                        {tech.version && (
                          <span className="ml-auto text-[10px] font-mono opacity-60 bg-black/5 px-1.5 py-0.5 rounded">
                            v{tech.version}
                          </span>
                        )}
                      </div>
                      <span className="text-xs opacity-70 mt-1.5 leading-relaxed pl-6">
                        {catLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
              <details className="mt-2">
                <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-600">
                  Ver JSON completo
                </summary>
                <pre className="mt-2 bg-slate-900 text-green-400 text-xs rounded-lg p-4 overflow-auto max-h-48 whitespace-pre-wrap">
                  {JSON.stringify(techStack, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function getStatusConfig(status: string | null) {
  const s = status || "Pendiente";
  const m: Record<string, { label: string; dot: string; bg: string }> = {
    Pendiente: {
      label: "Pendiente",
      dot: "bg-slate-400",
      bg: "bg-slate-50 text-slate-600",
    },
    Escaneando: {
      label: "Escaneando...",
      dot: "bg-amber-400 animate-pulse",
      bg: "bg-amber-50 text-amber-700",
    },
    Finalizado: {
      label: "Finalizado",
      dot: "bg-emerald-500",
      bg: "bg-emerald-50 text-emerald-700",
    },
    Error: { label: "Error", dot: "bg-red-500", bg: "bg-red-50 text-red-700" },
  };
  return m[s] || m.Pendiente;
}

// ─── Main Page ─────────────────────────────────────────────────────
export default function Wappalyzer() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<Target | null>(null);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTargets();
    const i = setInterval(fetchTargets, 5000);
    return () => clearInterval(i);
  }, []);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message: msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };
  const getToken = (): string | null => {
    const t = localStorage.getItem("access_token");
    if (!t) navigate("/login");
    return t;
  };

  const fetchTargets = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const r = await axios.get(
        "http://localhost:8000/api/v1/targets/?scan_category=whatweb",
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setTargets(r.data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleScan = async (t: Target) => {
    const token = getToken();
    if (!token) return;
    try {
      await axios.post(
        `http://localhost:8000/api/v1/targets/${t.id}/scan/web`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      showToast(`Escaneo Wappalyzer iniciado para "${t.name}"`, "success");
      await fetchTargets();
    } catch {
      showToast(`Error al iniciar escaneo de "${t.name}"`, "error");
    }
  };

  const handleDelete = async (t: Target) => {
    if (!window.confirm(`¿Eliminar el objetivo "${t.name}"?`)) return;
    const token = getToken();
    if (!token) return;
    try {
      await axios.delete(`http://localhost:8000/api/v1/targets/${t.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      showToast(`Objetivo "${t.name}" eliminado`);
      await fetchTargets();
    } catch {
      showToast(`Error al eliminar "${t.name}"`, "error");
    }
  };

  const handleDownloadPdf = async (t: Target) => {
    const token = getToken();
    if (!token) return;
    setDownloadingId(t.id);
    try {
      const res = await axios.get(
        `http://localhost:8000/api/v1/targets/${t.id}/report`,
        { headers: { Authorization: `Bearer ${token}` }, responseType: "blob" },
      );
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      const safename = t.name.replace(/[^a-z0-9]/gi, "_");
      const filename = `report_${safename}.pdf`;
      link.setAttribute("download", filename);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error: any) {
      let msg = `Error al descargar el PDF de "${t.name}"`;
      if (error.response?.data instanceof Blob) {
        try {
          const j = JSON.parse(await error.response.data.text());
          if (j.detail) msg = j.detail;
        } catch {}
      } else if (error.response?.data?.detail) msg = error.response.data.detail;
      showToast(msg, "error");
    } finally {
      setDownloadingId(null);
    }
  };

  const isScanning = (t: Target) => t.status === "Escaneando";
  const isFinished = (t: Target) =>
    t.status === "Finalizado" || t.status === "Error";
  const techCount = (t: Target) => getTechs(t.tech_stack).length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-violet-50/40 via-slate-50 to-indigo-50/40">
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${toast.type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}
          >
            {toast.message}
          </div>
        ))}
      </div>

      {selectedTarget && (
        <TechResultsDialog
          open={isResultsOpen}
          onClose={() => setIsResultsOpen(false)}
          targetName={selectedTarget.name}
          techStack={selectedTarget.tech_stack}
        />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-200">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Tecnologías Web
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Detecta frameworks, CMS, servidores y más con Wappalyzer
              </p>
            </div>
          </div>
          <CreateWebTargetDialog onCreated={fetchTargets} />
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-violet-500 animate-spin mb-3" />
            <p className="text-slate-500">Cargando objetivos...</p>
          </div>
        ) : targets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-100 text-violet-500 mb-4">
              <Globe className="w-8 h-8" />
            </div>
            <p className="text-slate-600 font-medium">
              No hay objetivos registrados
            </p>
            <p className="text-slate-400 text-sm mt-1">
              Haz clic en "Nuevo Objetivo Web" para empezar
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {targets.map((target) => {
              const sc = getStatusConfig(target.status);
              const scanning = isScanning(target);
              const techs = getTechs(target.tech_stack);
              const count = techs.length;
              return (
                <Card
                  key={target.id}
                  className="group relative overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 hover:border-violet-200"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 min-w-0 flex-1">
                        <CardTitle className="text-base truncate">
                          {target.name}
                        </CardTitle>
                        <CardDescription className="font-mono text-xs truncate">
                          {target.target_value}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${sc.bg}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${sc.dot}`}
                          />
                          {sc.label}
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                          onClick={() => handleDelete(target)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {count > 0 && (
                      <div className="mb-4">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
                          {count} tecnologías detectadas
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {techs.slice(0, 5).map((tech, i) => (
                            <span
                              key={`${tech.name}-${i}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${badgeStyles[i % badgeStyles.length]}`}
                            >
                              <CatIcon
                                cat={getCat(tech.categories)}
                                className="w-3 h-3 opacity-60"
                              />
                              {tech.name}
                              {tech.version && (
                                <span className="opacity-60">
                                  v{tech.version}
                                </span>
                              )}
                            </span>
                          ))}
                          {count > 5 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                              +{count - 5} más
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {scanning ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled
                          className="flex-1 gap-2"
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Escaneando...
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            className="flex-1 gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm"
                            onClick={() => handleScan(target)}
                          >
                            {count > 0 ? (
                              <RefreshCw className="w-3.5 h-3.5" />
                            ) : (
                              <Search className="w-3.5 h-3.5" />
                            )}
                            {count > 0 ? "Re-escanear" : "Escanear"}
                          </Button>
                          {isFinished(target) && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2 border-slate-200 text-slate-700 hover:bg-slate-50"
                                onClick={() => handleDownloadPdf(target)}
                                disabled={downloadingId === target.id}
                                title="Descargar PDF"
                              >
                                {downloadingId === target.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileDown className="w-3.5 h-3.5" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50"
                                onClick={() => {
                                  setSelectedTarget(target);
                                  setIsResultsOpen(true);
                                }}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Ver
                              </Button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
