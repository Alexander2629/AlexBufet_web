// Registro de pedidos de Alex Bufet
// - Guarda los pedidos en el navegador (localStorage) para que no se borren al recargar.
// - Usa textContent en vez de innerHTML para que nadie pueda inyectar código (XSS).

const CLAVE = 'alexBufetPedidos';

const formPedido = document.getElementById('formPedido');
const listaPedidos = document.getElementById('listaPedidos');
const totalPedidos = document.getElementById('totalPedidos');
const borrarPedidos = document.getElementById('borrarPedidos');

// Pedidos de ejemplo que se muestran la primera vez
const ejemplos = [
    { nombre: 'Carlos Ruiz', servicio: 'Bufet Libre (C$ 220)', detalle: 'Mesa para 2 personas' },
    { nombre: 'Ana Mendoza', servicio: 'Plato Ejecutivo (C$ 140)', detalle: 'Pollo asado y tajadas' }
];

function leerPedidos() {
    try {
        const guardado = localStorage.getItem(CLAVE);
        return guardado ? JSON.parse(guardado) : ejemplos.slice();
    } catch (e) {
        return ejemplos.slice();
    }
}

function guardarPedidos(pedidos) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(pedidos));
    } catch (e) {
        // Si el navegador no permite guardar, la tabla sigue funcionando en pantalla
    }
}

function crearCelda(texto, negrita) {
    const celda = document.createElement('td');
    if (negrita) {
        const strong = document.createElement('strong');
        strong.textContent = texto;
        celda.appendChild(strong);
    } else {
        celda.textContent = texto;
    }
    return celda;
}

function mostrarPedidos(pedidos) {
    listaPedidos.replaceChildren();
    pedidos.forEach(function (p) {
        const fila = document.createElement('tr');
        fila.appendChild(crearCelda(p.nombre, true));
        fila.appendChild(crearCelda(p.servicio, false));
        fila.appendChild(crearCelda(p.detalle, false));
        listaPedidos.appendChild(fila);
    });
    totalPedidos.textContent = pedidos.length + (pedidos.length === 1 ? ' pedido' : ' pedidos');
}

let pedidos = leerPedidos();
mostrarPedidos(pedidos);

formPedido.addEventListener('submit', function (evento) {
    evento.preventDefault();
    const nombre = document.getElementById('nombreCliente').value.trim();
    if (!nombre) return;
    const servicio = document.getElementById('tipoServicio').value;
    const detalle = document.getElementById('detallePedido').value.trim() || 'Sin detalle extra';

    pedidos.unshift({ nombre: nombre, servicio: servicio, detalle: detalle });
    guardarPedidos(pedidos);
    mostrarPedidos(pedidos);
    formPedido.reset();
});

borrarPedidos.addEventListener('click', function () {
    if (!confirm('¿Borrar todos los pedidos registrados?')) return;
    pedidos = [];
    guardarPedidos(pedidos);
    mostrarPedidos(pedidos);
});
