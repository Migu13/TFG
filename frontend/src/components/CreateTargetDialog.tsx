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

interface CreateTargetDialogProps {
    onTargetCreated: () => void
}

export default function CreateTargetDialog({ onTargetCreated }: CreateTargetDialogProps) {
    const [open, setOpen] = useState(false)
    const [name, setName] = useState('')
    const [targetValue, setTargetValue] = useState('')
    const [type, setType] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const token = localStorage.getItem('access_token')

            if (!token) {
                setError('No hay sesión activa')
                return
            }

            await axios.post(
                'http://localhost:8000/api/v1/targets/',
                {
                    name,
                    target_value: targetValue,
                    type,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            )

            // Success: Close dialog and reset form
            setOpen(false)
            resetForm()
            // Trigger parent to reload the targets
            onTargetCreated()
        } catch (err: any) {
            console.error('Error creating target:', err)
            setError(err.response?.data?.detail || 'Error al crear el objetivo')
        } finally {
            setIsLoading(false)
        }
    }

    const resetForm = () => {
        setName('')
        setTargetValue('')
        setType('')
        setError('')
    }

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen)
        if (!newOpen) {
            resetForm()
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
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
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Nombre</Label>
                            <Input
                                id="name"
                                placeholder="Mi objetivo"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                disabled={isLoading}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="target">Objetivo (IP/Dominio)</Label>
                            <Input
                                id="target"
                                placeholder="example.com o 192.168.1.1"
                                value={targetValue}
                                onChange={(e) => setTargetValue(e.target.value)}
                                required
                                disabled={isLoading}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="type">Tipo</Label>
                            <Select
                                value={type}
                                onValueChange={setType}
                                required
                                disabled={isLoading}
                            >
                                <SelectTrigger id="type">
                                    <SelectValue placeholder="Selecciona un tipo" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IP">IP</SelectItem>
                                    <SelectItem value="DOMAIN">DOMAIN</SelectItem>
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
                            onClick={() => setOpen(false)}
                            disabled={isLoading}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isLoading || !type}>
                            {isLoading ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
