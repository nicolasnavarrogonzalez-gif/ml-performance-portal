const API_BASE = 'http://localhost:5000';

const DIST_COLORS = {
  'Tiempo efectivo':          '#3483FA',
  'Ociosidad total':          '#FFE600',
  'No sistémico / no medido': '#E4E7EB',
  'No disponible':            '#EF4444',
};

const ApiService = {

  async getTeamStats(date, tlLdap, warehouse, process = 'priority_sorting') {
    const res = await fetch(
      `${API_BASE}/api/v1/team?date=${date}&tl_ldap=${tlLdap}&warehouse=${warehouse}&process=${encodeURIComponent(process)}`
    );
    if (!res.ok) throw new Error(`Error API ${res.status}`);
    const data = await res.json();
    return ApiService._adaptTeam(data, process);
  },

  async getProcesses(date, tlLdap, warehouse) {
    const res = await fetch(
      `${API_BASE}/api/v1/processes?date=${date}&tl_ldap=${tlLdap}&warehouse=${warehouse}`
    );
    if (!res.ok) throw new Error(`Error API ${res.status}`);
    return res.json();
  },

  async getOperatorStats(ldap, date, warehouse) {
    const res = await fetch(
      `${API_BASE}/api/v1/operator/${ldap}?date=${date}&warehouse=${warehouse}`
    );
    if (!res.ok) throw new Error(`Error API ${res.status}`);
    const data = await res.json();
    return ApiService._adaptOperator(data);
  },

  // Convierte respuesta de /api/v1/team al shape que espera admin-dashboard
  _adaptTeam(data, process) {
    const { summary, time_distribution, hourly_evolution, operators } = data;

    // Distribución de tiempo — 4 categorías con pct ya calculado en la API
    const distribucionTiempoEquipo = time_distribution.map(d => ({
      label: d.label,
      valor: d.pct,
      hrs:   d.hrs,
      color: DIST_COLORS[d.label] || d.color || '#9CA3AF',
    }));

    // Evolución horaria — prod_neta y prod_efectiva correctas
    const evolucionEquipo = hourly_evolution.map(h => ({
      hora:         h.label,
      prodNeta:     h.prod_neta,
      prodEfectiva: h.prod_efectiva,
      utilizacion:  h.utilizacion,
    }));

    // Representantes — una fila por operador con KPIs corregidos
    const representantes = operators.map(op => ({
      nombre:             op.nombre || op.ldap,
      ldap:               op.ldap,
      idMl:               op.operator_id || op.ldap,
      estado:             op.total_units > 0 ? 'activo' : 'inactivo',
      isNH:               op.is_nh === true,
      diasEnProceso:      op.dias_en_proceso,
      ultimaActividad:    '—',
      prodMeta:           0,
      prodNeta:           op.prod_neta,
      prodEfectiva:       op.prod_efectiva,
      utilizacion:        op.utilizacion,
      tiempoPrimerEstado: op.process_fmt || '—',
      tiempoEfectivo:     op.effective_fmt || `${op.effective_hrs}h`,
      unidades:           op.total_units,
    }));

    return {
      process,
      totalRepresentantes: operators.length,
      activos:             operators.filter(o => o.total_units > 0).length,
      prodNetaEquipo:      summary.prod_neta,
      prodEfectivaEquipo:  summary.prod_efectiva,
      utilizacionEquipo:   summary.utilizacion,
      unidadesTotales:     summary.total_units,
      tiempoEfectivo:      summary.effective_fmt || `${summary.effective_hrs}h`,
      tiempoProceso:       summary.process_fmt   || `${summary.process_hrs}h`,
      distribucionTiempoEquipo,
      evolucionEquipo,
      representantes,
    };
  },

  // Convierte respuesta de /api/v1/operator/:ldap al shape que espera employee-dashboard
  _adaptOperator(data) {
    const { summary, hourly_evolution } = data;

    const evolucionHoras = hourly_evolution
      .filter(h => h.units > 0)
      .map(h => ({ hora: `${h.hour}:00`, valor: h.uph }));

    return {
      ldap:          data.ldap,
      proceso:       data.proceso_madre,
      shift:         data.shift,
      manager:       data.manager,
      metricasHoy: {
        netaGlobal:    summary.prod_neta,
        meta:          summary.meta,
        totalUnidades: summary.total_units,
        tiempoEfectivo: `${summary.effective_hrs} hrs`,
      },
      evolucionHoras,
    };
  },

  async getEmployeeDay(ldap, date, warehouse) {
    const res = await fetch(
      `${API_BASE}/api/v1/employee/${ldap}?date=${date}&warehouse=${warehouse}`
    );
    if (!res.ok) throw new Error(`Error API ${res.status}`);
    const data = await res.json();
    return ApiService._adaptEmployee(data);
  },

  _adaptEmployee(data) {
    const { summary, procesos, hourly_evolution } = data;

    const PROC_ICONS = {
      priority_sorting: '⚡',
      light_sorting:    '🔵',
      hu_assembly:      '🛠️',
      dispatch:         '🚚',
      picking:          '📦',
      packing:          '📫',
      putwallin:        '🧩',
      xd_team_leader:   '👑',
    };

    const PROC_LABELS = {
      priority_sorting: 'Sorting Prioritario',
      light_sorting:    'Sorting Ligero',
      hu_assembly:      'Armado HU',
      dispatch:         'Despacho',
      picking:          'Picking',
      packing:          'Packing',
      putwallin:        'Put to Wall',
      xd_team_leader:   'Team Leader XD',
    };

    const fastStart      = data.fast_start_min    != null ? data.fast_start_min    : null;
    const fastStartOk    = data.fast_start_ok    === true;
    const strongFinish   = data.strong_finish_str || null;
    const strongFinishOk = data.strong_finish_ok  === true;
    const mealMin        = data.meal_min          != null ? data.meal_min          : null;
    const mealOk         = data.meal_ok           === true;
    const colacion       = mealMin || 0;
    const ocio           = Math.max(0, (data.idle_total_min || 0) - colacion);

    // Neta global = suma de units / suma de sist_hrs (todas las actividades)
    const totalUnits    = procesos.reduce((s, p) => s + p.units, 0);
    const totalSistHrs  = procesos.reduce((s, p) => s + (p.sist_hrs || 0), 0);
    const totalEffHrs   = procesos.reduce((s, p) => s + (p.eff_hrs  || 0), 0);
    const netaGlobal    = totalSistHrs > 0 ? Math.round(totalUnits / totalSistHrs * 10) / 10 : summary.prod_neta;
    const pefGlobal     = totalEffHrs  > 0 ? Math.round(totalUnits / totalEffHrs  * 10) / 10 : summary.prod_efectiva;
    const utilGlobal    = totalSistHrs > 0 ? Math.round(totalEffHrs / totalSistHrs * 1000) / 10 : summary.utilizacion;

    // Distribución de tiempo correcta (desde summary)
    const pctNoAsist = Math.round(Math.max(0, 100 - (summary.utilizacion || 0) - 5) * 10) / 10;

    return {
      ldap:       data.ldap,
      shift:      data.shift,
      manager:    data.manager,
      warehouse:  data.warehouse,
      date:       data.date,
      hoy: {
        metricasGenerales: {
          netaGlobal:      netaGlobal,
          pefGlobal:       pefGlobal,
          utilizacion:     utilGlobal,
          fastStart:       fastStart,
          fastStartOk:     fastStartOk,
          strongFinish:    strongFinish,
          strongFinishOk:  strongFinishOk,
          meelAccuracy:    mealMin != null ? Math.min(100, Math.round(mealMin / 60 * 100)) : null,
          mealMin:         mealMin,
          mealOk:          mealOk,
        },
        procesos: procesos
          .filter(p => p.units > 0)
          .map(p => ({
            nombre:      PROC_LABELS[p.process] || p.process?.replace(/_/g, ' ') || '—',
            icon:        PROC_ICONS[p.process]  || '📊',
            neta:        p.prod_neta,
            pef:         p.prod_efectiva,
            utilizacion: p.utilizacion,
            unidades:    p.units,
          })),
        feedbacksNuevos: 0,
      },
      rendimiento: {
        prodNeta:    summary.prod_neta,
        prodPef:     summary.prod_efectiva,
        meta:        summary.meta || 0,
        utilizacion: summary.utilizacion,
        evolucionHoras: hourly_evolution
          .filter(h => h.units > 0)
          .map(h => ({ hora: h.label || `${h.hour}:00`, prodNeta: h.prod_neta, prodEfectiva: h.prod_efectiva })),
        distribucionTiempo: [
          { label: 'Tiempo Efectivo',       valor: Math.round(summary.utilizacion * 10) / 10, color: '#3483FA' },
          { label: 'Tiempo No Asistido',    valor: pctNoAsist,                                color: '#FFE600' },
          { label: 'Tiempo No Disponible',  valor: 5,                                         color: '#EF4444' },
        ],
      },
      tiempos: {
        colacionMinutos:     colacion,
        entreTareasMinutos:  ocio,
        fastStartMinutos:    fastStart,
        strongFinishMinutos: null,
      },
    };
  },

  // Fecha de hoy en formato YYYY-MM-DD
  today() {
    return new Date().toISOString().slice(0, 10);
  },

  yesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  },
};
