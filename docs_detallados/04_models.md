# backend/app/models/ — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

### ¿Qué es una Base de Datos Relacional?

Una **base de datos relacional** organiza la información en **tablas** (como hojas de cálculo), donde:
- Cada **fila** es un registro (un usuario, un objetivo, etc.).
- Cada **columna** define una propiedad (nombre, email, estado...).
- Las tablas se relacionan entre sí mediante **claves foráneas** (foreign keys).

**PostgreSQL** es el sistema gestor de base de datos relacional que usamos. Es como el motor que ejecuta las consultas SQL y gestiona el almacenamiento físico de los datos en disco.

### ¿Qué es SQL?

**SQL** (Structured Query Language) es el lenguaje estándar para hablar con bases de datos relacionales:
```sql
SELECT * FROM targets WHERE status = 'Finalizado';
INSERT INTO targets (name, type) VALUES ('Mi servidor', 'IP');
DELETE FROM targets WHERE id = 5;
```

### ¿Qué es SQLAlchemy y por qué lo usamos?

**SQLAlchemy** es un **ORM** (Object-Relational Mapper) para Python. Nos permite:
1. Definir las tablas de la base de datos como **clases Python** (en vez de SQL).
2. Hacer consultas como **código Python** (en vez de strings SQL).
3. El ORM traduce automáticamente entre ambos mundos.

Ventajas:
- **Seguridad**: Previene ataques SQL Injection automáticamente.
- **Productividad**: Escribes Python, no SQL.
- **Portabilidad**: Cambiar de PostgreSQL a MySQL requiere cambiar una línea, no reescribir todo el código SQL.

### ¿Qué es Alembic?

**Alembic** es la herramienta de migraciones que trabaja junto a SQLAlchemy. Gestiona los cambios en el esquema de la base de datos a lo largo del tiempo, de forma controlada y reversible.

---

## El archivo `models/user.py` — Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
import enum
from sqlalchemy import Integer, String, Enum
```

**`import enum`**
- `enum` es un módulo de la **librería estándar de Python** (no hay que instalarlo). Proporciona la clase `Enum` para crear enumeraciones.
- Una **enumeración** es un tipo especial que solo puede tener un conjunto fijo de valores predefinidos. Como los días de la semana (solo siete posibles valores).

**`from sqlalchemy import Integer, String, Enum`**
- Importa tipos de datos de SQLAlchemy:
  - `Integer` → Representa en Python el tipo SQL `INTEGER` (número entero).
  - `String` → Representa el tipo SQL `VARCHAR` (cadena de texto con longitud máxima).
  - `Enum` → Representa el tipo SQL `ENUM` (valor de un conjunto predefinido).
- Nota: `Enum` se importa tanto de Python (`import enum`) como de SQLAlchemy. Son cosas diferentes: el de Python define los valores posibles en Python, el de SQLAlchemy le dice a PostgreSQL cómo almacenarlos.

---

```python
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base
```

**`Mapped`**
- Clase de SQLAlchemy para **anotar tipos** de columnas. Le dice tanto a Python como al editor de código (VSCode) qué tipo de dato tendrá cada variable.
- Es la forma moderna (SQLAlchemy 2.0+) de definir columnas.

**`mapped_column`**
- Función que define una columna de la tabla. Dentro de ella especificamos el tipo SQL y las restricciones (primary key, nullable, etc.).

**`relationship`**
- Define una **relación** entre dos tablas. No es una columna física en la BD; es una abstracción de Python que permite navegar entre objetos relacionados (`user.targets`, `target.user`).

**`from app.models.base import Base`**
- `Base` es la clase base de la que heredan todos los modelos.
- Internamente contiene el registro (metadata) de todas las tablas. SQLAlchemy lo usa para crear/comparar el esquema de la BD.

---

### Bloque 2 — Definición del Enum

```python
class UserRole(str, enum.Enum):
    ADMIN = "admin"
    CLIENT = "client"
