// pedidos.js — Registro de pedidos de Alex Bufet (versión 2)
// - Calcula el total de cada pedido y el total general en córdobas (Intl.NumberFormat).
// - Guarda los pedidos en el navegador (localStorage) para que no se borren al recargar.
// - Usa textContent (nunca innerHTML con datos del usuario) para evitar inyección de código (XSS).
// - Permite borrar un pedido, borrar todos y enviar el resumen por WhatsApp.
// ECMAScript moderno: Object.freeze, desestructuración, plantillas `${}`, ?. y ??,
// Object.groupBy (ES2024), Math.sumPrecise (ES2026, con alternativa si el navegador no lo tiene).
'use strict';

const CLAVE = 'alexBufetPedidos.v2';
const NUMERO_WHATSAPP = '50557419140';

const SERVICIOS = Object.freeze({
    ejecutivo: { nombre: 'Plato Ejecutivo', precio: 140, unidad: 'plato' },
    bufet:     { nombre: 'Bufet Libre',     precio: 220, unidad: 'persona' },
    bandeja:   { nombre: 'Bandeja por Peso', precio: 160, unidad: 'lb' },
});

const cordobas = new Intl.NumberFormat('es-NI', {
    style: 'currency', currency: 'NIO', currencyDisplay: 'symbol', maximumFractionDigits: 0,
});

// Suma exacta de ES2026 si existe; si no, la suma clásica con reduce
const sumar = (numeros) => Math.sumPrecise?.(numeros) ?? numeros.reduce((a, b) => a + b, 0);

const nuevoId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const crearPedido = ({ nombre, servicio, cantidad, detalle }) => ({
    id: nuevoId(), nombre, servicio, cantidad, detalle, creado: new Date().toISOString(),
});

const EJEMPLOS = [
    crearPedido({ nombre: 'Carlos Ruiz', servicio: 'bufet', cantidad: 2, detalle: 'Mesa para 2 personas' }),
    crearPedido({ nombre: 'Ana Mendoza', servicio: 'ejecutivo', cantidad: 1, detalle: 'Pollo asado y tajadas' }),
];

const totalDe = ({ servicio, cantidad }) => (SERVICIOS[servicio]?.precio ?? 0) * cantidad;

// ---------- Elementos de la página ----------
const formPedido = document.getElementById('formPedido');
const listaPedidos = document.getElementById('listaPedidos');
const totalPedidos = document.getElementById('totalPedidos');
const totalGeneral = document.getElementById('totalGeneral');
const resumenServicios = document.getElementById('resumenServicios');
const borrarPedidos = document.getElementById('borrarPedidos');
const enviarWhatsApp = document.getElementById('enviarWhatsApp');
const campoServicio = document.getElementById('tipoServicio');
const campoCantidad = document.getElementById('cantidadPedido');
const etiquetaCantidad = document.getElementById('unidadCantidad');
const vistaPrevia = document.getElementById('subtotalPedido');

// ---------- Guardar y leer ----------
const leerPedidos = () => {
    try {
        const guardado = localStorage.getItem(CLAVE);
        const lista = guardado ? JSON.parse(guardado) : null;
        return Array.isArray(lista) ? lista.filter((p) => p?.servicio in SERVICIOS) : structuredClone(EJEMPLOS);
    } catch {
        return structuredClone(EJEMPLOS);
    }
};

const guardarPedidos = (lista) => {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(lista));
    } catch {
        // Si el navegador no permite guardar, la tabla sigue funcionando en pantalla
    }
};

// ---------- Dibujar la tabla (siempre con textContent) ----------
const celda = (texto, { negrita = false, clase = '' } = {}) => {
    const td = document.createElement('td');
    if (clase) td.className = clase;
    const contenedor = negrita ? td.appendChild(document.createElement('strong')) : td;
    contenedor.textContent = texto;
    return td;
};

