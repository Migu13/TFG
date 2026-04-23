import { NavLink, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Shield, ScanSearch, Globe, FileBarChart, Settings, LogOut } from 'lucide-react'

const navLinks = [
    { to: '/dashboard', label: 'Escáner de Puertos', icon: ScanSearch },
    { to: '/wappalyzer', label: 'Tecnologías Web', icon: Globe },
    { to: '/reports', label: 'Reportes', icon: FileBarChart },
    { to: '/settings', label: 'Configuración', icon: Settings },
]

export default function Navbar() {
    const navigate = useNavigate()

    const handleLogout = () => {
        localStorage.removeItem('access_token')
        navigate('/login')
    }

    return (
        <nav className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md supports-[backdrop-filter]:bg-white/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    {/* Logo / Brand */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                            <Shield className="w-5 h-5" />
                        </div>
                        <span className="text-lg font-bold tracking-tight text-slate-800">
                            Vulnerability Manager
                        </span>
                    </div>

                    {/* Navigation Links */}
                    <div className="flex items-center gap-1">
                        {navLinks.map(({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                    }`
                                }
                            >
                                <Icon className="w-4 h-4" />
                                {label}
                            </NavLink>
                        ))}
                    </div>

                    {/* Logout */}
                    <Button
                        onClick={handleLogout}
                        variant="ghost"
                        size="sm"
                        className="text-slate-500 hover:text-red-600 hover:bg-red-50 gap-2"
                    >
                        <LogOut className="w-4 h-4" />
                        Cerrar Sesión
                    </Button>
                </div>
            </div>
        </nav>
    )
}