```

**`class UserRole`**
- Define una nueva clase Python llamada `UserRole`.

**`(str, enum.Enum)`**
- Los padres de la clase (herencia múltiple).
- `enum.Enum` → Hace que `UserRole` sea una enumeración. Sus instancias solo pueden ser los valores definidos en el cuerpo de la clase.
- `str` → Herencia adicional de la clase `str` de Python. Hace que cada valor del enum también sea un string de texto.
- La combinación `(str, enum.Enum)` permite que `UserRole.ADMIN == "admin"` sea `True`, lo que facilita la compatibilidad con FastAPI y la base de datos.

**`ADMIN = "admin"`**
- Un miembro del enum. El nombre (`ADMIN`) es el identificador Python, el valor (`"admin"`) es lo que se almacena en la base de datos.

**`CLIENT = "client"`**
- El segundo miembro. Solo existen dos roles posibles.

> Si intentas asignar `user.role = "superadmin"`, SQLAlchemy lanzará un error antes de llegar a la base de datos. Esto es **validación a nivel de modelo**.

---

### Bloque 3 — Definición de la clase User

```python
class User(Base):
    __tablename__ = "users"
```

**`class User(Base):`**
- Define la clase `User` que hereda de `Base`.
- Esta herencia le dice a SQLAlchemy: "Esta clase Python representa una tabla en la base de datos".
- Automáticamente registra `User` en el metadata de SQLAlchemy.

**`__tablename__ = "users"`**
- Atributo especial que SQLAlchemy lee para saber el **nombre exacto de la tabla** en PostgreSQL.
- Sin esto, SQLAlchemy usaría el nombre de la clase en minúsculas (`user`), pero es mejor ser explícito.
- La tabla resultante en PostgreSQL se llamará literalmente `users`.

---

### Bloque 4 — Columnas de la tabla Users

```python
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
```

**`id: Mapped[int]`**
- `: Mapped[int]` es una **anotación de tipo** (type hint). Le dice a Python y al IDE que `id` será un entero.
- Es puramente informativo para el lector y el editor, no cambia el comportamiento en tiempo de ejecución. SQLAlchemy lo usa para inferir validaciones.

**`= mapped_column(Integer, primary_key=True, autoincrement=True)`**
- El `=` asigna la definición de la columna a la variable `id`.
- `mapped_column(...)` → Define la columna con sus propiedades.
- `Integer` → Tipo SQL de la columna: `INTEGER` (un número entero de 32 bits, hasta ~2 mil millones).
- `primary_key=True` → Esta columna es la **clave primaria**. Significa:
  1. Debe ser única en toda la tabla (no pueden existir dos filas con el mismo `id`).
  2. No puede ser `NULL`.
  3. PostgreSQL crea automáticamente un índice único sobre ella para búsquedas rápidas.
- `autoincrement=True` → PostgreSQL asignará automáticamente el siguiente número disponible (1, 2, 3...) cuando se inserta una nueva fila. Nunca tenemos que calcular el ID nosotros.

**`email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)`**
- `String(255)` → Tipo SQL `VARCHAR(255)`: cadena de texto de máximo 255 caracteres.
- `unique=True` → No pueden existir dos usuarios con el mismo email. PostgreSQL crea automáticamente una **restricción UNIQUE** y un índice correspondiente.
- `nullable=False` → Esta columna es **obligatoria**. Equivale a `NOT NULL` en SQL. Si intentas crear un usuario sin email, la base de datos rechaza la operación.
- `index=True` → Crea un índice adicional en esta columna.

> **💡 Concepto: Índice de Base de Datos**
> Un **índice** es una estructura de datos auxiliar que acelera las búsquedas. Imagina un libro sin índice al final: para encontrar una palabra tienes que leer página por página. Con índice, vas directamente a la página correcta.
>
> Sin índice en `email`, buscar usuarios por email requiere revisar todos los registros (`O(n)`). Con índice, la búsqueda es casi instantánea (`O(log n)`).
>
> El coste: los índices ocupan espacio en disco y ralentizan ligeramente los INSERT/UPDATE.

---

```python
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.CLIENT, nullable=False)
```

**`hashed_password`**
- Nunca almacenamos contraseñas en texto plano. Almacenamos su **hash bcrypt**.
- Un hash es una huella digital unidireccional: puedes calcular el hash de "micontraseña", pero no puedes obtener "micontraseña" a partir del hash.
- Cuando el usuario quiere iniciar sesión, hasheamos la contraseña que introduce y comparamos con el hash almacenado. Si coinciden, la contraseña es correcta.

**`role: Mapped[UserRole]`**
- Tipo: `UserRole`, el enum que definimos antes.

**`Enum(UserRole)`**
- Le dice a SQLAlchemy que esta columna usa el tipo ENUM de PostgreSQL con los valores del enum Python `UserRole`.
- PostgreSQL creará el tipo `userrole` en la base de datos con los valores `('admin', 'client')`.

**`default=UserRole.CLIENT`**
- Valor por defecto si no se especifica al crear el usuario. Nuevos usuarios son `CLIENT` por defecto.
- Equivale a `DEFAULT 'client'` en SQL.

---

### Bloque 5 — Relaciones

```python
    targets: Mapped[list["Target"]] = relationship(
        "Target", back_populates="user", cascade="all, delete-orphan"
    )
