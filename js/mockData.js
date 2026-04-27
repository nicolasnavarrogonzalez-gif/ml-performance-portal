// ============================================================
// MOCK DATA — Métricas Operativas MercadoLibre
// Basado en Monitor Triage, Picking y Armado HU
// ============================================================

const MOCK_USERS = [
  { id: "usr_001", username: "n.navarro", nombre: "Nicolás Navarro González", password_hash: "Admin.2025!", role: "admin", equipo: "Light Sorting CLRM03",  fechaIngreso: "2023-01-15", activo: true, ldap: "nicnavarrogo", warehouse: "CLRM03", defaultProcess: "priority_sorting" },
  { id: "usr_002", username: "d.lastre",   nombre: "Darío Lastre Espinoza",       password_hash: "Dario.2025!",    role: "employee", equipo: "Representantes Chile", fechaIngreso: "2024-03-01", activo: true,  ldap: "ext_dalastra",  warehouse: "CLRM03" },
  { id: "usr_003", username: "m.saavedra", nombre: "Matías Saavedra Sanguinetti", password_hash: "Matias.2025!",   role: "employee", equipo: "Representantes Chile", fechaIngreso: "2024-02-15", activo: true,  ldap: "jozunigasala",  warehouse: "CLRM03" },
  { id: "usr_004", username: "d.paredes",  nombre: "Diego Paredes Contreras",     password_hash: "Diego.2025!",    role: "employee", equipo: "Representantes Chile", fechaIngreso: "2024-04-10", activo: true,  ldap: "ext_andypiza",  warehouse: "CLRM03" },
  { id: "usr_005", username: "m.merveille",nombre: "Miguel Merveille Merveille",  password_hash: "Miguel.2025!",   role: "employee", equipo: "Representantes Chile", fechaIngreso: "2024-01-20", activo: true,  ldap: "mmerveilleme",  warehouse: "CLRM03" },
  { id: "usr_006", username: "c.rojas",    nombre: "Carolina Rojas Muñoz",        password_hash: "Carolina.2025!", role: "employee", equipo: "Representantes Chile", fechaIngreso: "2024-05-01", activo: false, ldap: "baliagaqueza",  warehouse: "CLRM03" },
  { id: "usr_007", username: "f.zamorano", nombre: "Felipe Zamorano",             password_hash: "Zamor.2025!",    role: "admin",    equipo: "Picking CLRM03",       fechaIngreso: "2023-06-01", activo: true,  ldap: "fzamorano",     warehouse: "CLRM03", defaultProcess: "picking" }
];

function getProcessData(prodMeta, pNeta, util, unids) {
  const pEfe = pNeta * 1.1; 
  return {
    resumen: { prodNeta: pNeta, prodEfectiva: pEfe.toFixed(1), prodMeta: prodMeta, utilizacion: util, unidades: unids, tiempoEfectivo: "3h 15m", tiempoNoAsistido: "0h 45m", tiempoNoDisponible: "0h 10m" },
    distribucionTiempo: [
      { label: "Tiempo Efectivo", valor: util, color: "#3483FA" },
      { label: "Tiempo No Asistido", valor: (100 - util - 5).toFixed(1), color: "#FFE600" },
      { label: "Tiempo No Disponible", valor: 5.0, color: "#EF4444" }
    ],
    evolucionHoras: [
      { hora: "08:00", prodNeta: pNeta * 0.8, prodEfectiva: pEfe * 0.8 },
      { hora: "09:00", prodNeta: pNeta * 0.9, prodEfectiva: pEfe * 0.9 },
      { hora: "10:00", prodNeta: pNeta * 1.1, prodEfectiva: pEfe * 1.1 },
      { hora: "11:00", prodNeta: pNeta * 1.0, prodEfectiva: pEfe * 1.0 },
      { hora: "12:00", prodNeta: pNeta * 0.85, prodEfectiva: pEfe * 0.85 },
      { hora: "13:00", prodNeta: pNeta * 0.95, prodEfectiva: pEfe * 0.95 },
      { hora: "14:00", prodNeta: pNeta * 1.05, prodEfectiva: pEfe * 1.05 },
      { hora: "15:00", prodNeta: pNeta * 1.15, prodEfectiva: pEfe * 1.15 },
      { hora: "16:00", prodNeta: pNeta * 0.9, prodEfectiva: pEfe * 0.9 }
    ]
  };
}

