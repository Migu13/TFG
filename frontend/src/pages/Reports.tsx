import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { FileBarChart, Loader2, Download, Globe, Server, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'

interface Target {
    id: number
    name: string
    target_value: string
    type: string
    status: string | null
    scan_category: string
}

export default function Reports() {
    const [targets, setTargets] = useState<Target[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [downloadingId, setDownloadingId] = useState<number | null>(null)
    const navigate = useNavigate()

    useEffect(() => {
        fetchFinishedTargets()
    }, [])

    const fetchFinishedTargets = async () => {
        const token = localStorage.getItem('access_token')
        if (!token) {
            navigate('/login')
            return
        }
        try {
            const response = await axios.get('http://localhost:8000/api/v1/targets/', {
                headers: { Authorization: `Bearer ${token}` }
            })
            const finished = response.data.filter((t: Target) => t.status === 'Finalizado')
            setTargets(finished)
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            }
        } finally {
            setIsLoading(false)
        }
    }

    const handleDownload = async (target: Target) => {
        const token = localStorage.getItem('access_token')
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
            console.error("Error downloading report", error)
            let errorMessage = "No se pudo descargar el reporte. Es posible que el escaneo no tenga datos válidos."
            
            if (error.response && error.response.data instanceof Blob) {
                try {
                    const textData = await error.response.data.text()
                    const jsonObj = JSON.parse(textData)
                    if (jsonObj.detail) errorMessage = jsonObj.detail
                } catch (e) {}
            } else if (error.response?.data?.detail) {
                errorMessage = error.response.data.detail
            }
            
            alert(errorMessage)
        } finally {
            setDownloadingId(null)
        }
    }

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
                            <h1 className="text-2xl font-bold text-slate-800">Reportes PDF</h1>
                            <p className="text-sm text-slate-500 mt-0.5">Genera informes detallados de los objetivos finalizados</p>
                        </div>
                    </div>
                </div>

                {/* Content */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
                        <p className="text-slate-500">Cargando reportes disponibles...</p>
                    </div>
                ) : targets.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-sm border border-slate-200 border-dashed">
                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 mb-4">
                            <FileText className="w-8 h-8" />
                        </div>
                        <p className="text-slate-600 font-medium">No hay objetivos finalizados</p>
                        <p className="text-slate-400 text-sm mt-1 max-w-sm text-center">Debes realizar al menos un escaneo (Nmap o WhatWeb) y esperar a que finalice para generar un reporte.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {targets.map((target) => (
                            <Card key={target.id} className="group overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300">
                                <CardHeader className="pb-4">
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1 min-w-0 flex-1">
                                            <CardTitle className="text-base truncate pr-2">{target.name}</CardTitle>
                                            <CardDescription className="font-mono text-xs truncate">{target.target_value}</CardDescription>
                                        </div>
                                        <div className="shrink-0">
                                            {target.scan_category === 'whatweb' ? (
                                                <div className="p-2 bg-violet-50 text-violet-600 rounded-lg" title="Escaneo Web">
                                                    <Globe className="w-4 h-4" />
                                                </div>
                                            ) : (
                                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg" title="Escaneo Nmap">
                                                    <Server className="w-4 h-4" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-0">
                                    <Button
                                        onClick={() => handleDownload(target)}
                                        disabled={downloadingId === target.id}
                                        className="w-full gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm"
                                    >
                                        {downloadingId === target.id ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Generando PDF...
                                            </>
                                        ) : (
                                            <>
                                                <Download className="w-4 h-4" />
                                                Descargar PDF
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
    )
}
