import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Globe, Search, Eye, RefreshCw, Plus, Loader2, Trash2,
  Home, Code, Server, Shield, BarChart3, FileText, Hash, Box, FileDown,
} from "lucide-react";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";
import { Label } from "@/componentes/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/componentes/ui/card";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/componentes/ui/dialog";

interface Objetivo {
  id: number; nombre: string; valor_objetivo: string;
  tipo: string; estado: string | null;
  pila_tecnologica: Record<string, unknown> | null;
}
interface Notificacion { id: number; mensaje: string; tipo: "success" | "error"; }
interface TecWapp {
  nombre: string; version: string;
  categorias: { id: number; slug: string; nombre: string }[];
  confianza: number; website: string; icon: string; cpe: string;
}
type TipoCat = "cms"|"language"|"server"|"security"|"analytics"|"library"|"framework"|"other";

function obtenerCat(cats: TecWapp["categorias"]): TipoCat {
  const slugs = cats.map((c) => c.slug);
  const nombres = cats.map((c) => (c.nombre||"").toLowerCase()).join(" ");
  if (slugs.some((s) => ["cms"].includes(s)) || nombres.includes("cms")) return "cms";
  if (slugs.some((s) => ["programming-languages"].includes(s)) || nombres.includes("programming")) return "language";
  if (slugs.some((s) => ["web-servers","reverse-proxies","cdn"].includes(s)) || nombres.includes("server")) return "server";
  if (slugs.some((s) => ["security"].includes(s)) || nombres.includes("security") || nombres.includes("ssl")) return "security";
  if (slugs.some((s) => ["analytics"].includes(s)) || nombres.includes("analytics")) return "analytics";
  if (slugs.some((s) => ["javascript-libraries","font-scripts"].includes(s)) || nombres.includes("library") || nombres.includes("font")) return "library";
  if (slugs.some((s) => ["javascript-frameworks","web-frameworks"].includes(s)) || nombres.includes("framework")) return "framework";
  return "other";
}

function IconoCat({ cat, className = "w-3.5 h-3.5" }: { cat: TipoCat; className?: string }) {
  const m: Record<TipoCat, JSX.Element> = {
    cms: <Home className={className} />, language: <Code className={className} />,
    server: <Server className={className} />, security: <Shield className={className} />,
    analytics: <BarChart3 className={className} />, library: <Box className={className} />,
    framework: <FileText className={className} />, other: <Hash className={className} />,
  };
  return m[cat] || m.other;
}

const estilosBadge = [
  "bg-blue-50 border-blue-200 text-blue-800","bg-emerald-50 border-emerald-200 text-emerald-800",
  "bg-violet-50 border-violet-200 text-violet-800","bg-amber-50 border-amber-200 text-amber-800",
  "bg-pink-50 border-pink-200 text-pink-800","bg-orange-50 border-orange-200 text-orange-800",
  "bg-cyan-50 border-cyan-200 text-cyan-800","bg-teal-50 border-teal-200 text-teal-800",
  "bg-rose-50 border-rose-200 text-rose-800","bg-indigo-50 border-indigo-200 text-indigo-800",
];

function obtenerTecs(pt: Record<string, unknown> | null): TecWapp[] {
  if (!pt || typeof pt !== "object") return [];
  const tecs = (pt as any).tecnologias;
  return Array.isArray(tecs) ? tecs : [];
}

