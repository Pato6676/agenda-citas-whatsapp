/* ==========================================================================
   AgendaPro Local — CONFIGURACIÓN DEL NEGOCIO
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que necesitas editar para adaptar la app a un
   cliente nuevo. Guía paso a paso: COMO_PERSONALIZAR.md
   ========================================================================== */
window.CONFIG_NEGOCIO = {
  /* ---------- Identidad ---------- */
  // Identificador interno (minúsculas, sin espacios). Separa los datos
  // guardados en el navegador. CÁMBIALO por cada cliente nuevo.
  id: "navaja-co-demo",
  nombre: "Navaja & Co.",
  giro: "Barber Studio",                  // barbería, spa, consultorio, taller…
  eslogan: "Corte, barba y estilo. Reserva en menos de un minuto.",
  monograma: "N&C",                       // 1–3 letras si no tienes logo
  logoUrl: "",                            // ej. "icons/logo.png" (opcional)

  /* ---------- Tema ---------- */
  tema: {
    modo: "oscuro",                       // "oscuro" | "claro"
    primario: "#d4a24c",                  // color de botones y acentos
    acento: "#8a5a2b"                     // segundo tono para degradados
  },

  /* ---------- Contacto ---------- */
  // Número que RECIBE las solicitudes: código de país + 10 dígitos, solo números.
  // México: 52 + número a 10 dígitos (ej. 525512345678).
  whatsapp: "525512345678",
  codigoPais: "52",                       // para recordatorios a los clientes
  direccion: "Av. Insurgentes Sur 1234, Col. Del Valle, CDMX",
  mapsUrl: "https://maps.google.com/?q=Av.+Insurgentes+Sur+1234+CDMX",
  instagram: "",                          // ej. "https://instagram.com/tu_negocio"

  /* ---------- Horario y agenda ---------- */
  diasLaborales: [1, 2, 3, 4, 5, 6],      // 0=Dom 1=Lun 2=Mar 3=Mié 4=Jue 5=Vie 6=Sáb
  horario: {
    inicio: "10:00",
    fin: "20:00",
    descanso: { inicio: "14:00", fin: "15:00" }   // usa null si no hay descanso
  },
  // Horario distinto para ciertos días (opcional). Ej. sábados más corto:
  horarioPorDia: {
    6: { inicio: "10:00", fin: "17:00", descanso: null }
  },
  diasFestivos: [],                       // fechas cerradas, ej. ["2026-12-25", "2027-01-01"]
  duracionBloque: 30,                     // minutos entre horarios disponibles (15, 20, 30, 60…)
  anticipacionMinutos: 60,                // tiempo mínimo entre "ahora" y la cita
  diasMaximosAdelante: 45,                // hasta cuántos días a futuro se puede reservar

  /* ---------- Panel del negocio ---------- */
  // PIN de 4–8 dígitos. Es solo un control de INTERFAZ local para evitar clics
  // accidentales de clientes; NO es seguridad real (ver README).
  pin: "1234",

  /* ---------- Comportamiento ---------- */
  moneda: "MXN",
  // Añade al mensaje de WhatsApp un código que el dueño puede pegar en el
  // Panel para registrar la cita automáticamente en su agenda.
  incluirCodigoEnMensaje: true,
  modoDemo: true,                         // true = precarga citas de ejemplo (poner en false al entregar)

  /* ---------- Catálogo de servicios ---------- */
  // id único sin espacios · duracion en minutos · precio en MXN
  servicios: [
    { id: "corte",     nombre: "Corte clásico",       duracion: 30, precio: 180, descripcion: "Corte a tijera o máquina, lavado y peinado." },
    { id: "fade",      nombre: "Fade / Degradado",    duracion: 45, precio: 220, descripcion: "Degradado preciso con acabado a navaja." },
    { id: "barba",     nombre: "Arreglo de barba",    duracion: 30, precio: 140, descripcion: "Perfilado, toalla caliente y aceite." },
    { id: "combo",     nombre: "Corte + Barba",       duracion: 60, precio: 310, descripcion: "El paquete completo con descuento." },
    { id: "cejas",     nombre: "Perfilado de cejas",  duracion: 15, precio: 60,  descripcion: "Diseño natural con navaja." },
    { id: "facial",    nombre: "Limpieza facial",     duracion: 45, precio: 280, descripcion: "Exfoliación, vapor y mascarilla." },
    { id: "tinte",     nombre: "Tinte / Camuflaje",   duracion: 60, precio: 350, descripcion: "Cobertura de canas con acabado natural." }
  ]
};
