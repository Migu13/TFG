import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
    Globe, Search, Eye, RefreshCw, Plus, Loader2, Trash2,
    Home, Code, Server, Shield, BarChart3, FileText, Hash, Box, FileDown
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'

// ─── Types ───────────────────────────────────────────────────────────

interface Target {
    id: number
    name: string
    target_value: string
    type: string
    status: string | null
    tech_stack: Record<string, unknown>[] | null
}

interface Toast {
    id: number
    message: string
    type: 'success' | 'error'
}

interface TechEntry {
    name: string
    displayName: string
    details: string
    version?: string
    isHighlight: boolean
    category: 'cms' | 'language' | 'server' | 'security' | 'analytics' | 'library' | 'info' | 'other'
}

// ─── Tech Stack Parsing ──────────────────────────────────────────────

const friendlyNames: Record<string, string> = {
    'HTTPServer': 'Servidor Web', 'HTML5': 'HTML5', 'Title': 'Título',
    'IP': 'Dirección IP', 'Country': 'País', 'Cookies': 'Cookies',
    'UncommonHeaders': 'Cabeceras Inusuales', 'Script': 'Scripts',
    'Email': 'Correos Electrónicos', 'Meta-Author': 'Autor (Meta)',
    'Meta-Refresh-Redirect': 'Redirección Meta', 'RedirectLocation': 'Redirección',
    'X-Powered-By': 'Motor del Servidor', 'X-Frame-Options': 'Protección Frames',
    'X-XSS-Protection': 'Protección XSS', 'Strict-Transport-Security': 'HSTS',
    'Content-Security-Policy': 'Política CSP', 'Content-Type-Options': 'Opciones Content-Type',
    'WordPress': 'WordPress (CMS)', 'Joomla': 'Joomla (CMS)',
    'Drupal': 'Drupal (CMS)', 'Magento': 'Magento (CMS)',
    'Shopify': 'Shopify (Ecommerce)', 'PrestaShop': 'PrestaShop (Ecommerce)',
    'Wix': 'Wix (Website Builder)', 'Squarespace': 'Squarespace (Website Builder)',
    'PHP': 'PHP (Lenguaje)', 'Python': 'Python (Lenguaje)', 'Ruby': 'Ruby (Lenguaje)',
    'ASP.NET': 'ASP.NET (Framework)', 'jQuery': 'jQuery (JavaScript)',
    'Bootstrap': 'Bootstrap (CSS)', 'React': 'React (JavaScript)',
    'Angular': 'Angular (JavaScript)', 'Vue': 'Vue.js (JavaScript)',
    'Apache': 'Apache (Servidor)', 'Nginx': 'Nginx (Servidor)',
    'IIS': 'Microsoft IIS (Servidor)', 'LiteSpeed': 'LiteSpeed (Servidor)',
    'OpenSSL': 'OpenSSL (Seguridad)', 'ModSecurity': 'ModSecurity (WAF)',
    'Cloudflare': 'Cloudflare (CDN)', 'Google-Analytics': 'Google Analytics',
    'Google-Tag-Manager': 'Google Tag Manager',
    'MySQL': 'MySQL (Base de Datos)', 'PostgreSQL': 'PostgreSQL (Base de Datos)',
    'MongoDB': 'MongoDB (Base de Datos)', 'Font-Awesome': 'Font Awesome (Iconos)',
    'Google-Font-API': 'Google Fonts', 'Varnish': 'Varnish (Caché)',
    'Redis': 'Redis (Caché)', 'PasswordField': 'Campo de Contraseña',
    'InputField': 'Campos de Entrada', 'Frame': 'Frames/Iframes',
    'Object': 'Objetos Embebidos', 'MetaGenerator': 'Generador (Meta)',
}

const highlightPlugins = new Set([
    'WordPress', 'Joomla', 'Drupal', 'Magento', 'Shopify', 'PrestaShop',
    'Wix', 'Squarespace', 'PHP', 'Python', 'Ruby', 'ASP.NET',
    'jQuery', 'Bootstrap', 'React', 'Angular', 'Vue',
    'Apache', 'Nginx', 'IIS', 'LiteSpeed',
    'MySQL', 'PostgreSQL', 'MongoDB',
    'Google-Analytics', 'Cloudflare',
])

