const CLAVE = 'inventario-v1';
const $ = id => document.getElementById(id);
let datos = { unidades: 30, coste: 26000, sabores: [], ventas: [] }; // dinero en céntimos
let editando = null;

try {
  const g = JSON.parse(localStorage.getItem(CLAVE));
  if (valido(g)) datos = g;
} catch (e) {}

// Lista de sabores (se carga una sola vez). El número es cuántos había en el primer pedido.
if (datos.semilla !== 2) {
  const LISTA = [['Lemon lime', 8], ['Coco loco', 2], ['Sex on the beach', 6], ['Strawberry banana', 0], ['Cheesecake', 0],
    ['Black night', 0], ['Moscow ultraviolet', 0], ['Black ice dragon fruit strawberry', 0], ['Watermelon ice', 6],
    ['Triple melon', 0], ['Love 66', 6], ['Monster mango', 0], ['Peach mango pineapple', 2], ['Red rush', 0], ['Piña colada', 0]];
  const nombreNuevo = n => n.trim().toLowerCase() === 'sex beach' ? 'Sex on the beach' : n;
  datos.ventas.forEach(v => v.sabor = nombreNuevo(v.sabor));
  datos.sabores.forEach(x => x.nombre = nombreNuevo(x.nombre));
  // si ya tenías sabores o ventas guardados, se respetan tus cantidades
  const estrenar = !datos.semilla && (!datos.ventas.length || !datos.sabores.length);
  const antes = estrenar ? [] : datos.sabores;
  const busca = (l, n) => l.find(x => x.nombre.trim().toLowerCase() === n.toLowerCase());
  datos.sabores = LISTA.map(([nombre, cantidad]) => ({ nombre, cantidad: busca(antes, nombre)?.cantidad ?? (estrenar ? cantidad : 0) }))
    .concat(antes.filter(x => !LISTA.some(([n]) => n.toLowerCase() === x.nombre.trim().toLowerCase())));
  datos.semilla = 2;
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
}

function valido(d) {
  return d && Number.isInteger(d.unidades) && Number.isInteger(d.coste) &&
    Array.isArray(d.sabores) && d.sabores.every(s => s && typeof s.nombre === 'string' && Number.isInteger(s.cantidad)) &&
    Array.isArray(d.ventas) && d.ventas.every(v => v && typeof v.nombre === 'string' && typeof v.sabor === 'string' &&
      Number.isInteger(v.cantidad) && Number.isInteger(v.precio));
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
  catch (e) { alert('No se han podido guardar los datos. No uses el modo privado.'); }
  pintar();
}
const euros = c => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const dinero = t => { t = t.trim().replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null; };
const entero = t => /^\d+$/.test(t.trim()) ? Number(t.trim()) : null;
const suma = (l, f) => l.reduce((a, x) => a + f(x), 0);
const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const otras = () => datos.ventas.filter(v => v.id !== editando);
const SIN = 'Sin clasificar';

// Unidades disponibles de un sabor (sin contar la venta que se está editando)
function disponibles(nombre) {
  const s = datos.sabores.find(x => igual(x.nombre, nombre));
  const cupo = s ? s.cantidad : datos.unidades - suma(datos.sabores, x => x.cantidad);
  const gastado = suma(otras().filter(v => s ? igual(v.sabor, s.nombre) : !datos.sabores.some(x => igual(x.nombre, v.sabor))), v => v.cantidad);
  return cupo - gastado;
}