function DialogoCrearObjetivoWeb({ alCrear }: { alCrear: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [vo, setVo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setCargando(true);
    try {
      const token = localStorage.getItem("token_acceso");
      if (!token) { setError("No hay sesión activa"); return; }
      await axios.post("http://localhost:8000/api/v1/objetivos/",
        { nombre, valor_objetivo: vo, tipo: "DOMINIO", categoria_escaneo: "whatweb" },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } },
      );
      setAbierto(false); setNombre(""); setVo(""); alCrear();
    } catch (err: any) { setError(err.response?.data?.detail || "Error al crear el objetivo");
    } finally { setCargando(false); }
  };

  return (
    <Dialog open={abierto} onOpenChange={(v) => { setAbierto(v); if (!v) { setNombre(""); setVo(""); setError(""); } }}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md shadow-violet-200">
          <Plus className="w-4 h-4" /> Nuevo Objetivo Web
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nuevo Objetivo Web</DialogTitle>
          <DialogDescription>Añade un dominio o URL para analizar sus tecnologías web.</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="web-nombre">Nombre</Label>
              <Input id="web-nombre" placeholder="Mi sitio web" value={nombre} onChange={(e) => setNombre(e.target.value)} required disabled={cargando} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="web-objetivo">Dominio o URL</Label>
              <Input id="web-objetivo" placeholder="example.com" value={vo} onChange={(e) => setVo(e.target.value)} required disabled={cargando} />
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-violet-50 border border-violet-200">
              <Globe className="w-4 h-4 text-violet-500 shrink-0" />
              <span className="text-xs text-violet-700">El tipo se configurará automáticamente como <strong>DOMINIO</strong></span>
            </div>
            {error && (<div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20">{error}</div>)}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAbierto(false)} disabled={cargando}>Cancelar</Button>
            <Button type="submit" disabled={cargando} className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700">
              {cargando ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DialogoResultadosTecnologias({ abierto, alCerrar, nombreObjetivo, pilaTecnologica }: {
  abierto: boolean; alCerrar: () => void; nombreObjetivo: string; pilaTecnologica: Record<string, unknown> | null;
}) {
  const tecs = obtenerTecs(pilaTecnologica);
  const tieneError = pilaTecnologica && typeof pilaTecnologica === "object" && "error" in pilaTecnologica;

  return (
    <Dialog open={abierto} onOpenChange={alCerrar}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white"><Globe className="w-4 h-4" /></div>
            <div><div>Tecnologías Detectadas</div><div className="text-sm font-normal text-slate-400 mt-0.5">{nombreObjetivo}</div></div>
          </DialogTitle>
        </DialogHeader>
        <div className="mt-4">
          {!pilaTecnologica ? (
            <div className="text-center py-12"><Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p className="text-slate-500 text-sm">No hay resultados disponibles.</p><p className="text-slate-400 text-xs mt-1">Ejecuta un escaneo Wappalyzer primero.</p></div>
          ) : tieneError ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm"><p className="font-semibold mb-1">Error durante el escaneo</p><p className="font-mono text-xs">{String((pilaTecnologica as any).error)}</p></div>
          ) : tecs.length === 0 ? (
            <div className="text-center py-12"><Search className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p className="text-slate-500 font-medium">No se detectaron tecnologías web</p><p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto">El escaneo finalizó pero Wappalyzer no detectó tecnologías.</p></div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-100">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold text-lg">{tecs.length}</div>
                <div><p className="text-sm font-semibold text-slate-700">Tecnologías detectadas</p><p className="text-xs text-slate-500">Resultados de Wappalyzer</p></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tecs.map((tec, i) => {
                  const cat = obtenerCat(tec.categorias);
                  const etiquetaCat = tec.categorias?.[0]?.nombre || "Otro";
                  return (
                    <div key={`${tec.nombre}-${i}`} className={`flex flex-col px-4 py-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] hover:shadow-md ${estilosBadge[i % estilosBadge.length]}`}>
                      <div className="flex items-center gap-2">
                        <IconoCat cat={cat} className="w-4 h-4 shrink-0 opacity-70" />
                        <span className="font-bold text-sm leading-tight">{tec.nombre}</span>
                        {tec.version && (<span className="ml-auto text-[10px] font-mono opacity-60 bg-black/5 px-1.5 py-0.5 rounded">v{tec.version}</span>)}
                      </div>
                      <span className="text-xs opacity-70 mt-1.5 leading-relaxed pl-6">{etiquetaCat}</span>
                    </div>
                  );
                })}
              </div>
              <details className="mt-2"><summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-600">Ver JSON completo</summary>
                <pre className="mt-2 bg-slate-900 text-green-400 text-xs rounded-lg p-4 overflow-auto max-h-48 whitespace-pre-wrap">{JSON.stringify(pilaTecnologica, null, 2)}</pre>
              </details>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function obtenerConfigEstado(estado: string | null) {
  const s = estado || "Pendiente";
  const m: Record<string, { etiqueta: string; punto: string; fondo: string }> = {
    Pendiente: { etiqueta: "Pendiente", punto: "bg-slate-400", fondo: "bg-slate-50 text-slate-600" },
    Escaneando: { etiqueta: "Escaneando...", punto: "bg-amber-400 animate-pulse", fondo: "bg-amber-50 text-amber-700" },
    Finalizado: { etiqueta: "Finalizado", punto: "bg-emerald-500", fondo: "bg-emerald-50 text-emerald-700" },
    Error: { etiqueta: "Error", punto: "bg-red-500", fondo: "bg-red-50 text-red-700" },
  };
  return m[s] || m.Pendiente;
}

export default function Wappalyzer() {
  const [objetivos, setObjetivos] = useState<Objetivo[]>([]);
  const [estaCargando, setEstaCargando] = useState(true);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [objetivoSeleccionado, setObjetivoSeleccionado] = useState<Objetivo | null>(null);
  const [resultadosAbierto, setResultadosAbierto] = useState(false);
  const [descargandoId, setDescargandoId] = useState<number | null>(null);
  const navegar = useNavigate();

  useEffect(() => { obtenerObjetivos(); const i = setInterval(obtenerObjetivos, 5000); return () => clearInterval(i); }, []);

  const mostrarNotificacion = (msg: string, tipo: "success" | "error" = "success") => {
    const id = Date.now();
    setNotificaciones((p) => [...p, { id, mensaje: msg, tipo }]);
    setTimeout(() => setNotificaciones((p) => p.filter((n) => n.id !== id)), 4000);
  };
  const obtenerToken = (): string | null => { const t = localStorage.getItem("token_acceso"); if (!t) navegar("/inicio-sesion"); return t; };

  const obtenerObjetivos = async () => {
    const token = obtenerToken(); if (!token) return;
    try {
      const r = await axios.get("http://localhost:8000/api/v1/objetivos/?categoria_escaneo=whatweb", { headers: { Authorization: `Bearer ${token}` } });
      setObjetivos(r.data);
    } catch (err: any) { if (err.response?.status === 401) { localStorage.removeItem("token_acceso"); navegar("/inicio-sesion"); }
    } finally { setEstaCargando(false); }
  };

  const manejarEscaneo = async (o: Objetivo) => {
    const token = obtenerToken(); if (!token) return;
    try {
      await axios.post(`http://localhost:8000/api/v1/objetivos/${o.id}/escaneo/web`, {}, { headers: { Authorization: `Bearer ${token}` } });
      mostrarNotificacion(`Escaneo Wappalyzer iniciado para "${o.nombre}"`, "success"); await obtenerObjetivos();
    } catch { mostrarNotificacion(`Error al iniciar escaneo de "${o.nombre}"`, "error"); }
  };

  const manejarEliminacion = async (o: Objetivo) => {
    if (!window.confirm(`¿Eliminar el objetivo "${o.nombre}"?`)) return;
    const token = obtenerToken(); if (!token) return;
    try {
      await axios.delete(`http://localhost:8000/api/v1/objetivos/${o.id}`, { headers: { Authorization: `Bearer ${token}` } });
      mostrarNotificacion(`Objetivo "${o.nombre}" eliminado`); await obtenerObjetivos();
    } catch { mostrarNotificacion(`Error al eliminar "${o.nombre}"`, "error"); }
  };

  const manejarDescargarPdf = async (o: Objetivo) => {
    const token = obtenerToken(); if (!token) return;
    setDescargandoId(o.id);
    try {
      const res = await axios.get(`http://localhost:8000/api/v1/objetivos/${o.id}/reporte`, { headers: { Authorization: `Bearer ${token}` }, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const enlace = document.createElement("a"); enlace.href = url;
      const nombreSeguro = o.nombre.replace(/[^a-z0-9]/gi, "_");
      const nombreArchivo = `reporte_${nombreSeguro}.pdf`;
      enlace.setAttribute("download", nombreArchivo); enlace.download = nombreArchivo;
      document.body.appendChild(enlace); enlace.click(); document.body.removeChild(enlace);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error: any) {
      let msg = `Error al descargar el PDF de "${o.nombre}"`;
      if (error.response?.data instanceof Blob) { try { const j = JSON.parse(await error.response.data.text()); if (j.detail) msg = j.detail; } catch {} }
      else if (error.response?.data?.detail) msg = error.response.data.detail;
      mostrarNotificacion(msg, "error");
    } finally { setDescargandoId(null); }
  };

  const estaEscaneando = (o: Objetivo) => o.estado === "Escaneando";
  const estaFinalizado = (o: Objetivo) => o.estado === "Finalizado" || o.estado === "Error";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-violet-50/40 via-slate-50 to-indigo-50/40">
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
        {notificaciones.map((notif) => (
          <div key={notif.id} className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${notif.tipo === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>{notif.mensaje}</div>
        ))}
      </div>

      {objetivoSeleccionado && (
        <DialogoResultadosTecnologias abierto={resultadosAbierto} alCerrar={() => setResultadosAbierto(false)}
          nombreObjetivo={objetivoSeleccionado.nombre} pilaTecnologica={objetivoSeleccionado.pila_tecnologica} />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-200"><Globe className="w-6 h-6" /></div>
            <div><h1 className="text-2xl font-bold text-slate-800">Tecnologías Web</h1><p className="text-sm text-slate-500 mt-0.5">Detecta frameworks, CMS, servidores y más con Wappalyzer</p></div>
          </div>
          <DialogoCrearObjetivoWeb alCrear={obtenerObjetivos} />
        </div>

        {estaCargando ? (
          <div className="flex flex-col items-center justify-center py-20"><Loader2 className="w-8 h-8 text-violet-500 animate-spin mb-3" /><p className="text-slate-500">Cargando objetivos...</p></div>
        ) : objetivos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-100 text-violet-500 mb-4"><Globe className="w-8 h-8" /></div>
            <p className="text-slate-600 font-medium">No hay objetivos registrados</p>
            <p className="text-slate-400 text-sm mt-1">Haz clic en "Nuevo Objetivo Web" para empezar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {objetivos.map((objetivo) => {
              const ce = obtenerConfigEstado(objetivo.estado);
              const escaneando = estaEscaneando(objetivo);
              const tecs = obtenerTecs(objetivo.pila_tecnologica);
              const conteo = tecs.length;
              return (
                <Card key={objetivo.id} className="group relative overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 hover:border-violet-200">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 min-w-0 flex-1">
                        <CardTitle className="text-base truncate">{objetivo.nombre}</CardTitle>
                        <CardDescription className="font-mono text-xs truncate">{objetivo.valor_objetivo}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${ce.fondo}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${ce.punto}`} />{ce.etiqueta}
                        </div>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50" onClick={() => manejarEliminacion(objetivo)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {conteo > 0 && (
                      <div className="mb-4">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">{conteo} tecnologías detectadas</p>
                        <div className="flex flex-wrap gap-1.5">
                          {tecs.slice(0, 5).map((tec, i) => (
                            <span key={`${tec.nombre}-${i}`} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${estilosBadge[i % estilosBadge.length]}`}>
                              <IconoCat cat={obtenerCat(tec.categorias)} className="w-3 h-3 opacity-60" />{tec.nombre}
                              {tec.version && (<span className="opacity-60">v{tec.version}</span>)}
                            </span>
                          ))}
                          {conteo > 5 && (<span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">+{conteo - 5} más</span>)}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {escaneando ? (
                        <Button size="sm" variant="outline" disabled className="flex-1 gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" />Escaneando...</Button>
                      ) : (
                        <>
                          <Button size="sm" className="flex-1 gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm" onClick={() => manejarEscaneo(objetivo)}>
                            {conteo > 0 ? (<RefreshCw className="w-3.5 h-3.5" />) : (<Search className="w-3.5 h-3.5" />)}
                            {conteo > 0 ? "Re-escanear" : "Escanear"}
                          </Button>
                          {estaFinalizado(objetivo) && (
                            <>
                              <Button size="sm" variant="outline" className="gap-2 border-slate-200 text-slate-700 hover:bg-slate-50" onClick={() => manejarDescargarPdf(objetivo)} disabled={descargandoId === objetivo.id} title="Descargar PDF">
                                {descargandoId === objetivo.id ? (<Loader2 className="w-3.5 h-3.5 animate-spin" />) : (<FileDown className="w-3.5 h-3.5" />)}
                              </Button>
                              <Button size="sm" variant="outline" className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50" onClick={() => { setObjetivoSeleccionado(objetivo); setResultadosAbierto(true); }}>
                                <Eye className="w-3.5 h-3.5" />Ver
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