```

**`targets: Mapped[list["Target"]]`**
- Esta columna no existe físicamente en la base de datos (no hay una columna `targets` en la tabla `users`).
- Es una relación virtual de SQLAlchemy. Cuando accedes a `user.targets`, SQLAlchemy ejecuta automáticamente el SQL: `SELECT * FROM targets WHERE user_id = user.id`.

**`"Target"`**
- El nombre de la clase relacionada (entre comillas porque se define después en otro archivo, evitando dependencias circulares).

**`back_populates="user"`**
- Configura la relación **bidireccional**:
  - Desde `user.targets` → lista de Targets del usuario.
  - Desde `target.user` → el usuario propietario del target.
- `back_populates` le dice a SQLAlchemy que estas dos relaciones (una en cada modelo) son las dos caras de la misma relación, y que debe mantenerlas sincronizadas.

**`cascade="all, delete-orphan"`**
- Define qu ocurre cuando se borra un usuario:
  - `all` → propaga todas las operaciones (save, merge, delete...) a los objetos relacionados.
  - `delete-orphan` → si un Target queda sin usuario (huérfano), se borra automáticamente.
- **Resultado final**: `DELETE FROM users WHERE id = 1` automáticamente borra todos los targets de ese usuario. Sin esto, la BD lanzaría un error de clave foránea.

---

## El archivo `models/target.py` — Análisis Línea por Línea

### Bloque 6 — Columnas específicas de Target

```python
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="Pendiente")
    scan_results: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
```

**`status: Mapped[str] = mapped_column(String(50), nullable=False, default="Pendiente")`**
- Guarda el estado actual del escaneo.
- Ciclo de vida: `"Pendiente"` → `"Escaneando"` → `"Finalizado"` (o `"Error"`).
- `default="Pendiente"` → Todo nuevo target empieza en estado "Pendiente".
- `String(50)` → 50 caracteres es suficiente para guardar "Escaneando" o "Finalizado".

**`scan_results: Mapped[Optional[dict]]`**
- `Optional[dict]` → `dict` o `None`. El campo puede no tener valor (antes de escanear).
- `dict` en Python corresponde a un objeto JSON.

**`mapped_column(JSON, nullable=True)`**
- `JSON` → Tipo de dato especial de PostgreSQL que almacena JSON de forma nativa, con soporte para consultas dentro del JSON.
- `nullable=True` → Este campo puede ser `NULL` (vacío). Equivale a omitir `NOT NULL` en SQL.
- Cuando Nmap termina, guardamos aquí el diccionario completo con todos los puertos y servicios encontrados.

---

```python
    user: Mapped["User"] = relationship("User", back_populates="targets")
    scans: Mapped[list["Scan"]] = relationship(
        "Scan", back_populates="target", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Target(id={self.id}, name='{self.name}', type='{self.type}')>"
```

**`user: Mapped["User"]`**
- La relación inversa: desde un target podemos acceder a su usuario con `target.user`.

**`scans: Mapped[list["Scan"]]`**
- Cada target puede tener múltiples registros históricos de escaneo en la tabla `Scan`.

**`def __repr__(self) -> str:`**
- `__repr__` es un método especial de Python que devuelve una representación textual del objeto.
- Se usa al hacer `print(target)` o al inspeccionar el objeto en un debugger.
- `-> str` → La anotación de tipo dice que devuelve un string.
- `f"<Target(...)>"` → Un f-string: cadena con variables `{self.id}` interpoladas en tiempo de ejecución.

---

## Esquema SQL Resultante

Cuando Alembic aplica las migraciones, crea estos objetos en PostgreSQL:

```sql
-- Tipo de dato personalizado para roles
CREATE TYPE userrole AS ENUM ('admin', 'client');
CREATE TYPE targettype AS ENUM ('IP', 'DOMAIN');

-- Tabla de usuarios
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,          -- autoincrement Integer
    email           VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role            userrole NOT NULL DEFAULT 'client'
);

-- Tabla de objetivos
CREATE TABLE targets (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(255) NOT NULL,
    type         targettype NOT NULL,
    target_value VARCHAR(255) NOT NULL,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status       VARCHAR(50) NOT NULL DEFAULT 'Pendiente',
    scan_results JSON
);
```
