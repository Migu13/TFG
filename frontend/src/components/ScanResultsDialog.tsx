import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

interface PortInfo {
    state: string
    name: string
    product: string
    version: string
    extrainfo: string
}

interface HostData {
    hostname: string
    state: string
    protocols: Record<string, Record<string, PortInfo>>
}

interface ScanResultsDialogProps {
    open: boolean
    onClose: () => void
    targetName: string
    scanResults: Record<string, HostData> | Record<string, unknown> | null
}

function getSeverityColor(state: string) {
    if (state === 'open') return 'text-green-700 bg-green-50'
    if (state === 'closed') return 'text-red-700 bg-red-50'
    return 'text-gray-600 bg-gray-50'
}

function NmapResultsView({ results }: { results: Record<string, HostData> }) {
    const hosts = Object.entries(results)

    if (hosts.length === 0) {
        return (
            <p className="text-slate-500 text-sm text-center py-6">
                No se encontraron hosts en el resultado del escaneo.
            </p>
        )
    }

    return (
        <div className="space-y-6">
            {hosts.map(([ip, host]) => {
                const allPorts: Array<{ proto: string; port: string; info: PortInfo }> = []
                for (const [proto, ports] of Object.entries(host.protocols ?? {})) {
                    for (const [port, info] of Object.entries(ports)) {
                        allPorts.push({ proto, port, info })
                    }
                }

                return (
                    <div key={ip}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="flex items-center gap-2">
                                <span className={`inline-block w-2 h-2 rounded-full ${host.state === 'up' ? 'bg-green-500' : 'bg-red-400'}`} />
                                <span className="font-semibold text-slate-800">{ip}</span>
                            </div>
                            {host.hostname && (
                                <span className="text-slate-500 text-sm font-mono">({host.hostname})</span>
                            )}
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${host.state === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                                {host.state}
                            </span>
                        </div>

                        {allPorts.length === 0 ? (
                            <p className="text-sm text-slate-400 italic pl-4">No se detectaron puertos abiertos.</p>
                        ) : (
                            <div className="border rounded-lg overflow-hidden">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-slate-50">
                                            <TableHead className="w-[90px]">Puerto</TableHead>
                                            <TableHead className="w-[80px]">Proto</TableHead>
                                            <TableHead className="w-[100px]">Estado</TableHead>
                                            <TableHead>Servicio</TableHead>
                                            <TableHead>Producto / Versión</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {allPorts.map(({ proto, port, info }) => (
                                            <TableRow key={`${proto}-${port}`}>
                                                <TableCell className="font-mono font-medium">{port}</TableCell>
                                                <TableCell className="uppercase text-xs text-slate-500">{proto}</TableCell>
                                                <TableCell>
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getSeverityColor(info.state)}`}>
                                                        {info.state}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="font-mono text-sm">{info.name || '—'}</TableCell>
                                                <TableCell className="text-sm text-slate-600">
                                                    {[info.product, info.version, info.extrainfo]
                                                        .filter(Boolean)
                                                        .join(' ') || '—'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

function isNmapFormat(data: unknown): data is Record<string, HostData> {
    if (typeof data !== 'object' || data === null) return false
    const firstVal = Object.values(data as object)[0]
    return (
        firstVal !== null &&
        typeof firstVal === 'object' &&
        'protocols' in (firstVal as object)
    )
}

export default function ScanResultsDialog({
    open,
    onClose,
    targetName,
    scanResults,
}: ScanResultsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <span>🔍 Resultados del escaneo</span>
                        <span className="text-slate-400 font-normal text-base">— {targetName}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="mt-2">
                    {!scanResults ? (
                        <p className="text-slate-500 text-sm text-center py-8">
                            No hay resultados disponibles.
                        </p>
                    ) : scanResults.error ? (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
                            <p className="font-semibold mb-1">Error durante el escaneo</p>
                            <p className="font-mono">{String((scanResults as any).error)}</p>
                        </div>
                    ) : isNmapFormat(scanResults) ? (
                        <NmapResultsView results={scanResults} />
                    ) : (
                        <pre className="bg-slate-900 text-green-400 text-xs rounded-lg p-4 overflow-auto max-h-96 whitespace-pre-wrap">
                            {JSON.stringify(scanResults, null, 2)}
                        </pre>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