const vendidosDe = n => suma(datos.ventas.filter(v => igual(v.sabor, n)), v => v.cantidad);
// Unidades del pedido que no están en ningún sabor ni vendidas sin clasificar
function porAsignar() {
  const sueltas = suma(datos.ventas.filter(v => !datos.sabores.some(s => igual(s.nombre, v.sabor))), v => v.cantidad);
  return Math.max(0, datos.unidades - suma(datos.sabores, s => s.cantidad) - sueltas);
}
function cambiar(sb, n) { sb.cantidad += n; $('errorSabor').textContent = ''; vibra(); guardar(); }
function vibra() { if (navigator.vibrate) navigator.vibrate(15); }
let reloj;
function avisar(t) {
  $('aviso').textContent = t; $('aviso').classList.add('ver'); clearTimeout(reloj);
  reloj = setTimeout(() => $('aviso').classList.remove('ver'), 2200);
}
let mostrado = null, anima;
function contar(fin) {
  const ini = mostrado ?? fin, t0 = performance.now();
  cancelAnimationFrame(anima);
  const paso = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / 600));
    mostrado = Math.round(ini + (fin - ini) * (1 - (1 - k) ** 3));
    $('balance').textContent = (mostrado > 0 ? '+' : '') + euros(mostrado);
    encajar($('balance'));
    if (k < 1) anima = requestAnimationFrame(paso);
  };
  paso(t0);
}

// reduce la letra de las cifras largas para que quepan en su recuadro
function encajar(e) {
  e.style.removeProperty('--tam');
  const caja = e.parentElement, est = getComputedStyle(caja);
  const libre = caja.clientWidth - parseFloat(est.paddingLeft) - parseFloat(est.paddingRight);
  const r = document.createRange(); r.selectNodeContents(e);
  const ancho = r.getBoundingClientRect().width;
  if (ancho > libre) e.style.setProperty('--tam', parseFloat(getComputedStyle(e).fontSize) * libre / ancho * .95 + 'px');
}
const encajarTodo = () => ['balance', 'quedan', 'vendidos', 'ingresos'].forEach(id => encajar($(id)));
addEventListener('resize', encajarTodo);

function el(tag, texto, clase) {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}
function fila(a, b) { const d = el('div', undefined, 'fila'); d.append(el('b', a), el('span', b)); return d; }
function boton(texto, fn) { const b = el('button', texto, 'sec mini'); b.type = 'button'; b.onclick = fn; return b; }

