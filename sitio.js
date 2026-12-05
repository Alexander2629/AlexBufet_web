// sitio.js — funciones comunes de Alex Bufet (index.html y menu.html)
// ECMAScript moderno: const/let, funciones flecha, encadenamiento opcional (?.),
// fusión de nulos (??), Intl (hora de Managua) e IntersectionObserver.
// Se carga con "defer", sin módulos, para que también funcione abriendo el archivo con doble clic (file://).
'use strict';

const CLAVE_TEMA = 'alexBufetTema';

// ---------- 1. Modo claro / oscuro (color modes de Bootstrap 5.3) ----------
const temaGuardado = () => {
    try { return localStorage.getItem(CLAVE_TEMA); } catch { return null; }
};

const temaPreferido = () =>
    temaGuardado() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

const aplicarTema = (tema) => {
    document.documentElement.dataset.bsTheme = tema;
    for (const boton of document.querySelectorAll('[data-cambiar-tema]')) {
        const oscuro = tema === 'dark';
        boton.querySelector('i')?.setAttribute('class', oscuro ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill');
        boton.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
        boton.title = boton.getAttribute('aria-label');
    }
};

aplicarTema(temaPreferido());

document.addEventListener('click', (evento) => {
    if (!evento.target.closest('[data-cambiar-tema]')) return;
    const nuevo = document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(CLAVE_TEMA, nuevo); } catch { /* sin almacenamiento: solo cambia en pantalla */ }
    aplicarTema(nuevo);
});

// ---------- 2. Año automático en el pie ----------
for (const span of document.querySelectorAll('[data-anio]')) {
    span.textContent = new Date().getFullYear();
}

// ---------- 3. ¿Abierto ahora? (hora real de Managua, aunque el visitante esté en otro país) ----------
const TURNOS = [
    { nombre: 'Desayuno', inicio: 7 * 60,       fin: 10 * 60, textoInicio: '7:00 AM',  textoFin: '10:00 AM' },
    { nombre: 'Almuerzo', inicio: 11 * 60 + 30, fin: 15 * 60, textoInicio: '11:30 AM', textoFin: '3:00 PM' },
    { nombre: 'Cena',     inicio: 17 * 60,      fin: 20 * 60, textoInicio: '5:00 PM',  textoFin: '8:00 PM' },
];

const minutosEnManagua = () => {
    const partes = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Managua', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date());
    const valor = (tipo) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
    return valor('hour') * 60 + valor('minute');
};

const actualizarEstado = () => {
    const ahora = minutosEnManagua();
    const actual = TURNOS.find((t) => ahora >= t.inicio && ahora < t.fin);
    const siguiente = TURNOS.find((t) => ahora < t.inicio) ?? TURNOS[0];

    for (const insignia of document.querySelectorAll('[data-estado-local]')) {
        insignia.classList.toggle('abierto', Boolean(actual));
        insignia.classList.toggle('cerrado', !actual);
        insignia.textContent = actual
            ? `Abierto ahora · ${actual.nombre} hasta las ${actual.textoFin}`
            : `Cerrado ahora · ${siguiente.nombre} desde las ${siguiente.textoInicio}`;
    }

    // Resalta en la tabla de horario el turno que está en curso
    for (const fila of document.querySelectorAll('[data-turno]')) {
        fila.classList.toggle('turno-actual', fila.dataset.turno === actual?.nombre);
    }
};

actualizarEstado();
setInterval(actualizarEstado, 60_000);

// ---------- 4. Animación suave al aparecer las tarjetas ----------
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const elementosRevelar = document.querySelectorAll('.revelar');

if (sinMovimiento || !('IntersectionObserver' in window)) {
    elementosRevelar.forEach((el) => el.classList.add('visible'));
} else {
    const observador = new IntersectionObserver((entradas) => {
        for (const entrada of entradas) {
            if (!entrada.isIntersecting) continue;
            entrada.target.classList.add('visible');
            observador.unobserve(entrada.target);
        }
    }, { threshold: 0.15 });
    elementosRevelar.forEach((el) => observador.observe(el));
}

// ---------- 5. Botón "volver arriba" ----------
const botonArriba = document.getElementById('volverArriba');
if (botonArriba) {
    const revisarScroll = () => botonArriba.classList.toggle('mostrar', scrollY > 600);
    addEventListener('scroll', revisarScroll, { passive: true });
    revisarScroll();
    botonArriba.addEventListener('click', () => scrollTo({ top: 0, behavior: sinMovimiento ? 'auto' : 'smooth' }));
}

// ---------- 6. En el celular, cerrar el menú ☰ al tocar un enlace ----------
const menuPrincipal = document.getElementById('menuPrincipal');
menuPrincipal?.addEventListener('click', (evento) => {
    if (!evento.target.closest('.nav-link') || !menuPrincipal.classList.contains('show')) return;
    globalThis.bootstrap?.Collapse.getOrCreateInstance(menuPrincipal).hide();
});
