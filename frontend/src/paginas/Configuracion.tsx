import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Settings,
  Zap,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/componentes/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/componentes/ui/card";
import { Label } from "@/componentes/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/componentes/ui/select";

interface ConfiguracionSistema {
  id: number;
  velocidad_nmap: string;
}

interface Notificacion {
  id: number;
  mensaje: string;
  tipo: "success" | "error";
}

const VELOCIDADES_NMAP = [
  {
    valor: "-T3",
    etiqueta: "T3 — Normal",
    descripcion: "Velocidad estándar, equilibrado",
  },
  {
    valor: "-T4",
    etiqueta: "T4 — Rápido",
    descripcion: "Recomendado para redes rápidas",
  },
  {
    valor: "-T5",
    etiqueta: "T5 — Locura",
    descripcion: "Velocidad máxima, puede perder resultados",
  },
];

export default function PaginaConfiguracion() {
  const [configuracion, setConfiguracion] = useState<ConfiguracionSistema | null>(null);
  const [velocidadNmap, setVelocidadNmap] = useState("-T4");
  const [estaCargando, setEstaCargando] = useState(true);
  const [estaGuardando, setEstaGuardando] = useState(false);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);

  const navegar = useNavigate();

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

  useEffect(() => {
    obtenerConfiguracion();
  }, []);

  const obtenerConfiguracion = async () => {
    const token = obtenerToken();
    if (!token) return;
    try {
      const respuesta = await axios.get("http://localhost:8000/api/v1/configuracion/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const datos: ConfiguracionSistema = respuesta.data;
      setConfiguracion(datos);
      setVelocidadNmap(datos.velocidad_nmap);
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token_acceso");
        navegar("/inicio-sesion");
      } else {
        mostrarNotificacion("Error al cargar la configuración", "error");
      }
    } finally {
      setEstaCargando(false);
    }
  };

  const manejarGuardar = async () => {
    const token = obtenerToken();
    if (!token) return;
    setEstaGuardando(true);
    try {
      const respuesta = await axios.put(
        "http://localhost:8000/api/v1/configuracion/",
        { velocidad_nmap: velocidadNmap },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setConfiguracion(respuesta.data);
      mostrarNotificacion("Configuración guardada correctamente", "success");
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token_acceso");
        navegar("/inicio-sesion");
      } else {
        mostrarNotificacion("Error al guardar la configuración", "error");
      }
    } finally {
      setEstaGuardando(false);
    }
  };

  const hayCambios = configuracion ? configuracion.velocidad_nmap !== velocidadNmap : false;

  if (estaCargando) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Cargando configuración...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
        {notificaciones.map((notif) => (
          <div
            key={notif.id}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all duration-300 ${
              notif.tipo === "success"
                ? "bg-green-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            {notif.tipo === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {notif.mensaje}
          </div>
        ))}
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Configuración</h1>
            <p className="text-sm text-slate-500">
              Ajusta los parámetros de tus escáneres
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-100 text-blue-700">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg">Nmap — Velocidad</CardTitle>
                  <CardDescription>
                    Configura la velocidad del escaneo de puertos y servicios
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Label
                  htmlFor="velocidad-nmap"
                  className="text-sm font-medium text-slate-700"
                >
                  Plantilla de velocidad
                </Label>
                <Select value={velocidadNmap} onValueChange={setVelocidadNmap}>
                  <SelectTrigger id="velocidad-nmap" className="w-full">
                    <SelectValue placeholder="Selecciona una velocidad" />
                  </SelectTrigger>
                  <SelectContent>
                    {VELOCIDADES_NMAP.map((vel) => (
                      <SelectItem key={vel.valor} value={vel.valor}>
                        {vel.etiqueta}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-400">
                  {
                    VELOCIDADES_NMAP.find((v) => v.valor === velocidadNmap)
                      ?.descripcion
                  }
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end pt-2">
            <Button
              onClick={manejarGuardar}
              disabled={estaGuardando || !hayCambios}
              className="gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-md px-6"
              size="lg"
            >
              {estaGuardando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {estaGuardando ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
