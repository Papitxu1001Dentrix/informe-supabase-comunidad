-- ============================================================================
-- MÓDULO 2 (SUPA-BASE REAL): FUENTES ABIERTAS, TRAZABILIDAD EDITORIAL Y
-- CONSULTA DE RECORRIDOS FORMATIVOS
-- Organización: DigiThinkingers Dentrix Org-Memoria
-- Proyecto: salud-con-nutricion-digithinkingers (jjesoqawhpjfrygbjynh)
-- Autoría: Juan Daniel Blázquez Antón (Dentrix / Papitxu1001Dentrix)
-- Licencia: CC BY 4.0 Internacional
-- ============================================================================

-- 1. Tabla real de fuentes abiertas, universidades, investigación y datos públicos
CREATE TABLE IF NOT EXISTS public.guia_fuentes_abiertas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_fuente TEXT NOT NULL UNIQUE,
  nombre_fuente TEXT NOT NULL,
  categoria_tematica TEXT NOT NULL CHECK (categoria_tematica IN (
    'Repositorio Codigo Abierto',
    'Datos Publicos y Ciencia',
    'Salud y Nutricion',
    'Gobierno Abierto',
    'Ecosistema Local y Memoria'
  )),
  licencia_o_acceso TEXT NOT NULL,
  url_referencia TEXT NOT NULL,
  utilidad_formativa TEXT NOT NULL,
  ruta_sugerida TEXT NOT NULL DEFAULT 'Ruta Fundamental',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabla real de entradas editoriales con trazabilidad (Lectura, Fuente, Hipótesis, Revisión)
CREATE TABLE IF NOT EXISTS public.guia_trazabilidad_editorial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  autor_alias TEXT NOT NULL CHECK (char_length(trim(autor_alias)) BETWEEN 2 AND 80),
  tipo_registro TEXT NOT NULL CHECK (tipo_registro IN (
    'Lectura',
    'Fuente Abierta',
    'Hipotesis',
    'Revision'
  )),
  version_informe TEXT NOT NULL DEFAULT 'v1.0-2026-12',
  titulo_nota TEXT NOT NULL CHECK (char_length(trim(titulo_nota)) BETWEEN 3 AND 140),
  contenido TEXT NOT NULL CHECK (char_length(trim(contenido)) BETWEEN 5 AND 800),
  aprobado BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_fuentes_abiertas_categoria
  ON public.guia_fuentes_abiertas (categoria_tematica)
  WHERE activo = TRUE;

CREATE INDEX IF NOT EXISTS idx_trazabilidad_tipo_fecha
  ON public.guia_trazabilidad_editorial (tipo_registro, creado_en DESC)
  WHERE aprobado = TRUE;

-- 4. Función RPC real para resumen de fuentes abiertas y trazabilidad editorial
CREATE OR REPLACE FUNCTION public.obtener_resumen_mod02_supabase()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT jsonb_build_object(
    'total_fuentes_abiertas', (SELECT COUNT(*) FROM public.guia_fuentes_abiertas WHERE activo = TRUE),
    'total_registros_trazabilidad', (SELECT COUNT(*) FROM public.guia_trazabilidad_editorial WHERE aprobado = TRUE),
    'total_hipotesis', (SELECT COUNT(*) FROM public.guia_trazabilidad_editorial WHERE aprobado = TRUE AND tipo_registro = 'Hipotesis'),
    'consultado_en', NOW()
  );
$$;

-- 5. Activación de Row Level Security (ISO/IEC 27001)
ALTER TABLE public.guia_fuentes_abiertas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guia_trazabilidad_editorial ENABLE ROW LEVEL SECURITY;

-- Políticas de lectura pública para fuentes activas
DROP POLICY IF EXISTS "Lectura publica de fuentes abiertas activas" ON public.guia_fuentes_abiertas;
CREATE POLICY "Lectura publica de fuentes abiertas activas"
  ON public.guia_fuentes_abiertas
  FOR SELECT
  TO anon, authenticated
  USING (activo = TRUE);

-- Políticas de lectura e inserción controlada para trazabilidad editorial
DROP POLICY IF EXISTS "Lectura publica de trazabilidad aprobada" ON public.guia_trazabilidad_editorial;
CREATE POLICY "Lectura publica de trazabilidad aprobada"
  ON public.guia_trazabilidad_editorial
  FOR SELECT
  TO anon, authenticated
  USING (aprobado = TRUE);