function pintar() {
  const vendidos = suma(datos.ventas, v => v.cantidad);
  const ingresos = suma(datos.ventas, v => v.cantidad * v.precio);
  const bal = ingresos - datos.coste;
  contar(bal);
  $('balance').className = bal < 0 ? 'neg' : bal > 0 ? 'pos' : 'cero';
  $('detalle').textContent = bal < 0 ? 'Te faltan ' + euros(-bal) + ' para recuperar la inversión'
    : bal > 0 ? 'Estás en ganancias' : 'Has recuperado justo lo invertido';
  $('quedan').textContent = datos.unidades - vendidos;
  $('vendidos').textContent = vendidos;
  $('ingresos').textContent = euros(ingresos);

  const lista = $('lista'); lista.replaceChildren();
  if (!datos.ventas.length) lista.append(el('p', 'Todavía no hay ventas.', 'muted'));
  [...datos.ventas].reverse().forEach(v => {
    const d = el('div', undefined, 'item');
    d.append(fila(v.nombre, euros(v.cantidad * v.precio)),
      el('div', `${v.cantidad} × ${v.sabor} a ${euros(v.precio)} · ${v.fecha || ''}`, 'muted'),
      boton('Editar', () => editar(v)),
      boton('Borrar', () => {
        if (!confirm(`¿Borrar la venta a ${v.nombre}?`)) return;
        datos.ventas = datos.ventas.filter(x => x !== v);
        if (editando === v.id) limpiar();
        guardar();
      }));
    lista.append(d);
  });

  const gente = new Map();
  datos.ventas.forEach(v => {
    const k = v.nombre.trim().toLowerCase();
    const p = gente.get(k) || { nombre: v.nombre, cantidad: 0, total: 0 };
    p.cantidad += v.cantidad; p.total += v.cantidad * v.precio; gente.set(k, p);
  });
  $('personas').replaceChildren(...[...gente.values()].sort((a, b) => b.total - a.total).map(p => {
    const d = el('div', undefined, 'item'); d.append(fila(p.nombre, `${p.cantidad} uds · ${euros(p.total)}`)); return d;
  }));
  if (!gente.size) $('personas').append(el('p', 'Nadie todavía.', 'muted'));
  $('nombres').replaceChildren(...[...gente.values()].map(p => { const o = el('option'); o.value = p.nombre; return o; }));

  const hay = datos.sabores.length > 0;
  $('cajaSelect').hidden = !hay;
  $('cajaTexto').hidden = hay;
  const antes = [...$('stock').querySelectorAll('.barra i')].reduce((m, i) => m.set(i.dataset.s, i.style.width), new Map());
  $('stock').replaceChildren(...datos.sabores.map((sb, n) => {
    const q = sb.cantidad - vendidosDe(sb.nombre);
    const d = el('div', undefined, 'item'), barra = el('div', undefined, 'barra'), i = el('i');
    const ancho = (sb.cantidad ? q / sb.cantidad * 100 : 0) + '%';
    i.dataset.s = sb.nombre; i.style.width = antes.get(sb.nombre) || '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => i.style.width = ancho));
    barra.append(i);
    const vender = boton('Vender', () => {
      $('saborSel').value = sb.nombre;
      $('tituloForm').scrollIntoView({ behavior: 'smooth' });
      $('nombre').focus({ preventScroll: true });
    });
    vender.disabled = q < 1;
    const menos = boton('−1', () => cambiar(sb, -1)), mas = boton('+1', () => cambiar(sb, 1));
    menos.disabled = q < 1; mas.disabled = porAsignar() < 1;
    d.append(fila(`${n + 1}. ${sb.nombre}`, q ? `quedan ${q} de ${sb.cantidad}` : 'Agotado'), barra, vender, menos, mas,
      boton('Quitar', () => {
        if (vendidosDe(sb.nombre)) return $('errorSabor').textContent = 'Ese sabor ya tiene ventas; no se puede quitar.';
        if (!confirm(`¿Quitar ${sb.nombre}?`)) return;
        datos.sabores = datos.sabores.filter(x => x !== sb); $('errorSabor').textContent = ''; guardar();
      }));
    return d;
  }));
  $('porAsignar').textContent = `Te quedan ${porAsignar()} vapers por asignar a un sabor.`;
  const previo = $('saborSel').value;
  const opciones = datos.sabores.map(s => s.nombre);
  if (datos.unidades > suma(datos.sabores, s => s.cantidad)) opciones.push(SIN);
  const conStock = opciones.filter(n => disponibles(n) > 0);
  $('saborSel').replaceChildren(...conStock.map(n => { const o = el('option', `${n} (quedan ${disponibles(n)})`); o.value = n; return o; }));
  if (!conStock.length) { const o = el('option', 'No queda ningún sabor'); o.value = ''; $('saborSel').append(o); }
  if (conStock.includes(previo)) $('saborSel').value = previo;

  total();
  encajarTodo();
}

function total() {
  const c = entero($('cantidad').value), p = dinero($('precio').value);
  $('totalVenta').textContent = c && p !== null ? 'Total de la venta: ' + euros(c * p) : '';
}
$('cantidad').oninput = $('precio').oninput = total;

function limpiar() {
  editando = null;
  $('venta').reset();
  $('error').textContent = '';
  $('tituloForm').textContent = 'Nueva venta';
  $('guardar').textContent = 'Guardar venta';
  $('cancelar').hidden = true;
}
$('cancelar').onclick = () => { limpiar(); pintar(); };

function editar(v) {
  editando = v.id;
  pintar();
  $('nombre').value = v.nombre;
  $('saborTxt').value = v.sabor;
  $('saborSel').value = datos.sabores.some(s => s.nombre === v.sabor) ? v.sabor : SIN;
  $('cantidad').value = v.cantidad;
  $('precio').value = String(v.precio / 100).replace('.', ',');
  $('tituloForm').textContent = 'Editar venta';
  $('guardar').textContent = 'Guardar cambios';
  $('cancelar').hidden = false;
  total();
  $('tituloForm').scrollIntoView({ behavior: 'smooth' });
}

