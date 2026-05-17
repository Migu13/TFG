import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FileDown, Loader2 } from "lucide-react";
import DialogoCrearObjetivo from "@/componentes/DialogoCrearObjetivo";
import DialogoResultadosEscaneo from "@/componentes/DialogoResultadosEscaneo";
import { Button } from "@/componentes/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/componentes/ui/table";

interface Objetivo {
  id: number;
  nombre: string;
  valor_objetivo: string;
  tipo: string;
  estado: string | null;
  resultados_escaneo: Record<string, unknown> | null;
}

interface Notificacion {
  id: number;
  mensaje: string;
  tipo: "success" | "error";
}

export default function PanelPrincipal() {
  const [objetivos, setObjetivos] = useState<Objetivo[]>([]);
  const [estaCargando, setEstaCargando] = useState(true);
  const [error, setError] = useState("");
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [objetivoSeleccionado, setObjetivoSeleccionado] = useState<Objetivo | null>(null);
  const [resultadosAbierto, setResultadosAbierto] = useState(false);
  const [descargandoId, setDescargandoId] = useState<number | null>(null);

  const navegar = useNavigate();

  useEffect(() => {
    const intervalo = setInterval(() => {
      obtenerObjetivos();
    }, 5000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    obtenerObjetivos();
  }, []);

  const mostrarNotificacion = (
    mensaje: string,
    tipo: "success" | "error" = "success",
  ) => {
    const id = Date.now();
    setNotificaciones((prev) => [...prev, { id, mensaje, tipo }]);
    setTimeout(
      () => setNotificaciones((prev) => prev.filter((n) => n.id !== id)),
      4000,
    );
  };

  const obtenerToken = (): string | null => {
    const token = localStorage.getItem("token_acceso");
    if (!token) {
      navegar("/inicio-sesion");
    }
    return token;
  };

  const obtenerObjetivos = async () => {
    const token = obtenerToken();
    if (!token) return;
    try {
      const respuesta = await axios.get(
        "http://localhost:8000/api/v1/objetivos/?categoria_escaneo=nmap",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setObjetivos(respuesta.data);
      setError("");
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token_acceso");
        navegar("/inicio-sesion");
      } else {
        setError("Error al cargar los objetivos");
      }
    } finally {
      setEstaCargando(false);
    }
  };

  const manejarEscaneo = async (objetivo: Objetivo) => {
    const token = obtenerToken();
    if (!token) return;
    try {
      await axios.post(
        `http://localhost:8000/api/v1/objetivos/${objetivo.id}/escaneo`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      );
      mostrarNotificacion(`Escaneo iniciado para "${objetivo.nombre}"`, "success");
      await obtenerObjetivos();
    } catch {
      mostrarNotificacion(`Error al iniciar escaneo de "${objetivo.nombre}"`, "error");
    }
  };

  const manejarEliminacion = async (objetivo: Objetivo) => {
    if (
      !window.confirm(
        `¿Eliminar el objetivo "${objetivo.nombre}"? Esta acción no se puede deshacer.`,
      )
    )
      return;
    const token = obtenerToken();
    if (!token) return;
    try {
      await axios.delete(`http://localhost:8000/api/v1/objetivos/${objetivo.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      mostrarNotificacion(`Objetivo "${objetivo.nombre}" eliminado`, "success");
      await obtenerObjetivos();
    } catch {
      mostrarNotificacion(`Error al eliminar "${objetivo.nombre}"`, "error");
    }
  };

  const manejarVerResultados = (objetivo: Objetivo) => {
    setObjetivoSeleccionado(objetivo);
    setResultadosAbierto(true);
  };

  const manejarDescargarPdf = async (objetivo: Objetivo) => {
    const token = obtenerToken();
    if (!token) return;
    setDescargandoId(objetivo.id);
    try {
      const res = await axios.get(
        `http://localhost:8000/api/v1/objetivos/${objetivo.id}/reporte`,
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
      const nombreSeguro = objetivo.nombre.replace(/[^a-z0-9]/gi, "_");
      const nombreArchivo = `reporte_${nombreSeguro}.pdf`;
      enlace.setAttribute("download", nombreArchivo);
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error: any) {
      let mensajeError = `Error al descargar el PDF de "${objetivo.nombre}"`;
      if (error.response && error.response.data instanceof Blob) {
        try {
          const textoData = await error.response.data.text();
          const jsonObj = JSON.parse(textoData);
          if (jsonObj.detail) mensajeError = jsonObj.detail;
        } catch (e) {}
      } else if (error.response?.data?.detail) {
        mensajeError = error.response.data.detail;
      }
      setError(mensajeError);
    } finally {
      setDescargandoId(null);
    }
  };

  const obtenerBadgeEstado = (estado: string | null) => {
    const s = estado || "Pendiente";
    const estilos: Record<string, string> = {
      Pendiente: "bg-gray-100 text-gray-700",
      Escaneando: "bg-yellow-100 text-yellow-800 animate-pulse",
      Finalizado: "bg-green-100 text-green-800",
      Error: "bg-red-100 text-red-700",
    };
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${estilos[s] ?? "bg-gray-100 text-gray-700"}`}
      >
        {s}
      </span>
    );
  };

  const estaEscaneando = (o: Objetivo) => o.estado === "Escaneando";
  const estaFinalizado = (o: Objetivo) => o.estado === "Finalizado";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
        {notificaciones.map((notif) => (
          <div
            key={notif.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${notif.tipo === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}
          >
            {notif.mensaje}
          </div>
        ))}
      </div>

      {objetivoSeleccionado && (
        <DialogoResultadosEscaneo
          abierto={resultadosAbierto}
          alCerrar={() => setResultadosAbierto(false)}
          nombreObjetivo={objetivoSeleccionado.nombre}
          resultadosEscaneo={objetivoSeleccionado.resultados_escaneo}
        />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-slate-800">Objetivos</h2>
            <DialogoCrearObjetivo alCrearObjetivo={obtenerObjetivos} />
          </div>

          {error && (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20 mb-4">
              {error}
            </div>
          )}

          {estaCargando ? (
            <div className="text-center py-8 text-slate-600">
              Cargando objetivos...
            </div>
          ) : objetivos.length === 0 ? (
            <div className="text-center py-8 text-slate-600">
              No hay objetivos registrados. Haz clic en "+ Nuevo Objetivo" para
              agregar uno.
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">ID</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Objetivo (IP/Dominio)</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {objetivos.map((objetivo, indice) => (
                    <TableRow key={objetivo.id}>
                      <TableCell className="font-medium">{indice + 1}</TableCell>
                      <TableCell>{objetivo.nombre}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {objetivo.valor_objetivo}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {objetivo.tipo}
                        </span>
                      </TableCell>
                      <TableCell>{obtenerBadgeEstado(objetivo.estado)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {estaEscaneando(objetivo) && (
                            <Button size="sm" variant="outline" disabled>
                              Escaneando...
                            </Button>
                          )}
                          {estaFinalizado(objetivo) && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                                onClick={() => manejarDescargarPdf(objetivo)}
                                disabled={descargandoId === objetivo.id}
                                title="Descargar PDF"
                              >
                                {descargandoId === objetivo.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileDown className="w-3.5 h-3.5" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-green-500 text-green-700 hover:bg-green-50"
                                onClick={() => manejarVerResultados(objetivo)}
                              >
                                Ver Resultados
                              </Button>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => manejarEscaneo(objetivo)}
                              >
                                Re-escanear
                              </Button>
                            </>
                          )}
                          {!estaEscaneando(objetivo) && !estaFinalizado(objetivo) && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => manejarEscaneo(objetivo)}
                            >
                              Escanear
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => manejarEliminacion(objetivo)}
                          >
                            Eliminar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
