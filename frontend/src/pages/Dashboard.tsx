import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import CreateTargetDialog from '@/components/CreateTargetDialog'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

interface Target {
    id: number
    name: string
    target_value: string
    type: string
    status: string | null
}

export default function Dashboard() {
    const [targets, setTargets] = useState<Target[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        fetchTargets()
    }, [])

    const fetchTargets = async () => {
        try {
            const token = localStorage.getItem('access_token')

            if (!token) {
                navigate('/login')
                return
            }

            const response = await axios.get('http://localhost:8000/api/v1/targets/', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            setTargets(response.data)
            setError('')
        } catch (err: any) {
            if (err.response?.status === 401) {
                // Token inválido o expirado, redirigir al login
                localStorage.removeItem('access_token')
                navigate('/login')
            } else {
                setError('Error al cargar los objetivos')
                console.error('Error fetching targets:', err)
            }
        } finally {
            setIsLoading(false)
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('access_token')
        navigate('/login')
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Navbar */}
            <nav className="bg-white border-b shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <h1 className="text-2xl font-bold text-slate-800">
                            Vulnerability Manager
                        </h1>
                        <Button
                            onClick={handleLogout}
                            variant="outline"
                        >
                            Cerrar Sesión
                        </Button>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white rounded-lg shadow-md p-6">
                    {/* Header with New Button */}
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold text-slate-800">
                            Objetivos
                        </h2>
                        <CreateTargetDialog onTargetCreated={fetchTargets} />
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20 mb-4">
                            {error}
                        </div>
                    )}

                    {/* Loading State */}
                    {isLoading ? (
                        <div className="text-center py-8 text-slate-600">
                            Cargando objetivos...
                        </div>
                    ) : targets.length === 0 ? (
                        <div className="text-center py-8 text-slate-600">
                            No hay objetivos registrados. Haz clic en "+ Nuevo Objetivo" para agregar uno.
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
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {targets.map((target) => (
                                        <TableRow key={target.id}>
                                            <TableCell className="font-medium">
                                                {target.id}
                                            </TableCell>
                                            <TableCell>{target.name}</TableCell>
                                            <TableCell className="font-mono text-sm">
                                                {target.target_value}
                                            </TableCell>
                                            <TableCell>
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                    {target.type}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${target.status === 'active'
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                    }`}>
                                                    {target.status || 'Pendiente'}
                                                </span>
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
    )
}
