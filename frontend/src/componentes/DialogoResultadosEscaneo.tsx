import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/componentes/ui/dialog'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/componentes/ui/table'

interface InfoPuerto {
    estado: string
    nombre: string
    producto: string
    version: string
    info_extra: string
}

interface DatosHost {
    nombre_host: string
    estado: string
    protocolos: Record<string, Record<string, InfoPuerto>>
}

interface PropiedadesDialogoResultados {
    abierto: boolean
    alCerrar: () => void
    nombreObjetivo: string
    resultadosEscaneo: Record<string, DatosHost> | Record<string, unknown> | null
}

function obtenerColorEstado(estado: string) {
    if (estado === 'open') return 'text-green-700 bg-green-50'
    if (estado === 'closed') return 'text-red-700 bg-red-50'
    return 'text-gray-600 bg-gray-50'
}

function VistaResultadosNmap({ resultados }: { resultados: Record<string, DatosHost> }) {
    const hosts = Object.entries(resultados)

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
                const todosPuertos: Array<{ protocolo: string; puerto: string; info: InfoPuerto }> = []
                for (const [protocolo, puertos] of Object.entries(host.protocolos ?? {})) {
                    for (const [puerto, info] of Object.entries(puertos)) {
                        todosPuertos.push({ protocolo, puerto, info })
                    }
                }

                return (
                    <div key={ip}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="flex items-center gap-2">
                                <span className={`inline-block w-2 h-2 rounded-full ${host.estado === 'up' ? 'bg-green-500' : 'bg-red-400'}`} />
                                <span className="font-semibold text-slate-800">{ip}</span>
                            </div>
                            {host.nombre_host && (
                                <span className="text-slate-500 text-sm font-mono">({host.nombre_host})</span>
                            )}
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${host.estado === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                                {host.estado}
                            </span>
                        </div>

                        {todosPuertos.length === 0 ? (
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
                                        {todosPuertos.map(({ protocolo, puerto, info }) => (
                                            <TableRow key={`${protocolo}-${puerto}`}>
                                                <TableCell className="font-mono font-medium">{puerto}</TableCell>
                                                <TableCell className="uppercase text-xs text-slate-500">{protocolo}</TableCell>
                                                <TableCell>
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${obtenerColorEstado(info.estado)}`}>
                                                        {info.estado}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="font-mono text-sm">{info.nombre || '—'}</TableCell>
                                                <TableCell className="text-sm text-slate-600">
                                                    {[info.producto, info.version, info.info_extra]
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

function esFormatoNmap(datos: unknown): datos is Record<string, DatosHost> {
    if (typeof datos !== 'object' || datos === null) return false
    const primerValor = Object.values(datos as object)[0]
    return (
        primerValor !== null &&
        typeof primerValor === 'object' &&
        'protocolos' in (primerValor as object)
    )
}

export default function DialogoResultadosEscaneo({
    abierto,
    alCerrar,
    nombreObjetivo,
    resultadosEscaneo,
}: PropiedadesDialogoResultados) {
    return (
        <Dialog open={abierto} onOpenChange={alCerrar}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <span>🔍 Resultados del escaneo</span>
                        <span className="text-slate-400 font-normal text-base">— {nombreObjetivo}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="mt-2">
                    {!resultadosEscaneo ? (
                        <p className="text-slate-500 text-sm text-center py-8">
                            No hay resultados disponibles.
                        </p>
                    ) : resultadosEscaneo.error ? (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
                            <p className="font-semibold mb-1">Error durante el escaneo</p>
                            <p className="font-mono">{String((resultadosEscaneo as any).error)}</p>
                        </div>
                    ) : esFormatoNmap(resultadosEscaneo) ? (
                        <VistaResultadosNmap resultados={resultadosEscaneo} />
                    ) : (
                        <pre className="bg-slate-900 text-green-400 text-xs rounded-lg p-4 overflow-auto max-h-96 whitespace-pre-wrap">
                            {JSON.stringify(resultadosEscaneo, null, 2)}
                        </pre>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
