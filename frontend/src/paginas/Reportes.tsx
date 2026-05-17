import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FileBarChart,
  Loader2,
  Download,
  Globe,
  Server,
  FileText,
} from "lucide-react";
import { Button } from "@/componentes/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/componentes/ui/card";

interface Objetivo {
  id: number;
  nombre: string;
  valor_objetivo: string;
  tipo: string;
  estado: string | null;
  categoria_escaneo: string;
}

interface ObjetivoAgrupado {
  valorObjetivo: string;
  nombre: string;
  tipo: string;
  tieneNmap: boolean;
  tieneWappalyzer: boolean;
}

export default function Reportes() {
  const [objetivos, setObjetivos] = useState<ObjetivoAgrupado[]>([]);
  const [estaCargando, setEstaCargando] = useState(true);
  const [descargandoObjetivo, setDescargandoObjetivo] = useState<
    string | null
  >(null);
  const navegar = useNavigate();

  useEffect(() => {
    obtenerObjetivosFinalizados();
  }, []);

  const obtenerObjetivosFinalizados = async () => {
    const token = localStorage.getItem("token_acceso");
    if (!token) {
      navegar("/inicio-sesion");
      return;
    }
    try {
      const respuesta = await axios.get(
        "http://localhost:8000/api/v1/objetivos/",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const finalizados = respuesta.data.filter(
        (o: Objetivo) => o.estado === "Finalizado",
      );

      const agrupados = new Map<string, ObjetivoAgrupado>();
      finalizados.forEach((o: Objetivo) => {
        if (!agrupados.has(o.valor_objetivo)) {
          agrupados.set(o.valor_objetivo, {
            valorObjetivo: o.valor_objetivo,
            nombre: o.nombre,
            tipo: o.tipo,
            tieneNmap: false,
            tieneWappalyzer: false,
          });
        }
        const grupo = agrupados.get(o.valor_objetivo)!;
        if (o.categoria_escaneo === "nmap") grupo.tieneNmap = true;
        if (o.categoria_escaneo === "whatweb" || o.categoria_escaneo === "wappalyzer")
          grupo.tieneWappalyzer = true;
      });

      setObjetivos(Array.from(agrupados.values()));
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token_acceso");
        navegar("/inicio-sesion");
      }
    } finally {
      setEstaCargando(false);
    }
  };

  const manejarDescarga = async (obj: ObjetivoAgrupado) => {
    const token = localStorage.getItem("token_acceso");
    if (!token) return;
    setDescargandoObjetivo(obj.valorObjetivo);
    try {
      const res = await axios.get(
        `http://localhost:8000/api/v1/objetivos/reporte-unificado/pdf?objetivo_valor=${encodeURIComponent(obj.valorObjetivo)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" }),
      );
      const enlace = document.createElement("a");
      enlace.href = url;
      const nombreSeguro = obj.valorObjetivo.replace(/[^a-z0-9]/gi, "_");
      const nombreArchivo = `reporte_${nombreSeguro}.pdf`;
      enlace.setAttribute("download", nombreArchivo);
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error: any) {
      console.error("Error descargando reporte", error);
      let mensajeError = "No se pudo descargar el reporte unificado.";

      if (error.response && error.response.data instanceof Blob) {
        try {
          const textoData = await error.response.data.text();
          const jsonObj = JSON.parse(textoData);
          if (jsonObj.detail) mensajeError = jsonObj.detail;
        } catch (e) {}
      } else if (error.response?.data?.detail) {
        mensajeError = error.response.data.detail;
      }

      alert(mensajeError);
    } finally {
      setDescargandoObjetivo(null);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100 py-8">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-200">
              <FileBarChart className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Reportes PDF
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Genera informes unificados de tus objetivos
              </p>
            </div>
          </div>
        </div>

        {estaCargando ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
            <p className="text-slate-500">Cargando reportes disponibles...</p>
          </div>
        ) : objetivos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-sm border border-slate-200 border-dashed">
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <p className="text-slate-600 font-medium">
              No hay objetivos finalizados
            </p>
            <p className="text-slate-400 text-sm mt-1 max-w-sm text-center">
              Debes realizar al menos un escaneo (Nmap o Wappalyzer) y esperar a
              que finalice para generar un reporte.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {objetivos.map((obj) => (
              <Card
                key={obj.valorObjetivo}
                className="group overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col"
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 min-w-0 flex-1">
                      <CardTitle className="text-base truncate pr-2">
                        {obj.nombre}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs truncate">
                        {obj.valorObjetivo}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    {obj.tieneNmap && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-100">
                        <Server className="w-3.5 h-3.5" /> Nmap
                      </div>
                    )}
                    {obj.tieneWappalyzer && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-violet-50 text-violet-700 text-xs font-medium rounded-md border border-violet-100">
                        <Globe className="w-3.5 h-3.5" /> Wappalyzer
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-0 mt-auto">
                  <Button
                    onClick={() => manejarDescarga(obj)}
                    disabled={descargandoObjetivo === obj.valorObjetivo}
                    className="w-full gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm"
                  >
                    {descargandoObjetivo === obj.valorObjetivo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generando PDF Unificado...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        Descargar PDF Unificado
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
