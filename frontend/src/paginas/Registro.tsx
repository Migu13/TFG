import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/componentes/ui/card";
import { Input } from "@/componentes/ui/input";
import { Label } from "@/componentes/ui/label";
import { Button } from "@/componentes/ui/button";

export default function Registro() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [estaCargando, setEstaCargando] = useState(false);
  const navegar = useNavigate();

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setExito("");

    if (contrasena !== confirmarContrasena) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (contrasena.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setEstaCargando(true);

    try {
      await axios.post("http://localhost:8000/api/v1/usuarios/registro", {
        correo,
        contrasena,
      });

      setExito(
        "¡Cuenta creada con éxito! Redirigiendo al inicio de sesión...",
      );

      setTimeout(() => {
        navegar("/inicio-sesion");
      }, 2000);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Error al crear la cuenta. Inténtalo de nuevo.",
      );
    } finally {
      setEstaCargando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-bold tracking-tight">
            Crear Cuenta
          </CardTitle>
          <CardDescription className="text-base">
            Regístrate para acceder a Vulnerability Manager
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={manejarEnvio} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="registro-correo">Email</Label>
              <Input
                id="registro-correo"
                type="email"
                placeholder="tu@email.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
                disabled={estaCargando}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registro-contrasena">Contraseña</Label>
              <Input
                id="registro-contrasena"
                type="password"
                placeholder="••••••••"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                required
                disabled={estaCargando}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registro-confirmar-contrasena">
                Confirmar Contraseña
              </Label>
              <Input
                id="registro-confirmar-contrasena"
                type="password"
                placeholder="••••••••"
                value={confirmarContrasena}
                onChange={(e) => setConfirmarContrasena(e.target.value)}
                required
                disabled={estaCargando}
              />
            </div>
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20">
                {error}
              </div>
            )}
            {exito && (
              <div className="bg-green-50 text-green-700 text-sm p-3 rounded-md border border-green-200">
                {exito}
              </div>
            )}
            <Button type="submit" className="w-full" disabled={estaCargando}>
              {estaCargando ? "Creando cuenta..." : "Crear Cuenta"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <Link
              to="/inicio-sesion"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
