/**
 * ============================================================================
 * MOTOR DE CONEXIÓN EN VIVO CON SUPABASE (REST API + RPC POSTGRESQL)
 * Organización: DigiThinkingers Dentrix Org-Memoria
 * Proyecto: salud-con-nutricion-digithinkingers (jjesoqawhpjfrygbjynh)
 * Repositorio: https://github.com/Papitxu1001Dentrix
 * ============================================================================
 */
(function () {
  "use strict";

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function isConfigured(cfg) {
    return (
      cfg &&
      cfg.enabled === true &&
      typeof cfg.projectUrl === "string" &&
      cfg.projectUrl.startsWith("https://") &&
      !cfg.projectUrl.includes("PON-AQUI") &&
      typeof cfg.anonKey === "string" &&
      cfg.anonKey.length > 20 &&
      !cfg.anonKey.includes("PON-AQUI")
    );
  }

  document.addEventListener("DOMContentLoaded", function () {
    const statusBox = document.getElementById("supabase-live-status");
    const metricsBox = document.getElementById("supabase-live-metrics");
    const resourcesList = document.getElementById("supabase-live-resources");
    const notesList = document.getElementById("supabase-live-notes");
    const noteForm = document.getElementById("supabase-note-form");
    const formFeedback = document.getElementById("supabase-form-feedback");

    if (!statusBox) return;

    const cfg = window.SUPABASE_GUIA_CONFIG;

    if (!isConfigured(cfg)) {
      statusBox.textContent =
        "Modo local listo: introduce tu Project URL y tu clave pública publishable/anon en assets/js/supabase-config.js para activar la lectura y escritura en vivo con PostgreSQL.";
      return;
    }

    const baseUrl = cfg.projectUrl.replace(/\/+$/, "");
    const headers = {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${cfg.anonKey}`,
      "Content-Type": "application/json"
    };

    async function loadMetrics() {
      if (!metricsBox) return;
      const res = await fetch(`${baseUrl}/rest/v1/rpc/obtener_resumen_guia_supabase`, {
        method: "POST",
        headers: headers,
        body: "{}"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} al consultar métricas RPC`);
      const data = await res.json();
      metricsBox.innerHTML = `
        <li><strong>Recursos activos en PostgreSQL:</strong> ${escapeHtml(data.total_recursos_activos)}</li>
        <li><strong>Categorías temáticas:</strong> ${escapeHtml(data.total_categorias)}</li>
        <li><strong>Aportaciones registradas:</strong> ${escapeHtml(data.total_aportaciones)}</li>
      `;
    }

    async function loadResources() {
      if (!resourcesList) return;
      const url = `${baseUrl}/rest/v1/guia_supabase_recursos?select=codigo,categoria,titulo,descripcion,formula_asociada,nivel_formativo&activo=eq.true&order=codigo.asc`;
      const res = await fetch(url, { headers: headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} al cargar recursos`);
      const rows = await res.json();

      if (!Array.isArray(rows) || rows.length === 0) {
        resourcesList.innerHTML = "<p>No hay recursos activos publicados todavía.</p>";
        return;
      }

      resourcesList.innerHTML = rows
        .map(
          (row) => `
          <article class="info-card">
            <p class="micro-note"><strong>${escapeHtml(row.codigo)}</strong> · ${escapeHtml(row.categoria)} (${escapeHtml(row.nivel_formativo)})</p>
            <h3>${escapeHtml(row.titulo)}</h3>
            <p>${escapeHtml(row.descripcion)}</p>
            ${row.formula_asociada ? `<p class="flow-diagram">${escapeHtml(row.formula_asociada)}</p>` : ""}
          </article>
        `
        )
        .join("");
    }

    async function loadNotes() {
      if (!notesList) return;
      const url = `${baseUrl}/rest/v1/guia_supabase_aportaciones?select=autor_alias,ambito,mensaje,creado_en&aprobado=eq.true&order=creado_en.desc&limit=10`;
      const res = await fetch(url, { headers: headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} al cargar aportaciones`);
      const rows = await res.json();

      if (!Array.isArray(rows) || rows.length === 0) {
        notesList.innerHTML = "<li>Aún no hay notas de estudio registradas.</li>";
        return;
      }

      notesList.innerHTML = rows
        .map((item) => {
          const fecha = new Date(item.creado_en).toLocaleString("es-ES");
          return `
            <li class="sub-block">
              <p><strong>${escapeHtml(item.autor_alias)}</strong> · <em>${escapeHtml(item.ambito)}</em> · <span class="micro-note">${escapeHtml(fecha)}</span></p>
              <p>${escapeHtml(item.mensaje)}</p>
            </li>
          `;
        })
        .join("");
    }

    async function refreshAll() {
      try {
        statusBox.textContent = `Conectando con Supabase (${cfg.projectLabel})...`;
        await Promise.all([loadMetrics(), loadResources(), loadNotes()]);
        statusBox.textContent = `Conectado en vivo con PostgreSQL en Supabase (${cfg.projectLabel}).`;
      } catch (err) {
        statusBox.textContent = `No se pudo completar la conexión con Supabase: ${err.message}. Verifica ejecución de supabase/schema.sql y políticas RLS.`;
      }
    }

    if (noteForm) {
      noteForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const aliasInput = document.getElementById("nota-autor");
        const ambitoInput = document.getElementById("nota-ambito");
        const mensajeInput = document.getElementById("nota-mensaje");

        const payload = {
          autor_alias: (aliasInput.value || "").trim(),
          ambito: (ambitoInput.value || "Estudio General").trim(),
          mensaje: (mensajeInput.value || "").trim()
        };

        if (payload.autor_alias.length < 2 || payload.mensaje.length < 5) {
          if (formFeedback) {
            formFeedback.textContent = "Completa tu nombre/alias (mín. 2 caracteres) y tu nota (mín. 5 caracteres).";
          }
          return;
        }

        try {
          if (formFeedback) formFeedback.textContent = "Guardando aportación en PostgreSQL...";
          const res = await fetch(`${baseUrl}/rest/v1/guia_supabase_aportaciones`, {
            method: "POST",
            headers: Object.assign({}, headers, { Prefer: "return=minimal" }),
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          mensajeInput.value = "";
          if (formFeedback) formFeedback.textContent = "Aportación registrada correctamente en Supabase.";
          await Promise.all([loadMetrics(), loadNotes()]);
        } catch (err) {
          if (formFeedback) {
            formFeedback.textContent = `Error al registrar la aportación: ${err.message}`;
          }
        }
      });
    }

    refreshAll();
  });
})();
