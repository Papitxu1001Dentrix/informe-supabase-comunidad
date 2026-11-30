# Documentación Técnica de la Capa Supabase / PostgreSQL

**Organización:** DigiThinkingers Dentrix Org-Memoria  
**Proyectos compatibles:** `salud-con-nutricion-digithinkingers` / `archivo-memoria-euskadi`  
**Repositorio vinculado:** `https://github.com/Papitxu1001Dentrix`  
**Licencia:** CC BY 4.0 Internacional

---

## 1. Arquitectura de Datos Implementada (`supabase/schema.sql`)

### Tabla `public.guia_supabase_recursos`
Almacena los módulos conceptuales y tecnológicos del informe para su consulta dinámica mediante la API REST automática de Supabase (`PostgREST`):
* `id` (`UUID`, clave primaria generada con `gen_random_uuid()`).
* `codigo` (`TEXT`, identificador único como `PG-CORE-01`, `AI-VEC-05`).
* `categoria` (`TEXT`, validada mediante restricción `CHECK`).
* `titulo`, `descripcion`, `formula_asociada`, `nivel_formativo`, `activo` y `creado_en`.

### Tabla `public.guia_supabase_aportaciones`
Permite registrar notas formativas y reflexiones de estudio desde la interfaz web con validación de longitud directamente en el motor PostgreSQL (`CHECK` entre 2–80 caracteres para el alias y 5–600 para el mensaje).

### Función RPC `public.obtener_resumen_guia_supabase()`
Función SQL de solo lectura (`STABLE`, `SECURITY INVOKER`) que devuelve un objeto `JSONB` con el recuento actualizado de recursos activos, categorías temáticas y aportaciones registradas.

---

## 2. Seguridad y Políticas Row Level Security (RLS)

Conforme a las buenas prácticas de seguridad de la información (**ISO/IEC 27001**):
1. **RLS activado obligatoriamente** en ambas tablas (`ENABLE ROW LEVEL SECURITY`).
2. **Lectura pública controlada (`SELECT`):** El rol `anon` solo puede leer recursos con `activo = TRUE` y aportaciones con `aprobado = TRUE`.
3. **Inserción pública acotada (`INSERT`):** El rol `anon` únicamente puede insertar nuevas aportaciones que cumplan las restricciones de longitud y estado. Ningún visitante público puede modificar (`UPDATE`) ni borrar (`DELETE`) registros.
4. **Protección de credenciales:** La clave `service_role` nunca se incluye en ningún archivo del repositorio ni del frontend.

---

## 3. Pasos Exactos de Conexión (Sin SSH)

1. **Subir los archivos a GitHub (`Papitxu1001Dentrix`):**
   * `index.html`
   * `README.md`
   * `assets/css/styles.css`
   * `assets/js/app.js`
   * `assets/js/supabase-config.js`
   * `assets/js/supabase-client.js`
   * `supabase/schema.sql`
   * `supabase/README_SUPABASE.md`
2. **Crear las tablas y funciones en Supabase:**
   * Abre tu proyecto en **DigiThinkingers Dentrix Org-Memoria** (`salud-con-nutricion-digithinkingers` o `archivo-memoria-euskadi`).
   * Ve a **SQL Editor → New query**, pega el contenido íntegro de `supabase/schema.sql` y pulsa **Run**.
3. **Obtener las credenciales públicas:**
   * Ve a **Project Settings → API** (o **Data API**).
   * Copia la **Project URL** y la clave pública **anon / publishable key**.
   * Pégalas en `assets/js/supabase-config.js` y haz commit en GitHub.
4. **Vincular el repositorio en Supabase (Opcional para sincronización GitHub):**
   * En Supabase, abre **Project Settings → Integrations → GitHub** (o **Account Settings → Connections → GitHub**).
   * Selecciona el repositorio creado en `Papitxu1001Dentrix` para mantener asociada la integración.
