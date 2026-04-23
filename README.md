# VulnScan - Orquestador de Auditorías de Seguridad Web y Red

**VulnScan** es una plataforma Full-Stack automatizada diseñada para orquestar motores de escaneo de seguridad (Nmap y Wappalyzer) dentro de contenedores aislados. La aplicación centraliza el reconocimiento de activos en red y la enumeración de tecnologías web, proporcionando un entorno seguro con soporte multi-usuario, informes unificados en PDF y una arquitectura desacoplada orientada a microservicios.

Este proyecto ha sido desarrollado como Trabajo de Fin de Grado (TFG).

---

## Arquitectura y Stack Tecnológico

El proyecto sigue una arquitectura distribuida y está diseñado utilizando las siguientes tecnologías:

- **Frontend:** React, Tailwind CSS, Vite, UI Components (shadcn/ui).
- **Backend:** FastAPI (Python), SQLAlchemy (ORM), ReportLab (Generación de PDFs).
- **Base de Datos:** PostgreSQL.
- **Infraestructura y Despliegue:** Docker, Docker Compose.
- **Motores de Auditoría:** Nmap (Integración local), Wappalyzer (`python-Wappalyzer`).

---

## Características Clave

- **Escaneo de Red y Puertos (Nmap):** Ejecución de sondeos con configuración dinámica. Detección profunda de puertos, estados, servicios, productos y versiones.
- **Identificación de Tecnologías (Wappalyzer):** Enumeración de infraestructuras frontend y backend (CMS, frameworks, bases de datos y servidores web).
- **Aislamiento Multi-Tenant (Soporte Multi-usuario):** Sistema seguro de autenticación por tokens (JWT). Los objetivos, historiales de escaneo y configuraciones globales están aislados por usuario.
- **Reportes PDF Unificados:** Generación dinámica de informes ejecutivos consolidados, agrupando en un mismo documento la telemetría de red (Nmap) y la superficie de ataque lógica (Wappalyzer).
- **Configuración Dinámica:** Panel de preferencias para modular los escaneos (agresividad y velocidad de detección) on-the-fly.

---

## Instalación y Despliegue

Sigue estos pasos para desplegar la plataforma localmente. Solo necesitarás tener instalado Git y [Docker](https://www.docker.com/).

### 1. Clonar el repositorio
Abre una terminal y clona el proyecto en tu máquina:
```bash
git clone https://github.com/Migu13/TFG-Vulnerability-Manager.git
cd TFG-Vulnerability-Manager
```

### 2. Levantar el proyecto (Docker Compose)
Construye y despliega los servicios (base de datos, backend y frontend) en segundo plano ejecutando:
```bash
docker-compose up --build -d
```

### 3. Ejecutar las migraciones de Alembic
Para que la base de datos PostgreSQL reciba la estructura de tablas inicial, ejecuta las migraciones directamente en el contenedor del backend:
```bash
docker-compose exec backend alembic upgrade head
```

### 4. Acceso a la Plataforma
- **Plataforma Web (UI):** [http://localhost:5173](http://localhost:5173)

---

## ⚠️ Aviso Legal (Disclaimer)

**Esta herramienta tiene fines estricta y puramente académicos.**

El autor no asume ninguna responsabilidad por el mal uso de esta plataforma, ni por los daños directos, indirectos o incidentales que puedan derivarse de su utilización. 

Queda **terminantemente prohibido** el uso de *VulnScan* para ejecutar escaneos u operaciones de reconocimiento contra servidores, aplicaciones, redes o infraestructuras sobre las que el usuario final no posea un permiso y autorización explícita por escrito de sus legítimos propietarios. El usuario asume toda la responsabilidad legal del uso que le dé a la herramienta, comprometiéndose a cumplir con todas las legislaciones locales e internacionales vigentes aplicables en materia de ciberseguridad y delitos informáticos.
