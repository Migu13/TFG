import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { FileDown, Loader2 } from 'lucide-react'
import CreateTargetDialog from '@/components/CreateTargetDialog'
import ScanResultsDialog from '@/components/ScanResultsDialog'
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
    scan_results: Record<string, unknown> | null
}

interface Toast {
    id: number
    message: string
    type: 'success' | 'error'
}

export default function Dashboard() {
    const [targets, setTargets] = useState<Target[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [toasts, setToasts] = useState<Toast[]>([])
    const [selectedTarget, setSelectedTarget] = useState<Target | null>(null)
    const [isResultsOpen, setIsResultsOpen] = useState(false)
    const [downloadingId, setDownloadingId] = useState<number | null>(null)

    const navigate = useNavigate()

    useEffect(() => {
        const intervalo = setInterval(() => {
            fetchTargets()
        }, 5000)
        return () => clearInterval(intervalo)
    }, [])

    useEffect(() => {
        fetchTargets()
    }, [])

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        const id = Date.now()
        setToasts(prev => [...prev, { id, message, type }])
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
    }

    const getToken = (): string | null => {
        const token = localStorage.getItem('access_token')
        if (!token) { navigate('/login') }
        return token
    }

    const fetchTargets = async () => {
        const token = getToken()
        if (!token) return
        try {
            const response = await axios.get('http://localhost:8000/api/v1/targets/?scan_category=nmap', {
                headers: { Authorization: `Bearer ${token}` },
            })
            setTargets(response.data)
            setError('')
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            } else {
                setError('Error al cargar los objetivos')
            }
        } finally {
            setIsLoading(false)
        }
    }

    const handleScan = async (target: Target) => {
        const token = getToken()
        if (!token) return
        try {
            await axios.post(
                `http://localhost:8000/api/v1/targets/${target.id}/scan`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            )
            showToast(`Escaneo iniciado para "${target.name}"`, 'success')
            await fetchTargets()
        } catch {
            showToast(`Error al iniciar escaneo de "${target.name}"`, 'error')
        }
    }

    const handleDelete = async (target: Target) => {
        if (!window.confirm(`¿Eliminar el objetivo "${target.name}"? Esta acción no se puede deshacer.`)) return
        const token = getToken()
        if (!token) return
        try {
            await axios.delete(`http://localhost:8000/api/v1/targets/${target.id}`, {
                headers: { Authorization: `Bearer ${token}` },
            })
            showToast(`Objetivo "${target.name}" eliminado`, 'success')
            await fetchTargets()
        } catch {
            showToast(`Error al eliminar "${target.name}"`, 'error')
        }
    }

    const handleViewResults = (target: Target) => {
        setSelectedTarget(target)
        setIsResultsOpen(true)
    }

    const handleDownloadPdf = async (target: Target) => {
        const token = getToken()
        if (!token) return
        setDownloadingId(target.id)
        try {
            const res = await axios.get(`http://localhost:8000/api/v1/targets/${target.id}/report`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            })
            const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
            const link = document.createElement('a')
            link.href = url
            const safename = target.name.replace(/[^a-z0-9]/gi, '_')
            link.setAttribute('download', `report_${safename}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
        } catch (error: any) {
            let errorMessage = `Error al descargar el PDF de "${target.name}"`
            if (error.response && error.response.data instanceof Blob) {
                try {
                    const textData = await error.response.data.text()
                    const jsonObj = JSON.parse(textData)
                    if (jsonObj.detail) errorMessage = jsonObj.detail
                } catch (e) {}
            } else if (error.response?.data?.detail) {
                errorMessage = error.response.data.detail
            }
            setError(errorMessage)
        } finally {
            setDownloadingId(null)
        }
    }

    const getStatusBadge = (status: string | null) => {
        const s = status || 'Pendiente'
        const styles: Record<string, string> = {
            Pendiente: 'bg-gray-100 text-gray-700',
            Escaneando: 'bg-yellow-100 text-yellow-800 animate-pulse',
            Finalizado: 'bg-green-100 text-green-800',
            Error: 'bg-red-100 text-red-700',
        }
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[s] ?? 'bg-gray-100 text-gray-700'}`}>
                {s}
            </span>
        )
    }

    const isScanning = (t: Target) => t.status === 'Escaneando'
    const isFinished = (t: Target) => t.status === 'Finalizado'

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100">
            <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
                {toasts.map(toast => (
                    <div key={toast.id} className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                        {toast.message}
                    </div>
                ))}
            </div>

            {selectedTarget && (
                <ScanResultsDialog
                    open={isResultsOpen}
                    onClose={() => setIsResultsOpen(false)}
                    targetName={selectedTarget.name}
                    scanResults={selectedTarget.scan_results}
                />
            )}

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold text-slate-800">Objetivos</h2>
                        <CreateTargetDialog onTargetCreated={fetchTargets} />
                    </div>

                    {error && (
                        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20 mb-4">
                            {error}
                        </div>
                    )}

                    {isLoading ? (
                        <div className="text-center py-8 text-slate-600">Cargando objetivos...</div>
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
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {targets.map((target, index) => (
                                        <TableRow key={target.id}>
                                            <TableCell className="font-medium">{index + 1}</TableCell>
                                            <TableCell>{target.name}</TableCell>
                                            <TableCell className="font-mono text-sm">{target.target_value}</TableCell>
                                            <TableCell>
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                    {target.type}
                                                </span>
                                            </TableCell>
                                            <TableCell>{getStatusBadge(target.status)}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-end gap-2">
                                                    {isScanning(target) && (
                                                        <Button size="sm" variant="outline" disabled>
                                                            Escaneando...
                                                        </Button>
                                                    )}
                                                    {isFinished(target) && (
                                                        <>
                                                            <Button size="sm" variant="outline"
                                                                className="border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                                                                onClick={() => handleDownloadPdf(target)}
                                                                disabled={downloadingId === target.id}
                                                                title="Descargar PDF">
                                                                {downloadingId === target.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                                                            </Button>
                                                            <Button size="sm" variant="outline"
                                                                className="border-green-500 text-green-700 hover:bg-green-50"
                                                                onClick={() => handleViewResults(target)}>
                                                                Ver Resultados
                                                            </Button>
                                                            <Button size="sm" variant="default"
                                                                onClick={() => handleScan(target)}>
                                                                Re-escanear
                                                            </Button>
                                                        </>
                                                    )}
                                                    {!isScanning(target) && !isFinished(target) && (
                                                        <Button size="sm" variant="default"
                                                            onClick={() => handleScan(target)}>
                                                            Escanear
                                                        </Button>
                                                    )}
                                                    <Button size="sm" variant="destructive"
                                                        onClick={() => handleDelete(target)}>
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
    )
}
