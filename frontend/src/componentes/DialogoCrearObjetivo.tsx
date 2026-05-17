import { useState } from 'react'
import axios from 'axios'
import { Button } from './ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from './ui/dialog'
import { Input } from './ui/input'
import { Label } from './ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from './ui/select'

interface PropiedadesDialogoCrearObjetivo {
    alCrearObjetivo: () => void
    categoriaEscaneo?: string
}

export default function DialogoCrearObjetivo({ alCrearObjetivo, categoriaEscaneo = 'nmap' }: PropiedadesDialogoCrearObjetivo) {
    const [abierto, setAbierto] = useState(false)
    const [nombre, setNombre] = useState('')
    const [valorObjetivo, setValorObjetivo] = useState('')
    const [tipo, setTipo] = useState<string>('')
    const [estaCargando, setEstaCargando] = useState(false)
    const [error, setError] = useState('')

    const manejarEnvio = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setEstaCargando(true)

        try {
            const token = localStorage.getItem('token_acceso')

            if (!token) {
                setError('No hay sesión activa')
                return
            }

            await axios.post(
                'http://localhost:8000/api/v1/objetivos/',
                {
                    nombre,
                    valor_objetivo: valorObjetivo,
                    tipo,
                    categoria_escaneo: categoriaEscaneo,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            )

            setAbierto(false)
            reiniciarFormulario()
            alCrearObjetivo()
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Error al crear el objetivo')
        } finally {
            setEstaCargando(false)
        }
    }

    const reiniciarFormulario = () => {
        setNombre('')
        setValorObjetivo('')
        setTipo('')
        setError('')
    }

    const manejarCambioAbierto = (nuevoAbierto: boolean) => {
        setAbierto(nuevoAbierto)
        if (!nuevoAbierto) {
            reiniciarFormulario()
        }
    }

    return (
        <Dialog open={abierto} onOpenChange={manejarCambioAbierto}>
            <DialogTrigger asChild>
                <Button>+ Nuevo Objetivo</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Crear Nuevo Objetivo</DialogTitle>
                    <DialogDescription>
                        Añade un nuevo objetivo para escanear. Los campos son obligatorios.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={manejarEnvio}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="nombre">Nombre</Label>
                            <Input
                                id="nombre"
                                placeholder="Mi objetivo"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                required
                                disabled={estaCargando}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="objetivo">Objetivo (IP/Dominio)</Label>
                            <Input
                                id="objetivo"
                                placeholder="example.com o 192.168.1.1"
                                value={valorObjetivo}
                                onChange={(e) => setValorObjetivo(e.target.value)}
                                required
                                disabled={estaCargando}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="tipo">Tipo</Label>
                            <Select
                                value={tipo}
                                onValueChange={setTipo}
                                required
                                disabled={estaCargando}
                            >
                                <SelectTrigger id="tipo">
                                    <SelectValue placeholder="Selecciona un tipo" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IP">IP</SelectItem>
                                    <SelectItem value="DOMINIO">DOMINIO</SelectItem>
                                    <SelectItem value="CIDR">CIDR</SelectItem>
                                </SelectContent>
                            </Select>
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
                            onClick={() => setAbierto(false)}
                            disabled={estaCargando}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={estaCargando || !tipo}>
                            {estaCargando ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