$('venta').onsubmit = e => {
  e.preventDefault();
  const nombre = $('nombre').value.trim();
  const sabor = datos.sabores.length ? $('saborSel').value : ($('saborTxt').value.trim() || SIN);
  const cantidad = entero($('cantidad').value), precio = dinero($('precio').value);
  const libres = datos.unidades - suma(otras(), v => v.cantidad);
  const max = datos.sabores.length ? Math.min(libres, disponibles(sabor)) : libres;
  const err = !sabor ? 'No queda stock para vender.'
    : !nombre ? 'Escribe a quién se lo has vendido.'
    : !cantidad ? 'La cantidad tiene que ser 1 o más.'
    : precio === null ? 'Escribe el precio de cada uno (ej: 15 o 12,50).'
    : cantidad > max ? `Solo quedan ${Math.max(max, 0)} disponibles.` : '';
  if (err) return $('error').textContent = err;
  const anterior = datos.ventas.find(v => v.id === editando);
  if (anterior) Object.assign(anterior, { nombre, sabor, cantidad, precio });
  else datos.ventas.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2), nombre, sabor, cantidad, precio, fecha: new Date().toLocaleDateString('es-ES') });
  vibra(); avisar(anterior ? 'Venta actualizada' : `Vendido a ${nombre} ✓`);
  limpiar();
  guardar();
};

function ajustes() { $('unidades').value = datos.unidades; $('coste').value = String(datos.coste / 100).replace('.', ','); }
$('guardarPedido').onclick = () => {
  const u = entero($('unidades').value), c = dinero($('coste').value);
  const minimo = Math.max(suma(datos.ventas, v => v.cantidad), suma(datos.sabores, s => s.cantidad));
  if (u === null || c === null) return $('errorAjustes').textContent = 'Revisa los números.';
  if (u < minimo) return $('errorAjustes').textContent = `No puede ser menos de ${minimo} (vendidos o repartidos en sabores).`;
  datos.unidades = u; datos.coste = c; $('errorAjustes').textContent = ''; avisar('Pedido guardado'); guardar();
};
$('addSabor').onclick = () => {
  const nombre = $('nuevoSabor').value.trim(), cantidad = entero($('nuevaCant').value);
  const existe = datos.sabores.find(s => igual(s.nombre, nombre));
  // ventas ya apuntadas con ese nombre pasan a contar dentro del sabor
  const yaVendidos = existe ? 0 : vendidosDe(nombre);
  const libres = porAsignar() + yaVendidos;
  const err = !nombre || !cantidad ? 'Pon el sabor y cuántos tienes.'
    : igual(nombre, SIN) ? 'Usa otro nombre.'
    : cantidad > libres ? `Solo te quedan ${libres} por asignar. Si tienes más, cambia el pedido en Ajustes.`
    : cantidad < yaVendidos ? `Ya has vendido ${yaVendidos} de ese sabor.` : '';
  if (err) return $('errorSabor').textContent = err;
  if (existe) existe.cantidad += cantidad; else datos.sabores.push({ nombre, cantidad });
  $('nuevoSabor').value = $('nuevaCant').value = $('errorSabor').textContent = '';
  vibra(); avisar(`${nombre}: +${cantidad}`);
  guardar();
};

// animación al pulsar: rebote, onda y anillo (va aparte para que no se pierda al repintar)
addEventListener('click', e => {
  const b = e.target.closest('button, summary');
  if (!b || b.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = b.getBoundingClientRect();
  const x = (e.detail ? e.clientX - r.left : r.width / 2), y = (e.detail ? e.clientY - r.top : r.height / 2);
  const capa = el('div', undefined, 'toque'), onda = el('i');
  capa.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius}`;
  if (b.tagName === 'SUMMARY') capa.style.borderRadius = '14px';
  const t = 2 * Math.hypot(r.width, r.height);
  onda.style.cssText = `width:${t}px;height:${t}px;left:${x - t / 2}px;top:${y - t / 2}px`;
  capa.append(onda);
  document.body.append(capa);
  setTimeout(() => capa.remove(), 600);
  b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)' }, { transform: 'scale(.98)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
  vibra();
}, true);

ajustes();
pintar();