const MOCK_METRICS = {
  // usr_002: SOLO PICKING
  usr_002: {
    perfil: 'picking',
    hoy: {
      feedbacksNuevos: 0,
      metricasGenerales: { netaGlobal: 148.7, fastStart: 12, strongFinish: 20, meelAccuracy: 99.5 },
      procesos: [
        { nombre: 'Picking', icon: '📦', neta: 148.7, pef: 162.3, utilizacion: 74, unidades: 1842 }
      ]
    },
    procesos: { picking: getProcessData(200.0, 148.7, 74.3, 1842) }, // para históricos
    feedbacks: [
      { tipo: "reconocimiento", fecha: "2026-04-24", motivo: "Top Performer de la Semana", comentarios: "Excelente desempeño durante el pick festival." },
      { tipo: "oportunidad", fecha: "2026-04-15", motivo: "Exceso de Tiempo No Asistido", comentarios: "Picos de tiempo no asistido." }
    ],
    tiempos: { colacionMinutos: 55, entreTareasMinutos: 4, fastStartMinutos: 12, strongFinishMinutos: 20 }
  },
  
  // usr_003: SOLO SHIPPING (2 Procesos: Sorting Prioritario y Armado HU)
  usr_003: {
    perfil: 'shipping',
    hoy: {
      feedbacksNuevos: 1,
      metricasGenerales: { netaGlobal: 145.0, fastStart: 9, strongFinish: 25, meelAccuracy: 98.2 },
      procesos: [
        { nombre: 'Sorting Prioritario', icon: '⚡', neta: 155.0, pef: 168.0, utilizacion: 88, unidades: 1200 },
        { nombre: 'Armado HU', icon: '🛠️', neta: 135.0, pef: 148.0, utilizacion: 85, unidades: 650 }
      ]
    },
    procesos: { shipping: getProcessData(150.0, 145.0, 89.0, 1850) },
    feedbacks: [{ tipo: "reconocimiento", fecha: "2026-04-20", motivo: "Récord de Unidades", comentarios: "Lograste procesar gran cantidad de unidades en shipping." }],
    tiempos: { colacionMinutos: 45, entreTareasMinutos: 5, fastStartMinutos: 9, strongFinishMinutos: 25 }
  },

  // usr_004: PERFIL MIXTO (Picking + Shipping)
  usr_004: {
    perfil: 'mixto',
    hoy: {
      feedbacksNuevos: 2,
      metricasGenerales: { netaGlobal: 105.0, fastStart: 18, strongFinish: 45, meelAccuracy: 92.0 },
      procesos: [
        { nombre: 'Picking', icon: '📦', neta: 120.5, pef: 135.0, utilizacion: 65, unidades: 520 },
        { nombre: 'Sorting Prioritario', icon: '⚡', neta: 95.0, pef: 105.0, utilizacion: 55, unidades: 300 }
      ]
    },
    procesos: { picking: getProcessData(200.0, 120.5, 65.0, 520), shipping: getProcessData(150.0, 95.0, 55.0, 300) },
    feedbacks: [
      { tipo: "oportunidad", fecha: "2026-04-23", motivo: "Baja Productividad", comentarios: "Necesitamos revisar tu técnica de picking." },
      { tipo: "oportunidad", fecha: "2026-04-10", motivo: "Tiempo de Colación Excedido", comentarios: "Se registraron 75 minutos de colación." }
    ],
    tiempos: { colacionMinutos: 75, entreTareasMinutos: 10, fastStartMinutos: 18, strongFinishMinutos: 45 }
  },

  // usr_005: PICKING
  usr_005: {
    perfil: 'picking',
    hoy: {
      feedbacksNuevos: 0,
      metricasGenerales: { netaGlobal: 162.0, fastStart: 5, strongFinish: 15, meelAccuracy: 100 },
      procesos: [
        { nombre: 'Picking', icon: '📦', neta: 162.0, pef: 178.5, utilizacion: 81, unidades: 2108 }
      ]
    },
    procesos: { picking: getProcessData(200.0, 162.0, 81.0, 2108) },
    feedbacks: [{ tipo: "reconocimiento", fecha: "2026-04-18", motivo: "Consistencia", comentarios: "Llevas 5 meses superando tu meta mensual." }],
    tiempos: { colacionMinutos: 60, entreTareasMinutos: 5, fastStartMinutos: 5, strongFinishMinutos: 15 }
  }
};

