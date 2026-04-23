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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Target {
  id: number;
  name: string;
  target_value: string;
  type: string;
  status: string | null;
  scan_category: string;
}

interface GroupedObjective {
  objective: string;
  name: string;
  type: string;
  hasNmap: boolean;
  hasWappalyzer: boolean;
}

export default function Reports() {
  const [objectives, setObjectives] = useState<GroupedObjective[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingObjective, setDownloadingObjective] = useState<
    string | null
  >(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchFinishedTargets();
  }, []);

  const fetchFinishedTargets = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const response = await axios.get(
        "http://localhost:8000/api/v1/targets/",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const finished = response.data.filter(
        (t: Target) => t.status === "Finalizado",
      );

      const grouped = new Map<string, GroupedObjective>();
      finished.forEach((t: Target) => {
        if (!grouped.has(t.target_value)) {
          grouped.set(t.target_value, {
            objective: t.target_value,
            name: t.name,
            type: t.type,
            hasNmap: false,
            hasWappalyzer: false,
          });
        }
        const group = grouped.get(t.target_value)!;
        if (t.scan_category === "nmap") group.hasNmap = true;
        if (t.scan_category === "whatweb" || t.scan_category === "wappalyzer")
          group.hasWappalyzer = true;
      });

      setObjectives(Array.from(grouped.values()));
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (obj: GroupedObjective) => {
    const token = localStorage.getItem("access_token");
    if (!token) return;
    setDownloadingObjective(obj.objective);
    try {
      const res = await axios.get(
        `http://localhost:8000/api/v1/targets/unified-report/pdf?objective=${encodeURIComponent(obj.objective)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      const safename = obj.objective.replace(/[^a-z0-9]/gi, "_");
      const filename = `report_${safename}.pdf`;
      link.setAttribute("download", filename);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error: any) {
      console.error("Error downloading report", error);
      let errorMessage = "No se pudo descargar el reporte unificado.";

      if (error.response && error.response.data instanceof Blob) {
        try {
          const textData = await error.response.data.text();
          const jsonObj = JSON.parse(textData);
          if (jsonObj.detail) errorMessage = jsonObj.detail;
        } catch (e) {}
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      }

      alert(errorMessage);
    } finally {
      setDownloadingObjective(null);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100 py-8">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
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

        {/* Content */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
            <p className="text-slate-500">Cargando reportes disponibles...</p>
          </div>
        ) : objectives.length === 0 ? (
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
            {objectives.map((obj) => (
              <Card
                key={obj.objective}
                className="group overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col"
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 min-w-0 flex-1">
                      <CardTitle className="text-base truncate pr-2">
                        {obj.name}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs truncate">
                        {obj.objective}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    {obj.hasNmap && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-100">
                        <Server className="w-3.5 h-3.5" /> Nmap
                      </div>
                    )}
                    {obj.hasWappalyzer && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-violet-50 text-violet-700 text-xs font-medium rounded-md border border-violet-100">
                        <Globe className="w-3.5 h-3.5" /> Wappalyzer
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-0 mt-auto">
                  <Button
                    onClick={() => handleDownload(obj)}
                    disabled={downloadingObjective === obj.objective}
                    className="w-full gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm"
                  >
                    {downloadingObjective === obj.objective ? (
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
