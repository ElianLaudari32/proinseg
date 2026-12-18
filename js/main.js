let productos = {};

  // Secciones de la página. `dbCat` es la categoría real en la base de datos
  // (backend/productos.php); el título de cada grupo debe coincidir con el
  // campo `grupo` de la tabla.
  const categorias = {
    consorcios: {
      nombre: 'Kits para consorcios', dbCat: 'alarmas',
      grupos: [ { titulo: 'Alarma para consorcios (abono mensual)', ids: [] } ]
    },
    comercio: {
      nombre: 'Kits para comercio y residencia', dbCat: 'alarmas',
      grupos: [ { titulo: 'Alarma hogar (comodato)', ids: [] } ]
    },
    cctv: {
      nombre: 'Sistema CCTV', dbCat: 'camaras',
      grupos: [
        { titulo: 'Kits CCTV en comodato (abono mensual)', ids: [] },
        { titulo: 'Kits de cámaras IP (equipo propio)', ids: [] }
      ]
    },
    camaras: {
      nombre: 'Cámaras', dbCat: 'camaras',
      grupos: [ { titulo: 'Cámaras individuales', ids: [] } ]
    }
  };

  function seccionDeFila(row){
    return Object.keys(categorias).find(function(key){
      const c = categorias[key];
      return c.dbCat === row.categoria && c.grupos.some(function(g){ return g.titulo === row.grupo; });
    });
  }

  // Trae el catálogo desde la base de datos (backend/productos.php) y arma
  // `productos` + los ids de `categorias` a partir de eso. Reemplaza lo que
  // antes era un objeto hardcodeado acá mismo.
  async function cargarCatalogo(){
    let filas = [];
    try {
      const res = await fetch('backend/productos.php');
      filas = await res.json();
    } catch(err) {
      console.error('No se pudo cargar el catálogo desde el backend', err);
      return;
    }

    productos = {};
    Object.keys(categorias).forEach(function(key){
      categorias[key].grupos.forEach(function(g){ g.ids = []; });
    });
    filas.forEach(function(row){
      const key = seccionDeFila(row);
      productos[row.id] = {
        cat: key ? categorias[key].nombre : row.categoria,
        titulo: row.titulo,
        desc: row.descripcion,
        precio: row.precio,
        img: row.img,
        wa: row.wa
      };
      if(!key) return;
      const grupo = categorias[key].grupos.find(function(g){ return g.titulo === row.grupo; });
      grupo.ids.push(row.id);
    });
  }

  const catalogoListo = cargarCatalogo();

  let navMenuCloseTimer = null;

  function posicionarNavMenu(key){
    const trigger = document.querySelector('[data-navtrigger="' + key + '"]');
    const menu = document.getElementById('navmenu-' + key);
    if(!trigger || !menu) return;
    const r = trigger.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (r.bottom + 6) + 'px';
  }

  function abrirNavMenu(key){
    clearTimeout(navMenuCloseTimer);
    cerrarNavMenus();
    const menu = document.getElementById('navmenu-' + key);
    if(!menu) return;
    menu.classList.add('open');
    posicionarNavMenu(key);
  }

  function cerrarNavMenus(){
    document.querySelectorAll('.nav-menu.open').forEach(function(m){ m.classList.remove('open'); });
  }

  function programarCierreNavMenu(){
    clearTimeout(navMenuCloseTimer);
    navMenuCloseTimer = setTimeout(cerrarNavMenus, 200);
  }

  function toggleNavMenu(e, key){
    if(e){ e.preventDefault(); e.stopPropagation(); }
    abrirNavMenu(key);
  }

  function scrollToCategoria(key){
    const target = document.getElementById('cat-' + key);
    if(target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function irCategoriaDesdeNav(key){
    cerrarNavMenus();
    scrollToCategoria(key);
  }

  function irServicioDesdeNav(id){
    cerrarNavMenus();
    const el = document.getElementById(id);
    if(el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('click', function(e){
    if(!e.target.closest('.nav-menu-wrap')) cerrarNavMenus();
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ cerrarNavMenus(); cerrarDrawer(); }
  });
  window.addEventListener('resize', function(){ cerrarNavMenus(); cerrarDrawer(); });
  window.addEventListener('scroll', cerrarNavMenus, { passive: true });

  function abrirDrawer(){
    document.getElementById('mobileDrawer').classList.add('open');
    document.getElementById('mobileDrawerBackdrop').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function cerrarDrawer(){
    document.getElementById('mobileDrawer').classList.remove('open');
    document.getElementById('mobileDrawerBackdrop').classList.remove('open');
    document.body.style.overflow = '';
  }

  function drawerCategoria(key){
    cerrarDrawer();
    scrollToCategoria(key);
  }

  function drawerServicio(id){
    cerrarDrawer();
    irServicioDesdeNav(id);
  }

  function initCategoryImages(){
    Object.keys(categorias).forEach(function(key){
      const cat = categorias[key];
      const firstId = cat.grupos[0].ids[0];
      const p = productos[firstId];
      const img = document.getElementById('catimg-' + key);
      if(p && p.img && img) img.src = p.img;
    });
  }

  let modalVolverA = null;

  function renderSheetItem(cont, id, key){
    const p = productos[id];
    if(!p) return;
    const btn = document.createElement('div');
    btn.className = 'sheet-item';
    btn.setAttribute('role', 'button');
    btn.setAttribute('tabindex', '0');
    btn.onclick = function(){ cerrarCategoria(); abrirModal(id, key); };
    btn.onkeydown = function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); btn.onclick(); } };
    const esConsultar = p.precio.toLowerCase().includes('consultar');
    const thumb = p.img ? '<img class="sheet-item-thumb" src="' + p.img + '" alt="' + p.titulo + '">' : '';
    btn.innerHTML = '<span class="sheet-item-left">' + thumb + '<span class="sheet-item-name">' + p.titulo + '</span></span>' +
      '<span class="sheet-item-price' + (esConsultar ? ' consultar' : '') + '">' + p.precio + '</span>';

    if(esAdmin){
      const admin = document.createElement('span');
      admin.className = 'sheet-item-admin';
      admin.innerHTML = '<button type="button" class="edit-btn" title="Editar" aria-label="Editar">&#9998;</button>' +
        '<button type="button" class="del-btn" title="Eliminar" aria-label="Eliminar">&#128465;</button>';
      admin.onclick = function(e){ e.stopPropagation(); };
      admin.querySelector('.edit-btn').onclick = function(e){ e.stopPropagation(); abrirFormEditarProducto(id); };
      admin.querySelector('.del-btn').onclick = function(e){
        e.stopPropagation();
        const delBtn = e.currentTarget;
        if(!delBtn.classList.contains('confirmando')){
          delBtn.classList.add('confirmando');
          delBtn.textContent = '¿Borrar?';
          delBtn.onclick = function(ev){ ev.stopPropagation(); eliminarProducto(id); };
          return;
        }
      };
      btn.appendChild(admin);
    }

    cont.appendChild(btn);
  }

  function abrirCategoria(key, e){
    const cat = categorias[key];
    if(!cat) return;
    categoriaActualKey = key;
    cerrarFormAgregarProducto();
    document.getElementById('btnAbrirFormProducto').style.display = esAdmin ? 'block' : 'none';
    document.getElementById('categoriaTitulo').textContent = cat.nombre;
    const cont = document.getElementById('categoriaLista');
    cont.innerHTML = '';
    if(cat.grupos){
      cat.grupos.forEach(function(grupo){
        const h = document.createElement('p');
        h.className = 'sheet-group-title';
        h.textContent = grupo.titulo;
        cont.appendChild(h);
        grupo.ids.forEach(function(id){ renderSheetItem(cont, id, key); });
      });
    } else {
      cat.ids.forEach(function(id){ renderSheetItem(cont, id, key); });
    }

    const overlay = document.getElementById('categoriaOverlay');
    const sheet = overlay.querySelector('.sheet');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';

    const trigger = e && e.currentTarget;
    const esMobile = window.matchMedia('(max-width:640px)').matches;
    const sinMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(trigger && esMobile && !sinMotion){
      const r0 = trigger.getBoundingClientRect();
      const r1 = sheet.getBoundingClientRect();
      const dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2);
      const dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
      const sx = r0.width / r1.width;
      const sy = r0.height / r1.height;
      sheet.style.transition = 'none';
      sheet.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
      sheet.style.opacity = '0.4';
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          sheet.style.transition = 'transform .38s cubic-bezier(.22,.9,.3,1), opacity .28s ease';
          sheet.style.transform = '';
          sheet.style.opacity = '';
        });
      });
    }
  }

  function cerrarCategoria(){
    const overlay = document.getElementById('categoriaOverlay');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    const sheet = overlay.querySelector('.sheet');
    sheet.style.transition = '';
    sheet.style.transform = '';
    sheet.style.opacity = '';
  }

  function cerrarCategoriaFuera(e){
    if(e.target.id === 'categoriaOverlay') cerrarCategoria();
  }

  // Modo edición admin: agregar productos sin tocar código, ver flujo en backend/
  let esAdmin = false;
  let csrfToken = null;
  let categoriaActualKey = null;

  async function initModoEdicion(){
    try {
      const res = await fetch('backend/session_check.php');
      const data = await res.json();
      esAdmin = !!data.admin;
      csrfToken = data.csrf_token || null;
    } catch(err) {
      esAdmin = false;
    }
    if(esAdmin){
      document.body.classList.add('admin-mode');
      const barra = document.createElement('div');
      barra.className = 'admin-barra';
      barra.innerHTML = 'Modo edición activo &middot; <a href="#" id="adminSalir">Salir</a>';
      document.body.appendChild(barra);
      document.getElementById('adminSalir').onclick = function(e){
        e.preventDefault();
        fetch('backend/logout.php', { method: 'POST' }).finally(function(){ location.reload(); });
      };
    }
  }

  function abrirFormAgregarProducto(){
    const cat = categorias[categoriaActualKey];
    const labelGrupo = document.getElementById('labelGrupoNuevoProducto');
    const selectGrupo = document.getElementById('npGrupo');
    if(cat.grupos){
      selectGrupo.innerHTML = cat.grupos.map(function(g){ return '<option value="' + g.titulo + '">' + g.titulo + '</option>'; }).join('');
      labelGrupo.style.display = 'block';
    } else {
      selectGrupo.innerHTML = '';
      labelGrupo.style.display = 'none';
    }
    document.getElementById('npId').value = '';
    document.getElementById('npImagen').required = true;
    document.getElementById('npImagenHint').style.display = 'none';
    document.getElementById('formProductoTitulo').textContent = 'Agregar producto';
    document.getElementById('btnGuardarProducto').textContent = 'Guardar producto';
    document.getElementById('btnAbrirFormProducto').style.display = 'none';
    document.getElementById('formAgregarProducto').style.display = 'block';
  }

  function abrirFormEditarProducto(id){
    const p = productos[id];
    if(!p) return;
    document.getElementById('labelGrupoNuevoProducto').style.display = 'none';
    document.getElementById('npId').value = id;
    document.getElementById('npTitulo').value = p.titulo;
    document.getElementById('npPrecio').value = p.precio;
    document.getElementById('npDescripcion').value = p.desc;
    document.getElementById('npImagen').required = false;
    document.getElementById('npImagenHint').style.display = 'block';
    document.getElementById('formProductoTitulo').textContent = 'Editar producto';
    document.getElementById('btnGuardarProducto').textContent = 'Guardar cambios';
    document.getElementById('btnAbrirFormProducto').style.display = 'none';
    document.getElementById('formAgregarProducto').style.display = 'block';
    document.getElementById('formAgregarProducto').scrollIntoView({ block: 'nearest' });
  }

  function cerrarFormAgregarProducto(){
    const form = document.getElementById('formAgregarProducto');
    form.style.display = 'none';
    form.reset();
    document.getElementById('npId').value = '';
    document.getElementById('errorFormProducto').style.display = 'none';
    document.getElementById('btnAbrirFormProducto').style.display = esAdmin ? 'block' : 'none';
  }

  async function guardarProducto(e){
    e.preventDefault();
    const form = e.target;
    const btn = document.getElementById('btnGuardarProducto');
    const errorEl = document.getElementById('errorFormProducto');
    errorEl.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'Guardando...';

    const fd = new FormData(form);
    fd.append('categoria', categorias[categoriaActualKey].dbCat);

    try {
      const res = await fetch('backend/productos.php', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || 'No se pudo guardar el producto');
      await cargarCatalogo();
      const keyAbierta = categoriaActualKey;
      cerrarFormAgregarProducto();
      abrirCategoria(keyAbierta);
    } catch(err) {
      errorEl.textContent = err.message;
      errorEl.style.display = 'block';
      btn.disabled = false;
      btn.textContent = document.getElementById('npId').value ? 'Guardar cambios' : 'Guardar producto';
    }
    return false;
  }

  async function eliminarProducto(id){
    try {
      const res = await fetch('backend/productos.php', {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id })
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || 'No se pudo eliminar el producto');
      await cargarCatalogo();
      abrirCategoria(categoriaActualKey);
    } catch(err) {
      alert(err.message);
    }
  }

  function volverACategoria(){
    cerrarModal();
    if(modalVolverA) abrirCategoria(modalVolverA);
  }


  function abrirModal(id, volverA){
    modalVolverA = volverA || null;
    const p = productos[id];
    if(!p) return;
    document.getElementById('modalCat').textContent = p.cat;
    document.getElementById('modalTitulo').textContent = p.titulo;
    document.getElementById('modalDesc').textContent = p.desc;
    const backBtn = document.getElementById('modalBack');
    backBtn.style.display = modalVolverA ? 'flex' : 'none';
    const imgEl = document.getElementById('modalImg');
    if(p.img){
      imgEl.src = p.img;
      imgEl.alt = p.titulo;
      imgEl.style.display = 'block';
    } else {
      imgEl.style.display = 'none';
      imgEl.src = '';
    }
    const precioEl = document.getElementById('modalPrecio');
    precioEl.textContent = p.precio;
    precioEl.className = (p.precio.toLowerCase().includes('consultar')) ? 'modal-price consultar' : 'modal-price';
    document.getElementById('modalBtn').href = 'https://api.whatsapp.com/send/?phone=541169269253&text=' + encodeURIComponent(p.wa) + '&type=phone_number&app_absent=0';
    document.getElementById('modalOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function cerrarModal(){
    document.getElementById('modalOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function cerrarModalFuera(e){
    if(e.target.id === 'modalOverlay') cerrarModal();
  }

  function mover(id, dir){
    const el = document.getElementById(id);
    el.scrollBy({left: dir * 270, behavior: 'smooth'});
  }

  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ cerrarModal(); cerrarSelector(); cerrarContacto(); cerrarCategoria(); }
  });

  // Selector de consulta por WhatsApp
  const WA_PHONE = '541169269253';

  const listaProductos = ['alarmaconsorcio1','alarmaconsorcio2','alarmaconsorcio3','alarmamesh0','alarmamesh1','alarmamesh2','alarmamesh3','camcctv4','camcctv6','camcctv8'];
  const listaServicios = [
    { nombre: 'Cableado estructurado', precio: 'A cotizar', wa: 'Hola, quiero consultar por el servicio de Cableado Estructurado' },
    { nombre: 'Desarrollo e implementación de sistemas', precio: 'A cotizar', wa: 'Hola, quiero contarles una idea de sistema para que me cotización el desarrollo e implementación' }
  ];

  function construirListaProductos(){
    const cont = document.getElementById('sheetProductosList');
    cont.innerHTML = '';
    listaProductos.forEach(function(id){
      const p = productos[id];
      if(!p) return;
      const btn = document.createElement('button');
      btn.className = 'sheet-item';
      btn.onclick = function(){ cerrarSelector(); abrirModal(id); };
      const esConsultar = p.precio.toLowerCase().includes('consultar');
      const thumb = p.img ? '<img class="sheet-item-thumb" src="' + p.img + '" alt="' + p.titulo + '">' : '';
      btn.innerHTML = '<span class="sheet-item-left">' + thumb + '<span class="sheet-item-name">' + p.titulo + '</span></span>' +
        '<span class="sheet-item-price' + (esConsultar ? ' consultar' : '') + '">' + p.precio + '</span>';
      cont.appendChild(btn);
    });
  }

  function construirListaServicios(){
    const cont = document.getElementById('sheetServiciosList');
    cont.innerHTML = '';
    listaServicios.forEach(function(s){
      const btn = document.createElement('button');
      btn.className = 'sheet-item';
      btn.onclick = function(){ irWhatsappDirecto(s.wa); };
      btn.innerHTML = '<span class="sheet-item-name">' + s.nombre + '</span>' +
        '<span class="sheet-item-price consultar">' + s.precio + '</span>';
      cont.appendChild(btn);
    });
  }

  function abrirSelector(e){
    if(e) e.preventDefault();
    construirListaProductos();
    construirListaServicios();
    mostrarSheet('main');
    document.getElementById('selectorOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function cerrarSelector(){
    document.getElementById('selectorOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function cerrarSelectorFuera(e){
    if(e.target.id === 'selectorOverlay') cerrarSelector();
  }

  function mostrarSheet(view){
    document.getElementById('sheetMain').style.display = view === 'main' ? 'block' : 'none';
    document.getElementById('sheetProductos').style.display = view === 'productos' ? 'block' : 'none';
    document.getElementById('sheetServicios').style.display = view === 'servicios' ? 'block' : 'none';
  }

  function irWhatsappDirecto(mensaje){
    cerrarSelector();
    window.open('https://api.whatsapp.com/send/?phone=' + WA_PHONE + '&text=' + encodeURIComponent(mensaje) + '&type=phone_number&app_absent=0', '_blank');
  }

  // Cotizador rápido
  const cotizadorFlujo = {
    inicio: {
      pregunta: '¿Para qué tipo de propiedad es?',
      guardarComo: 'tipoPropiedad',
      opciones: [
        { label: 'Hogar', next: 'hogarTipo' },
        { label: 'Negocio', next: 'negocioTipo' }
      ]
    },
    hogarTipo: {
      pregunta: '¿Qué tipo de vivienda tenés?',
      guardarComo: 'tipoVivienda',
      opciones: [
        { label: 'Casa', next: 'hogarAccesos' },
        { label: 'Departamento', next: 'deptoAccesos' }
      ]
    },
    hogarAccesos: {
      pregunta: 'Número de accesos a tu vivienda desde el exterior. Considerá puertas, ventanas, balcón, jardín y claraboya.',
      guardarComo: 'accesos',
      opciones: [
        { label: '2 accesos', next: 'hogarPatio' },
        { label: 'Entre 3 y 5 accesos', next: 'hogarPatio' },
        { label: 'Más de 5 accesos', next: 'hogarPatio' }
      ]
    },
    hogarPatio: {
      pregunta: '¿Contás con jardín o patio exterior?',
      guardarComo: 'patio',
      opciones: [ { label: 'Sí', next: 'hogarRobos' }, { label: 'No', next: 'hogarRobos' } ]
    },
    hogarRobos: {
      pregunta: '¿Han robado alguna vez en tu propiedad o en la de un vecino?',
      guardarComo: 'robos',
      opciones: [ { label: 'Sí', next: 'hogarPisos' }, { label: 'No', next: 'hogarPisos' } ]
    },
    hogarPisos: {
      pregunta: '¿Cuántos pisos tiene tu vivienda?',
      guardarComo: 'pisos',
      opciones: [
        { label: '1 piso', next: 'formulario' },
        { label: '2 pisos', next: 'formulario' },
        { label: '3 o más', next: 'formulario' }
      ]
    },
    deptoAccesos: {
      pregunta: 'Número de accesos a tu departamento desde el exterior. Considerá puertas, ventanas y balcón.',
      guardarComo: 'accesos',
      opciones: [
        { label: '1 acceso', next: 'deptoBalcon' },
        { label: 'Entre 2 y 3 accesos', next: 'deptoBalcon' },
        { label: 'Más de 3 accesos', next: 'deptoBalcon' }
      ]
    },
    deptoBalcon: {
      pregunta: '¿Tu departamento tiene balcón o terraza?',
      guardarComo: 'balcon',
      opciones: [ { label: 'Sí', next: 'deptoRobos' }, { label: 'No', next: 'deptoRobos' } ]
    },
    deptoRobos: {
      pregunta: '¿Han robado alguna vez en tu edificio o en el de un vecino?',
      guardarComo: 'robos',
      opciones: [ { label: 'Sí', next: 'deptoPiso' }, { label: 'No', next: 'deptoPiso' } ]
    },
    deptoPiso: {
      pregunta: '¿En qué piso está tu departamento?',
      guardarComo: 'piso',
      opciones: [
        { label: 'Planta baja', next: 'formulario' },
        { label: 'Entre 1 y 5', next: 'formulario' },
        { label: 'Más de 5', next: 'formulario' }
      ]
    },
    negocioTipo: {
      pregunta: '¿Qué tipo de negocio tenés?',
      guardarComo: 'tipoNegocio',
      opciones: [
        { label: 'Negocio con puerta a calle', next: 'negocioAccesos' },
        { label: 'Local en centro comercial', next: 'negocioAccesos' },
        { label: 'Oficina en edificio empresarial', next: 'negocioAccesos' },
        { label: 'Otro', next: 'negocioAccesos' }
      ]
    },
    negocioAccesos: {
      pregunta: 'Número de accesos a tu negocio desde el exterior. Considerá puertas, ventanas, balcón, jardín y claraboya.',
      guardarComo: 'accesos',
      opciones: [
        { label: '1 acceso', next: 'negocioHorario' },
        { label: 'Entre 2 y 5 accesos', next: 'negocioHorario' },
        { label: 'Más de 6 accesos', next: 'negocioHorario' }
      ]
    },
    negocioHorario: {
      pregunta: '¿En qué horario opera tu negocio?',
      guardarComo: 'horario',
      opciones: [
        { label: 'Mañana y tarde', next: 'negocioRobos' },
        { label: 'Nocturno', next: 'negocioRobos' },
        { label: '24 hs', next: 'negocioRobos' }
      ]
    },
    negocioRobos: {
      pregunta: '¿Han robado alguna vez en tu negocio o en el sector?',
      guardarComo: 'robos',
      opciones: [ { label: 'Sí', next: 'negocioEmpleados' }, { label: 'No', next: 'negocioEmpleados' } ]
    },
    negocioEmpleados: {
      pregunta: '¿Cuántos empleados tenés?',
      guardarComo: 'empleados',
      opciones: [
        { label: 'Menos de 20', next: 'formulario' },
        { label: 'Entre 20 y 100', next: 'formulario' },
        { label: 'Más de 100', next: 'formulario' }
      ]
    }
  };

  function svgIcon(paths){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }

  const ICO_CASA = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/>');
  const ICO_DEPTO = svgIcon('<rect x="6" y="4" width="12" height="16" rx="1"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M9 16h2M13 16h2"/>');
  const ICO_ACCESO_1 = ICO_CASA;
  const ICO_ACCESO_2 = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>');
  const ICO_ACCESO_3 = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M9 13h2v2H9zM13 13h2v2h-2z"/>');
  const ICO_STOREFRONT = svgIcon('<path d="M4 9l1-4h14l1 4"/><path d="M4 9v10h16V9"/><path d="M10 19v-5h4v5"/><path d="M4 9h16"/>');
  const ICO_MALL = svgIcon('<rect x="5" y="7" width="14" height="13"/><path d="M9 20v-5h6v5"/><path d="M12 7V3"/><path d="M9 11h2M13 11h2"/>');
  const ICO_OFICINA = svgIcon('<rect x="6" y="3" width="12" height="18"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>');
  const ICO_OTRO = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M12 12l1.2 2.4 2.6.4-1.9 1.9.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.9 2.6-.4z"/>');
  const ICO_SOL = svgIcon('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4 12H2M22 12h-2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>');
  const ICO_LUNA = svgIcon('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>');
  const ICO_RELOJ = svgIcon('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>');
  const ICO_PERSONA = svgIcon('<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/>');
  const ICO_PERSONAS_2 = svgIcon('<circle cx="9" cy="8" r="2.6"/><circle cx="16" cy="9" r="2.2"/><path d="M4 20c0-3 2.4-5.2 5.5-5.2S15 17 15 20"/><path d="M14.5 20c.3-2.2 1.8-4 3.7-4.6"/>');
  const ICO_PERSONAS_3 = svgIcon('<circle cx="8" cy="8" r="2.4"/><circle cx="16" cy="8" r="2.4"/><circle cx="12" cy="7" r="2.4"/><path d="M3 20c0-3 2.5-5 5-5M21 20c0-3-2.5-5-5-5M8 20c0-3 2-5 4-5s4 2 4 5"/>');
  const ICO_PISO_1 = ICO_CASA;
  const ICO_PISO_2 = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M6 15h12"/>');
  const ICO_PISO_3 = svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><path d="M6 13.7h12M6 16.3h12"/>');
  const ICO_CHECK_CIRCLE = svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.4 2.4 5-5.2"/>');
  const ICO_X_CIRCLE = svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>');
  const ICO_ARBOL_SI = svgIcon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10.5" r="3.6"/><path d="M12 14v4"/>');
  const ICO_ARBOL_NO = svgIcon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10.5" r="3.6"/><path d="M12 14v4"/><path d="M5.5 18.5l13-13"/>');
  const ICO_SUNRISE = svgIcon('<path d="M4.5 17h15"/><circle cx="12" cy="14" r="4"/><path d="M12 6v2M5.5 10l1.4 1.4M18.5 10l-1.4 1.4"/>');
  const ICO_MOON_STARS = svgIcon('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M18 3l.55 1.35L20 4.9l-1.45.55L18 6.8l-.55-1.35L16 4.9l1.45-.55z"/>');
  const ICO_NEG_ACCESO_1 = svgIcon('<path d="M6 9h12l-1-3H7z"/><rect x="7" y="9" width="10" height="11"/><path d="M10 20v-5h4v5"/>');
  const ICO_NEG_ACCESO_2 = svgIcon('<rect x="6" y="6" width="12" height="14"/><path d="M9 9h2M13 9h2M9 13h2M13 13h2"/><path d="M10 20v-3h4v3"/>');
  const ICO_NEG_ACCESO_3 = svgIcon('<rect x="5" y="3" width="14" height="17"/><path d="M8 6h2M14 6h2M8 10h2M14 10h2M8 14h2M14 14h2"/><path d="M10 20v-3h4v3"/>');

  const cotizadorIconos = {
    inicio: { 'Hogar': ICO_CASA, 'Negocio': ICO_STOREFRONT },
    hogarTipo: { 'Casa': ICO_CASA, 'Departamento': ICO_DEPTO },
    hogarAccesos: { '2 accesos': ICO_ACCESO_1, 'Entre 3 y 5 accesos': ICO_ACCESO_2, 'Más de 5 accesos': ICO_ACCESO_3 },
    hogarPatio: { 'Sí': ICO_ARBOL_SI, 'No': ICO_ARBOL_NO },
    hogarRobos: { 'Sí': ICO_CHECK_CIRCLE, 'No': ICO_X_CIRCLE },
    hogarPisos: { '1 piso': ICO_PISO_1, '2 pisos': ICO_PISO_2, '3 o más': ICO_PISO_3 },
    deptoAccesos: { '1 acceso': ICO_ACCESO_1, 'Entre 2 y 3 accesos': ICO_ACCESO_2, 'Más de 3 accesos': ICO_ACCESO_3 },
    deptoBalcon: { 'Sí': ICO_ARBOL_SI, 'No': ICO_ARBOL_NO },
    deptoRobos: { 'Sí': ICO_CHECK_CIRCLE, 'No': ICO_X_CIRCLE },
    deptoPiso: { 'Planta baja': ICO_PISO_1, 'Entre 1 y 5': ICO_PISO_2, 'Más de 5': ICO_PISO_3 },
    negocioTipo: {
      'Negocio con puerta a calle': ICO_STOREFRONT,
      'Local en centro comercial': ICO_MALL,
      'Oficina en edificio empresarial': ICO_OFICINA,
      'Otro': ICO_OTRO
    },
    negocioAccesos: { '1 acceso': ICO_NEG_ACCESO_1, 'Entre 2 y 5 accesos': ICO_NEG_ACCESO_2, 'Más de 6 accesos': ICO_NEG_ACCESO_3 },
    negocioHorario: { 'Mañana y tarde': ICO_SUNRISE, 'Nocturno': ICO_MOON_STARS, '24 hs': ICO_RELOJ },
    negocioRobos: { 'Sí': ICO_CHECK_CIRCLE, 'No': ICO_X_CIRCLE },
    negocioEmpleados: { 'Menos de 20': ICO_PERSONA, 'Entre 20 y 100': ICO_PERSONAS_2, 'Más de 100': ICO_PERSONAS_3 }
  };

  let cotizadorHistorial = [];
  let cotizadorRespuestas = {};

  function abrirCotizador(e){
    if(e) e.preventDefault();
    cotizadorHistorial = [];
    cotizadorRespuestas = {};
    cotizadorRenderPaso('inicio');
    document.getElementById('cotizadorOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function cerrarCotizador(){
    document.getElementById('cotizadorOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function cerrarCotizadorFuera(e){
    if(e.target.id === 'cotizadorOverlay') cerrarCotizador();
  }

  function cotizadorRenderPaso(key){
    const back = document.getElementById('cotizadorBack');
    back.style.display = cotizadorHistorial.length ? 'inline-flex' : 'none';

    const pasoNum = Math.min(cotizadorHistorial.length + 1, 7);
    document.getElementById('cotizadorPasoLabel').textContent = 'Paso ' + pasoNum + ' de 7';
    document.getElementById('cotizadorProgressBar').style.width = (pasoNum / 7 * 100) + '%';

    const body = document.getElementById('cotizadorBody');

    if(key === 'formulario'){
      body.innerHTML =
        '<div class="form-field"><label for="cotNombre">Nombre *</label><input type="text" id="cotNombre" placeholder="Nombre y apellido"></div>' +
        '<div class="form-field"><label for="cotCelular">Celular *</label><input type="tel" id="cotCelular" placeholder="Ej: 11 6926 9253"></div>' +
        '<div class="form-field"><label for="cotEmail">Email *</label><input type="email" id="cotEmail" placeholder="tu@email.com"></div>' +
        '<p class="contacto-error" id="cotizadorError" style="display:none;"></p>' +
        '<button class="btn btn-primary" style="width:100%;" onclick="enviarCotizacion()">Enviar y coordinar por WhatsApp</button>';
      return;
    }

    const nodo = cotizadorFlujo[key];
    let html = '<p class="cotizador-pregunta">' + nodo.pregunta + '</p><div class="cotizador-opciones">';
    nodo.opciones.forEach(function(op){
      const icono = (cotizadorIconos[key] || {})[op.label];
      html += '<button class="cotizador-opcion" onclick="cotizadorElegir(\'' + key + '\',\'' + op.label.replace(/'/g, "\\'") + '\',\'' + op.next + '\')">' +
        (icono ? '<span class="cotizador-opcion-icon">' + icono + '</span>' : '') +
        '<span class="cotizador-opcion-label">' + op.label + '</span></button>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  function cotizadorElegir(key, label, next){
    cotizadorRespuestas[cotizadorFlujo[key].guardarComo] = label;
    cotizadorHistorial.push(key);
    cotizadorRenderPaso(next);
  }

  function cotizadorVolver(){
    if(!cotizadorHistorial.length) return;
    const prev = cotizadorHistorial.pop();
    cotizadorRenderPaso(prev);
  }

  function enviarCotizacion(){
    const nombre = document.getElementById('cotNombre').value.trim();
    const celular = document.getElementById('cotCelular').value.trim();
    const email = document.getElementById('cotEmail').value.trim();
    const err = document.getElementById('cotizadorError');

    if(!nombre || !celular || !email){
      err.textContent = 'Completá nombre, celular y email para continuar.';
      err.style.display = 'block';
      return;
    }
    err.style.display = 'none';

    const r = cotizadorRespuestas;
    let detalle = 'Hola, quiero una cotización. Completé el cotizador rápido con estos datos:\n\n';
    detalle += '• Para: ' + (r.tipoPropiedad || '-') + '\n';
    if(r.tipoVivienda) detalle += '• Tipo de vivienda: ' + r.tipoVivienda + '\n';
    if(r.tipoNegocio) detalle += '• Tipo de negocio: ' + r.tipoNegocio + '\n';
    if(r.accesos) detalle += '• Accesos: ' + r.accesos + '\n';
    if(r.patio) detalle += '• Jardín/patio: ' + r.patio + '\n';
    if(r.balcon) detalle += '• Balcón/terraza: ' + r.balcon + '\n';
    if(r.horario) detalle += '• Horario del negocio: ' + r.horario + '\n';
    if(r.robos) detalle += '• ¿Robos previos?: ' + r.robos + '\n';
    if(r.pisos) detalle += '• Pisos de la vivienda: ' + r.pisos + '\n';
    if(r.piso) detalle += '• Piso del departamento: ' + r.piso + '\n';
    if(r.empleados) detalle += '• Empleados: ' + r.empleados + '\n';
    detalle += '\nNombre: ' + nombre + '\nCelular: ' + celular + '\nEmail: ' + email;

    window.open('https://api.whatsapp.com/send/?phone=' + WA_PHONE + '&text=' + encodeURIComponent(detalle) + '&type=phone_number&app_absent=0', '_blank');
    cerrarCotizador();
  }

  // Formulario de Contacto
  const CONTACTO_EMAIL = 'administracion@proinseg-servicios.com';

  function abrirContacto(e){
    if(e) e.preventDefault();
    document.getElementById('contactoError').style.display = 'none';
    document.getElementById('contactoOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function cerrarContacto(){
    document.getElementById('contactoOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function cerrarContactoFuera(e){
    if(e.target.id === 'contactoOverlay') cerrarContacto();
  }

  function enviarContacto(){
    const nombre = document.getElementById('ctNombre').value.trim();
    const apellido = document.getElementById('ctApellido').value.trim();
    const email = document.getElementById('ctEmail').value.trim();
    const telefono = document.getElementById('ctTelefono').value.trim();
    const mensaje = document.getElementById('ctMensaje').value.trim();
    const errorEl = document.getElementById('contactoError');

    if(!nombre || !apellido || !email || !telefono || !mensaje){
      errorEl.textContent = 'Completá todos los campos antes de enviar.';
      errorEl.style.display = 'block';
      return;
    }
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if(!emailValido){
      errorEl.textContent = 'Ingresá un email válido.';
      errorEl.style.display = 'block';
      return;
    }
    errorEl.style.display = 'none';

    const asunto = 'Consulta desde la web - ' + nombre + ' ' + apellido;
    const cuerpo =
      'Nombre: ' + nombre + '\n' +
      'Apellido: ' + apellido + '\n' +
      'Email: ' + email + '\n' +
      'Teléfono celular: ' + telefono + '\n\n' +
      'Mensaje:\n' + mensaje;

    const mailtoUrl = 'mailto:' + CONTACTO_EMAIL +
      '?subject=' + encodeURIComponent(asunto) +
      '&body=' + encodeURIComponent(cuerpo);

    window.location.href = mailtoUrl;
    cerrarContacto();
  }


  // Carrusel grande de Ofertas Destacadas
  (function(){
    const track = document.getElementById('ofertasTrack');
    const dotsWrap = document.getElementById('ofertasDots');
    if(!track || !dotsWrap) return;
    const listaOfertas = ['alarmaconsorcio1', 'camcctv4'];

    listaOfertas.forEach(function(id){
      const p = productos[id];
      if(!p) return;
      const slide = document.createElement('button');
      slide.className = 'oferta-slide';
      slide.onclick = function(){ abrirModal(id); };
      const descCorta = (p.desc || '').split('\n')[0];
      slide.innerHTML =
        '<div class="oferta-slide-text">' +
          '<span class="oferta-badge">Destacado</span>' +
          '<span class="oferta-cat">' + p.cat + '</span>' +
          '<h4>' + p.titulo + '</h4>' +
          '<p class="oferta-desc">' + descCorta + '</p>' +
          '<span class="oferta-price">' + p.precio + '</span>' +
          '<span class="oferta-cta">Ver detalle ›</span>' +
        '</div>' +
        '<div class="oferta-slide-media"><img src="' + p.img + '" alt="' + p.titulo + '"></div>';
      track.appendChild(slide);
    });

    const slides = track.children.length;
    if(!slides){
      const wrap = track.closest('.ofertas-carousel');
      if(wrap) wrap.style.display = 'none';
      return;
    }
    let index = 0;
    let timer = null;

    for(let i = 0; i < slides; i++){
      const dot = document.createElement('button');
      if(i === 0) dot.className = 'active';
      dot.setAttribute('aria-label', 'Ir a la oferta ' + (i + 1));
      dot.onclick = function(){ goTo(i); resetTimer(); };
      dotsWrap.appendChild(dot);
    }

    function updateDots(){
      Array.from(dotsWrap.children).forEach(function(d, i){ d.className = i === index ? 'active' : ''; });
    }
    function goTo(i){
      index = (i + slides) % slides;
      track.style.transform = 'translateX(-' + (index * 100) + '%)';
      updateDots();
    }
    function next(){ goTo(index + 1); }
    function startTimer(){ if(slides > 1) timer = setInterval(next, 5000); }
    function resetTimer(){ clearInterval(timer); startTimer(); }

    window.moverOferta = function(dir){
      goTo(index + dir);
      resetTimer();
    };

    startTimer();
    const carousel = track.closest('.ofertas-carousel');
    carousel.addEventListener('mouseenter', function(){ clearInterval(timer); });
    carousel.addEventListener('mouseleave', startTimer);
  })();

  // Intro animada
  // Carrusel automático de Proyectos Realizados
  (function(){
    const track = document.getElementById('proyectosTrack');
    const dotsWrap = document.getElementById('proyectosDots');
    if(!track || !dotsWrap) return;
    const slides = track.children.length;
    let index = 0;
    let timer = null;

    for(let i = 0; i < slides; i++){
      const dot = document.createElement('button');
      if(i === 0) dot.className = 'active';
      dot.setAttribute('aria-label', 'Ir a la foto ' + (i + 1));
      dot.onclick = function(){ goTo(i); resetTimer(); };
      dotsWrap.appendChild(dot);
    }

    function updateDots(){
      Array.from(dotsWrap.children).forEach(function(d, i){
        d.className = i === index ? 'active' : '';
      });
    }

    function goTo(i){
      index = i;
      track.style.transform = 'translateX(-' + (index * 100) + '%)';
      updateDots();
    }

    function next(){
      index = (index + 1) % slides;
      goTo(index);
    }

    function startTimer(){
      timer = setInterval(next, 4000);
    }

    function resetTimer(){
      clearInterval(timer);
      startTimer();
    }

    startTimer();
    const carousel = track.closest('.proyectos-carousel');
    carousel.addEventListener('mouseenter', function(){ clearInterval(timer); });
    carousel.addEventListener('mouseleave', startTimer);
  })();

  // Reveal al scrollear
  (function(){
    const selector = 'section:not(.hero), .category-card, .ofertas-carousel, .trust-card, .service-block';
    const targets = document.querySelectorAll(selector);
    if(!targets.length) return;

    targets.forEach(function(el, i){
      el.classList.add('reveal');
      const idx = Array.prototype.indexOf.call(el.parentElement ? el.parentElement.children : [], el);
      el.style.transitionDelay = (Math.min(idx, 4) * 0.07) + 's';
    });

    if(!('IntersectionObserver' in window)){
      targets.forEach(function(el){ el.classList.add('is-visible'); });
      return;
    }

    const io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    targets.forEach(function(el){ io.observe(el); });
  })();

  window.addEventListener('load', function(){
    catalogoListo.then(function(){
      initCategoryImages();
      initModoEdicion();
    });
    setTimeout(function(){
      const intro = document.getElementById('introScreen');
      intro.classList.add('hide');
      document.body.classList.remove('intro-active');
      setTimeout(function(){ intro.remove(); }, 700);
    }, 1300);
  });

  // Modo oscuro
  function applyTheme(theme){
    const body = document.body;
    const intro = document.getElementById('introScreen');
    const toggle = document.getElementById('themeToggle');
    if(theme === 'dark'){
      body.classList.add('dark');
      if(intro) intro.classList.add('dark-bg');
      if(toggle) toggle.classList.add('is-dark');
    } else {
      body.classList.remove('dark');
      if(intro) intro.classList.remove('dark-bg');
      if(toggle) toggle.classList.remove('is-dark');
    }
  }

  function toggleTheme(){
    const isDark = document.body.classList.contains('dark');
    const newTheme = isDark ? 'light' : 'dark';
    localStorage.setItem('proinseg-theme', newTheme);
    applyTheme(newTheme);
  }

  (function(){
    const saved = localStorage.getItem('proinseg-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);
  })();
