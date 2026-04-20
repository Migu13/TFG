import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Settings, Shield, Zap, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

interface SystemConfig {
    id: number
    whatweb_aggression: number
    nmap_timing: string
}

interface Toast {
    id: number
    message: string
    type: 'success' | 'error'
}

const WHATWEB_LEVELS = [
    { value: '1', label: 'Nivel 1 — Sigiloso', description: 'Solo cabeceras HTTP, mínimo tráfico' },
    { value: '2', label: 'Nivel 2 — Moderado', description: 'Peticiones HTTP adicionales' },
    { value: '3', label: 'Nivel 3 — Agresivo', description: 'Detección activa de tecnologías' },
    { value: '4', label: 'Nivel 4 — Muy Agresivo', description: 'Todas las pruebas disponibles' },
]

const NMAP_TIMINGS = [
    { value: '-T3', label: 'T3 — Normal', description: 'Velocidad estándar, equilibrado' },
    { value: '-T4', label: 'T4 — Rápido', description: 'Recomendado para redes rápidas' },
    { value: '-T5', label: 'T5 — Locura', description: 'Velocidad máxima, puede perder resultados' },
]

export default function SettingsPage() {
    const [config, setConfig] = useState<SystemConfig | null>(null)
    const [whatwebAggression, setWhatwebAggression] = useState('3')
    const [nmapTiming, setNmapTiming] = useState('-T4')
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [toasts, setToasts] = useState<Toast[]>([])

    const navigate = useNavigate()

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

    useEffect(() => {
        fetchConfig()
    }, [])

    const fetchConfig = async () => {
        const token = getToken()
        if (!token) return
        try {
            const response = await axios.get('http://localhost:8000/api/v1/config/', {
                headers: { Authorization: `Bearer ${token}` },
            })
            const data: SystemConfig = response.data
            setConfig(data)
            setWhatwebAggression(String(data.whatweb_aggression))
            setNmapTiming(data.nmap_timing)
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            } else {
                showToast('Error al cargar la configuración', 'error')
            }
        } finally {
            setIsLoading(false)
        }
    }

    const handleSave = async () => {
        const token = getToken()
        if (!token) return
        setIsSaving(true)
        try {
            const response = await axios.put(
                'http://localhost:8000/api/v1/config/',
                {
                    whatweb_aggression: parseInt(whatwebAggression),
                    nmap_timing: nmapTiming,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            )
            setConfig(response.data)
            showToast('Configuración guardada correctamente', 'success')
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            } else {
                showToast('Error al guardar la configuración', 'error')
            }
        } finally {
            setIsSaving(false)
        }
    }

    const hasChanges = config
        ? String(config.whatweb_aggression) !== whatwebAggression || config.nmap_timing !== nmapTiming
        : false

    if (isLoading) {
        return (
            <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
                <div className="flex items-center gap-3 text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Cargando configuración...</span>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Toasts */}
            <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all duration-300 ${
                            toast.type === 'success'
                                ? 'bg-green-600 text-white'
                                : 'bg-red-600 text-white'
                        }`}
                    >
                        {toast.type === 'success'
                            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
                            : <AlertCircle className="w-4 h-4 shrink-0" />
                        }
                        {toast.message}
                    </div>
                ))}
            </div>

            <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                        <Settings className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Configuración</h1>
                        <p className="text-sm text-slate-500">Ajusta los parámetros globales de los escáneres</p>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* WhatWeb Card */}
                    <Card className="border-0 shadow-md">
                        <CardHeader className="pb-4">
                            <div className="flex items-center gap-3">
                                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700">
                                    <Shield className="w-5 h-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">WhatWeb — Agresividad</CardTitle>
                                    <CardDescription>
                                        Controla la intensidad de las pruebas de detección de tecnologías web
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <Label htmlFor="whatweb-aggression" className="text-sm font-medium text-slate-700">
                                    Nivel de agresividad
                                </Label>
                                <Select value={whatwebAggression} onValueChange={setWhatwebAggression}>
                                    <SelectTrigger id="whatweb-aggression" className="w-full">
                                        <SelectValue placeholder="Selecciona un nivel" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {WHATWEB_LEVELS.map(level => (
                                            <SelectItem key={level.value} value={level.value}>
                                                {level.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-slate-400">
                                    {WHATWEB_LEVELS.find(l => l.value === whatwebAggression)?.description}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Nmap Card */}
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
                                <Label htmlFor="nmap-timing" className="text-sm font-medium text-slate-700">
                                    Plantilla de velocidad
                                </Label>
                                <Select value={nmapTiming} onValueChange={setNmapTiming}>
                                    <SelectTrigger id="nmap-timing" className="w-full">
                                        <SelectValue placeholder="Selecciona una velocidad" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {NMAP_TIMINGS.map(timing => (
                                            <SelectItem key={timing.value} value={timing.value}>
                                                {timing.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-slate-400">
                                    {NMAP_TIMINGS.find(t => t.value === nmapTiming)?.description}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Save Button */}
                    <div className="flex justify-end pt-2">
                        <Button
                            onClick={handleSave}
                            disabled={isSaving || !hasChanges}
                            className="gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-md px-6"
                            size="lg"
                        >
                            {isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    )
}
