-- ============================================================================
-- SUPABASE: INFORME NARRATIVO FORMATIVO Y GUÍA ABIERTA
-- Esquema PostgreSQL, Funciones, Seguridad RLS y Datos Semilla
-- Organización: DigiThinkingers Dentrix Org-Memoria
-- Autoría: Juan Daniel Blázquez Antón (Dentrix / Papitxu1001Dentrix)
-- Licencia: CC BY 4.0 Internacional
-- ============================================================================

-- 1. Extensiones útiles (pgcrypto ya viene activa en Supabase, aseguramos disponibilidad)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabla principal: marcadores y recursos técnicos del ecosistema
CREATE TABLE IF NOT EXISTS public.guia_supabase_recursos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL UNIQUE,
  categoria TEXT NOT NULL CHECK (categoria IN (
    'Nucleo PostgreSQL',
    'Seguridad y Auth',
    'APIs y Realtime',
    'Storage y Edge',
    'IA y Vectores',
    'Universidad e Investigacion'
  )),
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  formula_asociada TEXT,
  nivel_formativo TEXT NOT NULL DEFAULT 'Intermedio',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabla comunitaria: notas de estudio y aportaciones ciudadanas / académicas
CREATE TABLE IF NOT EXISTS public.guia_supabase_aportaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  autor_alias TEXT NOT NULL CHECK (char_length(trim(autor_alias)) BETWEEN 2 AND 80),
  ambito TEXT NOT NULL DEFAULT 'Estudio General',
  mensaje TEXT NOT NULL CHECK (char_length(trim(mensaje)) BETWEEN 5 AND 600),
  aprobado BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Índices para rendimiento en consultas públicas
CREATE INDEX IF NOT EXISTS idx_guia_recursos_categoria
  ON public.guia_supabase_recursos (categoria)
  WHERE activo = TRUE;

CREATE INDEX IF NOT EXISTS idx_guia_aportaciones_fecha
  ON public.guia_supabase_aportaciones (creado_en DESC)
  WHERE aprobado = TRUE;

-- 5. Función PostgreSQL (RPC) para obtener métricas vivas del ecosistema
CREATE OR REPLACE FUNCTION public.obtener_resumen_guia_supabase()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT jsonb_build_object(
    'total_recursos_activos', (SELECT COUNT(*) FROM public.guia_supabase_recursos WHERE activo = TRUE),
    'total_categorias', (SELECT COUNT(DISTINCT categoria) FROM public.guia_supabase_recursos WHERE activo = TRUE),
    'total_aportaciones', (SELECT COUNT(*) FROM public.guia_supabase_aportaciones WHERE aprobado = TRUE),
    'ultima_actualizacion', NOW()
  );
$$;

-- 6. Activar Row Level Security (RLS) conforme a ISO/IEC 27001 y buenas prácticas
ALTER TABLE public.guia_supabase_recursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guia_supabase_aportaciones ENABLE ROW LEVEL SECURITY;

-- Políticas para recursos (lectura pública de registros activos; escritura restringida al administrador)
DROP POLICY IF EXISTS "Lectura publica de recursos activos" ON public.guia_supabase_recursos;
CREATE POLICY "Lectura publica de recursos activos"
  ON public.guia_supabase_recursos
  FOR SELECT
  TO anon, authenticated
  USING (activo = TRUE);

-- Políticas para aportaciones (lectura pública de aprobadas + inserción controlada)
DROP POLICY IF EXISTS "Lectura publica de aportaciones aprobadas" ON public.guia_supabase_aportaciones;
CREATE POLICY "Lectura publica de aportaciones aprobadas"
  ON public.guia_supabase_aportaciones
  FOR SELECT
  TO anon, authenticated
  USING (aprobado = TRUE);

DROP POLICY IF EXISTS "Insercion comunitaria controlada" ON public.guia_supabase_aportaciones;
CREATE POLICY "Insercion comunitaria controlada"
  ON public.guia_supabase_aportaciones
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    aprobado = TRUE
    AND char_length(trim(autor_alias)) BETWEEN 2 AND 80
    AND char_length(trim(mensaje)) BETWEEN 5 AND 600
  );

-- Permisos explícitos para roles públicos de PostgREST
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.guia_supabase_recursos TO anon, authenticated;
GRANT SELECT, INSERT ON public.guia_supabase_aportaciones TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.obtener_resumen_guia_supabase() TO anon, authenticated;

-- 7. Datos semilla iniciales (idempotentes)
INSERT INTO public.guia_supabase_recursos (codigo, categoria, titulo, descripcion, formula_asociada, nivel_formativo)
VALUES
  ('PG-CORE-01', 'Nucleo PostgreSQL', 'Motor Relacional y Extensibilidad', 'Base de datos empresarial con más de tres décadas de evolución, integridad ACID y soporte nativo para extensiones.', 'Valor Digital = Datos + Seguridad + Disponibilidad', 'Fundamental'),
  ('AUTH-JWT-02', 'Seguridad y Auth', 'Identidad Digital, JWT y Row Level Security', 'Control granular de acceso por fila directamente en PostgreSQL mediante tokens JWT y roles.', 'Seguridad = Autenticacion + Politicas RLS', 'Intermedio'),
  ('API-RT-03', 'APIs y Realtime', 'REST, GraphQL y WebSockets en Tiempo Real', 'Exposición automática de tablas como APIs y difusión instantánea de eventos INSERT, UPDATE y DELETE.', 'Utilidad = Informacion x Accesibilidad', 'Intermedio'),
  ('STG-EDGE-04', 'Storage y Edge', 'Almacenamiento Estructurado y Edge Functions', 'Gestión de archivos multimedia vinculada a permisos SQL y ejecución distribuida de baja latencia.', 'Escalabilidad = Automatizacion + Arquitectura', 'Avanzado'),
  ('AI-VEC-05', 'IA y Vectores', 'Embeddings, Búsqueda Semántica y RAG', 'Indexación vectorial en PostgreSQL (pgvector) para recuperación contextual y bibliotecas digitales.', 'Inteligencia Artificial = Datos + Modelos + Recuperacion Contextual', 'Avanzado'),
  ('UNI-GOV-06', 'Universidad e Investigacion', 'Ciencia Abierta, Salud y Gobierno Abierto', 'Infraestructura auditable para repositorios académicos, investigación biomédica y participación ciudadana.', 'Innovacion = Tecnologia x Comunidad', 'Institucional')
ON CONFLICT (codigo) DO UPDATE
SET
  titulo = EXCLUDED.titulo,
  descripcion = EXCLUDED.descripcion,
  formula_asociada = EXCLUDED.formula_asociada,
  nivel_formativo = EXCLUDED.nivel_formativo;

INSERT INTO public.guia_supabase_aportaciones (autor_alias, ambito, mensaje)
SELECT
  'Dentrix (Papitxu1001Dentrix)',
  'Arquitectura y Estudio Abierto',
  'Apertura inicial del cuaderno vivo conectado entre GitHub (Papitxu1001Dentrix) y DigiThinkingers Dentrix Org-Memoria.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.guia_supabase_aportaciones WHERE autor_alias = 'Dentrix (Papitxu1001Dentrix)'
);