function getCategory(name: string): TechEntry['category'] {
    const n = name.toLowerCase()
    if (['wordpress', 'joomla', 'drupal', 'magento', 'shopify', 'prestashop', 'wix', 'squarespace'].some(c => n.includes(c))) return 'cms'
    if (['php', 'python', 'ruby', 'asp.net', 'perl', 'java'].some(c => n.includes(c))) return 'language'
    if (['apache', 'nginx', 'iis', 'litespeed', 'httpserver', 'varnish', 'cloudflare', 'x-powered-by'].some(c => n.includes(c))) return 'server'
    if (['openssl', 'modsecurity', 'x-frame', 'x-xss', 'hsts', 'csp', 'strict-transport', 'passwordfield'].some(c => n.includes(c))) return 'security'
    if (['google-analytics', 'google-tag', 'analytics', 'hotjar', 'facebook-pixel'].some(c => n.includes(c))) return 'analytics'
    if (['jquery', 'bootstrap', 'react', 'angular', 'vue', 'font-awesome', 'google-font'].some(c => n.includes(c))) return 'library'
    if (['title', 'ip', 'country', 'email', 'cookies', 'meta-author', 'metagenerator'].some(c => n.includes(c))) return 'info'
    return 'other'
}

function CategoryIcon({ category, className = "w-3.5 h-3.5" }: { category: TechEntry['category']; className?: string }) {
    switch (category) {
        case 'cms': return <Home className={className} />
        case 'language': return <Code className={className} />
        case 'server': return <Server className={className} />
        case 'security': return <Shield className={className} />
        case 'analytics': return <BarChart3 className={className} />
        case 'library': return <Box className={className} />
        case 'info': return <FileText className={className} />
        default: return <Hash className={className} />
    }
}

function toStringArray(val: unknown): string[] {
    if (Array.isArray(val)) return val.map(String).filter(Boolean)
    if (typeof val === 'string' && val) return [val]
    return []
}

function buildDetail(pluginData: Record<string, unknown>): string {
    const parts: string[] = []
    const strings = toStringArray(pluginData.string)
    if (strings.length) parts.push(strings.join(', '))
    const versions = toStringArray(pluginData.version)
    if (versions.length) parts.push(`Versión: ${versions.join(', ')}`)
    const osVals = toStringArray(pluginData.os)
    if (osVals.length) parts.push(`OS: ${osVals.join(', ')}`)
    const accounts = toStringArray(pluginData.account)
    if (accounts.length) parts.push(`Cuenta: ${accounts.join(', ')}`)
    const modules = toStringArray(pluginData.module)
    if (modules.length) parts.push(`Módulos: ${modules.join(', ')}`)
    return parts.join(' · ')
}

function makeTechEntry(name: string, details: string, version?: string): TechEntry {
    return {
        name,
        displayName: friendlyNames[name] || name,
        details: details || 'Detectado',
        version,
        isHighlight: highlightPlugins.has(name),
        category: getCategory(name),
    }
}

/**
 * Flat parser: merges all plugins, splits MetaGenerator into individual
 * entries, deduplicates by name and detail content.
 */
function parseTechStack(data: Record<string, unknown>[]): TechEntry[] {
    const pluginMap = new Map<string, TechEntry>()

    const sorted = [...data].sort((a, b) =>
        (Number(a.http_status) || 0) - (Number(b.http_status) || 0)
    )

    for (const item of sorted) {
        const plugins = item.plugins as Record<string, unknown> | undefined
        if (!plugins) continue

        for (const [pluginName, rawData] of Object.entries(plugins)) {
            const pluginData = (rawData && typeof rawData === 'object')
                ? rawData as Record<string, unknown>
                : {}

            // Split MetaGenerator into individual entries
            if (pluginName === 'MetaGenerator') {
                const strings = toStringArray(pluginData.string)
                for (const rawVal of strings) {
                    const parts = rawVal.trim().split(/\s+/)
                    const techName = parts[0]
                    const techVersion = parts.length > 1 ? parts.slice(1).join(' ') : undefined
                    const entry = makeTechEntry(
                        techName,
                        techVersion ? `Versión: ${techVersion}` : 'Detectado',
                        techVersion
                    )
                    const existing = pluginMap.get(techName)
                    if (!existing || entry.details.length > existing.details.length) {
                        pluginMap.set(techName, entry)
                    }
                }
                continue
            }

            const version = toStringArray(pluginData.version)[0]
            const detail = buildDetail(pluginData)
            const entry = makeTechEntry(pluginName, detail, version)

            const existing = pluginMap.get(pluginName)
            if (!existing || entry.details.length > existing.details.length) {
                pluginMap.set(pluginName, entry)
            }
        }
    }

    // Also dedup by detail content (e.g. nginx appearing as HTTPServer and also standalone)
    const seenDetails = new Set<string>()
    const result: TechEntry[] = []
    for (const entry of pluginMap.values()) {
        const key = entry.details.toLowerCase().trim()
        if (key !== 'detectado' && seenDetails.has(key)) continue
        if (key !== 'detectado') seenDetails.add(key)
        result.push(entry)
    }

    // Sort: highlights first, then rich > bare
    result.sort((a, b) => {
        if (a.isHighlight !== b.isHighlight) return a.isHighlight ? -1 : 1
        if (a.details === 'Detectado' && b.details !== 'Detectado') return 1
        if (a.details !== 'Detectado' && b.details === 'Detectado') return -1
        return 0
    })

    return result
}

