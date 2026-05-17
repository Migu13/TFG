import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import InicioSesion from './paginas/InicioSesion'
import Registro from './paginas/Registro'
import PanelPrincipal from './paginas/PanelPrincipal'
import Wappalyzer from './paginas/Wappalyzer'
import Reportes from './paginas/Reportes'
import PaginaConfiguracion from './paginas/Configuracion'
import BarraNavegacion from './componentes/disposicion/BarraNavegacion'

function LayoutAutenticado() {
    return (
        <>
            <BarraNavegacion />
            <Outlet />
        </>
    )
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/inicio-sesion" replace />} />
                <Route path="/inicio-sesion" element={<InicioSesion />} />
                <Route path="/registro" element={<Registro />} />
                <Route element={<LayoutAutenticado />}>
                    <Route path="/panel-principal" element={<PanelPrincipal />} />
                    <Route path="/wappalyzer" element={<Wappalyzer />} />
                    <Route path="/reportes" element={<Reportes />} />
                    <Route path="/configuracion" element={<PaginaConfiguracion />} />
                </Route>
            </Routes>
        </BrowserRouter>
    )
}

export default App