const mostrarPedidos = (lista) => {
    const filas = lista.map((pedido) => {
        const { nombre, precio, unidad } = SERVICIOS[pedido.servicio];
        const fila = document.createElement('tr');
        fila.dataset.id = pedido.id;
        fila.append(
            celda(pedido.nombre, { negrita: true }),
            celda(`${nombre} × ${pedido.cantidad} ${unidad}`),
            celda(pedido.detalle, { clase: 'texto-suave d-none d-sm-table-cell' }),
            celda(cordobas.format(precio * pedido.cantidad), { clase: 'text-end fw-semibold precio-tabla' }),
        );
        const tdBorrar = document.createElement('td');
        tdBorrar.className = 'text-end';
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'btn btn-sm btn-link text-danger p-0';
        boton.dataset.borrar = pedido.id;
        boton.setAttribute('aria-label', `Borrar el pedido de ${pedido.nombre}`);
        boton.innerHTML = '<i class="bi bi-trash3"></i>'; // contenido fijo, sin datos del usuario
        tdBorrar.append(boton);
        fila.append(tdBorrar);
        return fila;
    });

    if (filas.length === 0) {
        const vacia = document.createElement('tr');
        const td = celda('Todavía no hay pedidos registrados.', { clase: 'text-center texto-suave py-4' });
        td.colSpan = 5;
        vacia.append(td);
        filas.push(vacia);
    }

    listaPedidos.replaceChildren(...filas);
    totalPedidos.textContent = `${lista.length} ${lista.length === 1 ? 'pedido' : 'pedidos'}`;
    totalGeneral.textContent = cordobas.format(sumar(lista.map(totalDe)));

    // Resumen por tipo de servicio con Object.groupBy (ES2024)
    const grupos = Object.groupBy?.(lista, (p) => p.servicio) ?? {};
    resumenServicios.textContent = Object.entries(grupos)
        .map(([clave, items]) => `${SERVICIOS[clave].nombre}: ${items.length}`)
        .join(' · ') || 'Sin pedidos';

    enviarWhatsApp.disabled = lista.length === 0;
    borrarPedidos.disabled = lista.length === 0;
};

// ---------- Vista previa del subtotal mientras se llena el formulario ----------
const actualizarVistaPrevia = () => {
    const { precio, unidad } = SERVICIOS[campoServicio.value];
    const cantidad = Number(campoCantidad.value) || 0;
    etiquetaCantidad.textContent = unidad === 'lb' ? 'Libras' : unidad === 'persona' ? 'Personas' : 'Platos';
    vistaPrevia.textContent = cordobas.format(precio * cantidad);
};

// ---------- Eventos ----------
let pedidos = leerPedidos();
mostrarPedidos(pedidos);
actualizarVistaPrevia();

campoServicio.addEventListener('change', actualizarVistaPrevia);
campoCantidad.addEventListener('input', actualizarVistaPrevia);

formPedido.addEventListener('submit', (evento) => {
    evento.preventDefault();
    formPedido.classList.add('was-validated');
    if (!formPedido.checkValidity()) return;

    const datos = new FormData(formPedido);
    const pedido = crearPedido({
        nombre: String(datos.get('nombre')).trim(),
        servicio: String(datos.get('servicio')),
        cantidad: Number(datos.get('cantidad')),
        detalle: String(datos.get('detalle') ?? '').trim() || 'Sin detalle extra',
    });

    pedidos = [pedido, ...pedidos];
    guardarPedidos(pedidos);
    mostrarPedidos(pedidos);
    formPedido.reset();
    formPedido.classList.remove('was-validated');
    actualizarVistaPrevia();
    document.getElementById('nombreCliente').focus();
});

// Borrar un pedido (delegación de eventos: un solo escuchador para toda la tabla)
listaPedidos.addEventListener('click', (evento) => {
    const id = evento.target.closest('[data-borrar]')?.dataset.borrar;
    if (!id) return;
    pedidos = pedidos.filter((p) => p.id !== id);
    guardarPedidos(pedidos);
    mostrarPedidos(pedidos);
});

borrarPedidos.addEventListener('click', () => {
    if (!confirm('¿Borrar todos los pedidos registrados?')) return;
    pedidos = [];
    guardarPedidos(pedidos);
    mostrarPedidos(pedidos);
});

// Enviar el resumen por WhatsApp (el texto se codifica con encodeURIComponent)
enviarWhatsApp.addEventListener('click', () => {
    const lineas = pedidos.map((p, i) => {
        const { nombre, unidad } = SERVICIOS[p.servicio];
        return `${i + 1}. ${p.nombre}: ${nombre} × ${p.cantidad} ${unidad} = ${cordobas.format(totalDe(p))} (${p.detalle})`;
    });
    const mensaje = [
        'Hola Alex Bufet, estos son los pedidos:',
        ...lineas,
        `Total: ${cordobas.format(sumar(pedidos.map(totalDe)))}`,
    ].join('\n');
    open(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
});