const MOCK_TEAM_STATS = {
  totalRepresentantes: 4, activos: 4, prodNetaEquipo: 144.3, prodEfectivaEquipo: 160.1, metaEquipo: 200.0, utilizacionEquipo: 72.7, unidadesTotales: 7062, tiempoEfectivo: "5h 27m",
  distribucionTiempoEquipo: [
    { label: "Tiempo Efectivo", valor: 56.7, color: "#3483FA" }, { label: "Tiempo No Asistido", valor: 28.5, color: "#FFE600" },
    { label: "Tiempo No en Modo Medido", valor: 5.4, color: "#E4E7EB" }, { label: "Tiempo No Disponible", valor: 0.0, color: "#EF4444" }
  ],
  evolucionEquipo: [
    { hora: "08:00", prodNeta: 120, prodEfectiva: 138, utilizacion: 62 }, { hora: "09:00", prodNeta: 134, prodEfectiva: 150, utilizacion: 68 },
    { hora: "10:00", prodNeta: 148, prodEfectiva: 163, utilizacion: 74 }, { hora: "11:00", prodNeta: 155, prodEfectiva: 170, utilizacion: 77 },
    { hora: "12:00", prodNeta: 140, prodEfectiva: 157, utilizacion: 71 }, { hora: "13:00", prodNeta: 128, prodEfectiva: 145, utilizacion: 66 },
    { hora: "14:00", prodNeta: 144, prodEfectiva: 160, utilizacion: 73 }, { hora: "15:00", prodNeta: 148, prodEfectiva: 164, utilizacion: 75 },
    { hora: "16:00", prodNeta: 143, prodEfectiva: 158, utilizacion: 72 }
  ],
  representantes: [
    { id: "usr_002", idMl: "2147189", nombre: "Darío Lastre Espinoza", ultimaActividad: "04:28 min", prodMeta: 200, prodEfectiva: 162.3, prodNeta: 148.7, utilizacion: 74, tiempoPrimerEstado: "0h 12 min", tiempoEfectivo: "5h 31 min", unidades: 1842, estado: "activo" },
    { id: "usr_003", idMl: "2119892", nombre: "Matías Saavedra Sanguinetti", ultimaActividad: "02:15 min", prodMeta: 200, prodEfectiva: 192.0, prodNeta: 176.4, utilizacion: 88, tiempoPrimerEstado: "0h 06 min", tiempoEfectivo: "6h 38 min", unidades: 2240, estado: "activo" },
    { id: "usr_004", idMl: "2260631", nombre: "Diego Paredes Contreras", ultimaActividad: "04:18 min", prodMeta: 200, prodEfectiva: 107.5, prodNeta: 90.1, utilizacion: 47, tiempoPrimerEstado: "3h 21 min", tiempoEfectivo: "3h 33 min", unidades: 872, estado: "alerta" },
    { id: "usr_005", idMl: "2427472", nombre: "Miguel Merveille Merveille", ultimaActividad: "03:44 min", prodMeta: 200, prodEfectiva: 178.5, prodNeta: 162.0, utilizacion: 81, tiempoPrimerEstado: "0h 37 min", tiempoEfectivo: "6h 05 min", unidades: 2108, estado: "activo" }
  ]
};

window.MOCK_USERS      = MOCK_USERS;
window.MOCK_METRICS    = MOCK_METRICS;
window.MOCK_TEAM_STATS = MOCK_TEAM_STATS;