// ─── Badge & highlight styles ────────────────────────────────────────

const badgeStyles = [
    'bg-blue-50 border-blue-200 text-blue-800',
    'bg-emerald-50 border-emerald-200 text-emerald-800',
    'bg-violet-50 border-violet-200 text-violet-800',
    'bg-amber-50 border-amber-200 text-amber-800',
    'bg-pink-50 border-pink-200 text-pink-800',
    'bg-orange-50 border-orange-200 text-orange-800',
    'bg-cyan-50 border-cyan-200 text-cyan-800',
    'bg-teal-50 border-teal-200 text-teal-800',
    'bg-rose-50 border-rose-200 text-rose-800',
    'bg-indigo-50 border-indigo-200 text-indigo-800',
]

const highlightStyle = 'bg-gradient-to-br from-violet-50 to-indigo-50 border-2 border-violet-400 text-violet-900 shadow-md shadow-violet-100 ring-1 ring-violet-200'

function getBadgeStyle(entry: TechEntry, i: number) {
    if (entry.isHighlight) return highlightStyle
    return badgeStyles[i % badgeStyles.length]
}

// ─── Create Web Target Dialog ────────────────────────────────────────

function CreateWebTargetDialog({ onTargetCreated }: { onTargetCreated: () => void }) {
    const [open, setOpen] = useState(false)
    const [name, setName] = useState('')
    const [targetValue, setTargetValue] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)
        try {
            const token = localStorage.getItem('access_token')
            if (!token) { setError('No hay sesión activa'); return }
            await axios.post(
                'http://localhost:8000/api/v1/targets/',
                { name, target_value: targetValue, type: 'DOMAIN', scan_category: 'whatweb' },
                { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
            )
            setOpen(false)
            setName(''); setTargetValue(''); setError('')
            onTargetCreated()
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Error al crear el objetivo')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setName(''); setTargetValue(''); setError('') } }}>
            <DialogTrigger asChild>
                <Button className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md shadow-violet-200">
                    <Plus className="w-4 h-4" />
                    Nuevo Objetivo Web
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Nuevo Objetivo Web</DialogTitle>
                    <DialogDescription>
                        Añade un dominio o URL para analizar sus tecnologías web.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="web-name">Nombre</Label>
                            <Input id="web-name" placeholder="Mi sitio web" value={name}
                                onChange={(e) => setName(e.target.value)} required disabled={isLoading} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="web-target">Dominio o URL</Label>
                            <Input id="web-target" placeholder="example.com" value={targetValue}
                                onChange={(e) => setTargetValue(e.target.value)} required disabled={isLoading} />
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-violet-50 border border-violet-200">
                            <Globe className="w-4 h-4 text-violet-500 shrink-0" />
                            <span className="text-xs text-violet-700">El tipo se configurará automáticamente como <strong>DOMAIN</strong></span>
                        </div>
                        {error && (
                            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20">
                                {error}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isLoading}
                            className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700">
                            {isLoading ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

// ─── Tech Results Dialog ─────────────────────────────────────────────

function TechResultsDialog({
    open, onClose, targetName, techStack,
}: {
    open: boolean; onClose: () => void; targetName: string; techStack: Record<string, unknown>[] | null
}) {
    const entries = techStack ? parseTechStack(techStack) : []
    const hasError = techStack?.some(item => item.error)

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white">
                            <Globe className="w-4 h-4" />
                        </div>
                        <div>
                            <div>Tecnologías Detectadas</div>
                            <div className="text-sm font-normal text-slate-400 mt-0.5">{targetName}</div>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="mt-4">
                    {!techStack ? (
                        <div className="text-center py-12">
                            <Globe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 text-sm">No hay resultados disponibles.</p>
                            <p className="text-slate-400 text-xs mt-1">Ejecuta un escaneo WhatWeb primero.</p>
                        </div>
                    ) : hasError ? (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
                            <p className="font-semibold mb-1">Error durante el escaneo</p>
                            <p className="font-mono text-xs">{String(techStack[0]?.error)}</p>
                        </div>
                    ) : entries.length === 0 ? (
                        <div className="text-center py-12">
                            <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-medium">No se detectaron tecnologías web</p>
                            <p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto">El escaneo finalizó pero WhatWeb no devolvió datos. Es posible que el servidor no responda a peticiones web o rechace la conexión.</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Summary */}
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-100">
                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold text-lg">
                                    {entries.length}
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-700">Tecnologías detectadas</p>
                                    <p className="text-xs text-slate-500">Resultados completos de WhatWeb</p>
                                </div>
                            </div>

                            {/* All entries — full color cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {entries.map((entry, i) => (
                                    <div
                                        key={`${entry.name}-${i}`}
                                        className={`flex flex-col px-4 py-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] hover:shadow-md ${getBadgeStyle(entry, i)}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <CategoryIcon category={entry.category} className="w-4 h-4 shrink-0 opacity-70" />
                                            <span className="font-bold text-sm leading-tight">{entry.displayName}</span>
                                            {entry.version && (
                                                <span className="ml-auto text-[10px] font-mono opacity-60 bg-black/5 px-1.5 py-0.5 rounded">
                                                    v{entry.version}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs opacity-70 mt-1.5 leading-relaxed pl-6">{entry.details}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Raw JSON */}
                            <details className="mt-2">
                                <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-600">
                                    Ver JSON completo
                                </summary>
                                <pre className="mt-2 bg-slate-900 text-green-400 text-xs rounded-lg p-4 overflow-auto max-h-48 whitespace-pre-wrap">
                                    {JSON.stringify(techStack, null, 2)}
                                </pre>
                            </details>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

// ─── Status helpers ──────────────────────────────────────────────────

function getStatusConfig(status: string | null) {
    const s = status || 'Pendiente'
    const map: Record<string, { label: string; dot: string; bg: string }> = {
        Pendiente: { label: 'Pendiente', dot: 'bg-slate-400', bg: 'bg-slate-50 text-slate-600' },
        Escaneando: { label: 'Escaneando...', dot: 'bg-amber-400 animate-pulse', bg: 'bg-amber-50 text-amber-700' },
        Finalizado: { label: 'Finalizado', dot: 'bg-emerald-500', bg: 'bg-emerald-50 text-emerald-700' },
        Error: { label: 'Error', dot: 'bg-red-500', bg: 'bg-red-50 text-red-700' },
    }
    return map[s] || map.Pendiente
}

// ─── Main Page ───────────────────────────────────────────────────────

export default function WhatWeb() {
    const [targets, setTargets] = useState<Target[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [toasts, setToasts] = useState<Toast[]>([])
    const [selectedTarget, setSelectedTarget] = useState<Target | null>(null)
    const [isResultsOpen, setIsResultsOpen] = useState(false)
    const [downloadingId, setDownloadingId] = useState<number | null>(null)

    const navigate = useNavigate()

    useEffect(() => {
        fetchTargets()
        const interval = setInterval(fetchTargets, 5000)
        return () => clearInterval(interval)
    }, [])

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        const id = Date.now()
        setToasts(prev => [...prev, { id, message, type }])
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
    }

    const getToken = (): string | null => {
        const token = localStorage.getItem('access_token')
        if (!token) navigate('/login')
        return token
    }

    const fetchTargets = async () => {
        const token = getToken()
        if (!token) return
        try {
            const response = await axios.get('http://localhost:8000/api/v1/targets/?scan_category=whatweb', {
                headers: { Authorization: `Bearer ${token}` },
            })
            setTargets(response.data)
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            }
        } finally {
            setIsLoading(false)
        }
    }

    const handleScanWeb = async (target: Target) => {
        const token = getToken()
        if (!token) return
        try {
            await axios.post(
                `http://localhost:8000/api/v1/targets/${target.id}/scan/web`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            )
            showToast(`Escaneo WhatWeb iniciado para "${target.name}"`, 'success')
            await fetchTargets()
        } catch {
            showToast(`Error al iniciar escaneo WhatWeb de "${target.name}"`, 'error')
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
            showToast(errorMessage, 'error')
        } finally {
            setDownloadingId(null)
        }
    }

    const isScanning = (t: Target) => t.status === 'Escaneando'
    const isFinished = (t: Target) => t.status === 'Finalizado' || t.status === 'Error'
    const hasTechStack = (t: Target) => t.tech_stack && t.tech_stack.length > 0
    const techCount = (t: Target) => t.tech_stack ? parseTechStack(t.tech_stack).length : 0

    return (
        <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-violet-50/40 via-slate-50 to-indigo-50/40">
            {/* Toasts */}
            <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
                {toasts.map(toast => (
                    <div key={toast.id} className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                        {toast.message}
                    </div>
                ))}
            </div>

            {/* Results Dialog */}
            {selectedTarget && (
                <TechResultsDialog
                    open={isResultsOpen}
                    onClose={() => setIsResultsOpen(false)}
                    targetName={selectedTarget.name}
                    techStack={selectedTarget.tech_stack}
                />
            )}

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex items-start justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-200">
                            <Globe className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800">Tecnologías Web</h1>
                            <p className="text-sm text-slate-500 mt-0.5">Detecta frameworks, CMS, servidores y más con WhatWeb</p>
                        </div>
                    </div>
                    <CreateWebTargetDialog onTargetCreated={fetchTargets} />
                </div>

                {/* Content */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 text-violet-500 animate-spin mb-3" />
                        <p className="text-slate-500">Cargando objetivos...</p>
                    </div>
                ) : targets.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-100 text-violet-500 mb-4">
                            <Globe className="w-8 h-8" />
                        </div>
                        <p className="text-slate-600 font-medium">No hay objetivos registrados</p>
                        <p className="text-slate-400 text-sm mt-1">Haz clic en "Nuevo Objetivo Web" para empezar</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {targets.map((target) => {
                            const statusCfg = getStatusConfig(target.status)
                            const scanning = isScanning(target)
                            const hasTech = hasTechStack(target)
                            const count = techCount(target)

                            return (
                                <Card key={target.id} className="group relative overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 hover:border-violet-200">
                                    {/* Gradient accent stripe */}
                                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />

                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-1 min-w-0 flex-1">
                                                <CardTitle className="text-base truncate">{target.name}</CardTitle>
                                                <CardDescription className="font-mono text-xs truncate">{target.target_value}</CardDescription>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusCfg.bg}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                                                    {statusCfg.label}
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-7 w-7 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                                    onClick={() => handleDelete(target)}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="pt-0">
                                        {/* Tech preview */}
                                        {hasTech && (
                                            <div className="mb-4">
                                                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
                                                    {count} tecnologías detectadas
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {parseTechStack(target.tech_stack!).slice(0, 5).map((entry, i) => (
                                                        <span
                                                            key={`${entry.name}-${i}`}
                                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${getBadgeStyle(entry, i)}`}
                                                        >
                                                            <CategoryIcon category={entry.category} className="w-3 h-3 opacity-60" />
                                                            {entry.displayName}
                                                            {entry.version && <span className="opacity-60">v{entry.version}</span>}
                                                        </span>
                                                    ))}
                                                    {count > 5 && (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                                                            +{count - 5} más
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Actions */}
                                        <div className="flex items-center gap-2">
                                            {scanning ? (
                                                <Button size="sm" variant="outline" disabled className="flex-1 gap-2">
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    Escaneando...
                                                </Button>
                                            ) : (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        className="flex-1 gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm"
                                                        onClick={() => handleScanWeb(target)}
                                                    >
                                                        {hasTech ? <RefreshCw className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
                                                        {hasTech ? 'Re-escanear' : 'Escanear'}
                                                    </Button>
                                                    {isFinished(target) && (
                                                        <>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="gap-2 border-slate-200 text-slate-700 hover:bg-slate-50"
                                                                onClick={() => handleDownloadPdf(target)}
                                                                disabled={downloadingId === target.id}
                                                                title="Descargar PDF"
                                                            >
                                                                {downloadingId === target.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50"
                                                                onClick={() => handleViewResults(target)}
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                                Ver
                                                            </Button>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                )}
            </main>
        </div>
    )
}