DROP POLICY IF EXISTS "Insercion controlada de trazabilidad editorial" ON public.guia_trazabilidad_editorial;
CREATE POLICY "Insercion controlada de trazabilidad editorial"
  ON public.guia_trazabilidad_editorial
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    aprobado = TRUE
    AND char_length(trim(autor_alias)) BETWEEN 2 AND 80
    AND tipo_registro IN ('Lectura', 'Fuente Abierta', 'Hipotesis', 'Revision')
    AND char_length(trim(titulo_nota)) BETWEEN 3 AND 140
    AND char_length(trim(contenido)) BETWEEN 5 AND 800
  );

-- Permisos para roles PostgREST
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.guia_fuentes_abiertas TO anon, authenticated;
GRANT SELECT, INSERT ON public.guia_trazabilidad_editorial TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.obtener_resumen_mod02_supabase() TO anon, authenticated;

-- 6. Datos semilla reales y verificables del ecosistema
INSERT INTO public.guia_fuentes_abiertas (
  codigo_fuente, nombre_fuente, categoria_tematica, licencia_o_acceso, url_referencia, utilidad_formativa, ruta_sugerida
)
VALUES
  (
    'FNT-SB-01',
    'Repositorio Oficial Supabase',
    'Repositorio Codigo Abierto',
    'Código Abierto (Apache-2.0 / Open Source)',
    'https://github.com/supabase/supabase',
    'Referencia técnica de arquitectura PostgreSQL, Auth, Realtime, Storage, Edge Functions y vectores.',
    'Ruta Fundamental de Bases de Datos y APIs'
  ),
  (
    'FNT-DX-02',
    'Repositorio GitHub Papitxu1001Dentrix',
    'Ecosistema Local y Memoria',
    'CC BY 4.0 Internacional',
    'https://github.com/Papitxu1001Dentrix',
    'Espacio de documentación formativa, pruebas reales y evolución abierta del proyecto.',
    'Ruta de Datos Abiertos e Investigación'
  ),
  (
    'FNT-SN-03',
    'Portal SaludconNutricion.com (20017 Altza)',
    'Salud y Nutricion',
    'Recursos y protocolos del portal',
    'https://www.saludconnutricion.com/',
    'Marco de aplicación en divulgación de salud, nutrición, accesibilidad y publicación estructurada.',
    'Ruta de Datos Abiertos e Investigación'
  ),
  (
    'FNT-WC-04',
    'W3C WAI — Pautas WCAG 2.1 / WAI-AA',
    'Gobierno Abierto',
    'Estándar Público Abierto W3C',
    'https://www.w3.org/WAI/standards-guidelines/wcag/',
    'Criterios de accesibilidad web para lectores de pantalla, líneas Braille, foco visible y contraste.',
    'Ruta de IA, Vectores y Gobernanza'
  ),
  (
    'FNT-CC-05',
    'Creative Commons BY 4.0 Internacional',
    'Datos Publicos y Ciencia',
    'Licencia Abierta CC BY 4.0',
    'https://creativecommons.org/licenses/by/4.0/',
    'Marco legal claro para compartir, citar y adaptar materiales educativos e investigativos.',
    'Ruta de IA, Vectores y Gobernanza'
  )
ON CONFLICT (codigo_fuente) DO UPDATE
SET
  nombre_fuente = EXCLUDED.nombre_fuente,
  categoria_tematica = EXCLUDED.categoria_tematica,
  licencia_o_acceso = EXCLUDED.licencia_o_acceso,
  url_referencia = EXCLUDED.url_referencia,
  utilidad_formativa = EXCLUDED.utilidad_formativa,
  ruta_sugerida = EXCLUDED.ruta_sugerida;

INSERT INTO public.guia_trazabilidad_editorial (autor_alias, tipo_registro, version_informe, titulo_nota, contenido)
SELECT
  'Dentrix (Papitxu1001Dentrix)',
  'Hipotesis',
  'v1.0-2026-12',
  'Laboratorio didáctico de búsqueda semántica y trazabilidad abierta',
  'Combinar tablas relacionales de fuentes abiertas y notas tipadas con políticas RLS estrictas permite estudiar cómo evoluciona un recurso formativo sin perder auditoría.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.guia_trazabilidad_editorial WHERE titulo_nota = 'Laboratorio didáctico de búsqueda semántica y trazabilidad abierta'
);
