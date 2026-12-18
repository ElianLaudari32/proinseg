# ProInSeg

Sitio web comercial para ProInSeg, una empresa de proyectos e instalaciones de seguridad electrónica. Presenta kits de alarma y cámaras en comodato (con abono mensual), servicios de cableado estructurado y desarrollo de sistemas, y simplifica la solicitud de presupuesto por WhatsApp.

**Sitio en vivo:** https://proinsegg.netlify.app

| | |
|---|---|
| **Estado** | v1 en evolución (publicada, con mejoras en curso) |
| **Tiempo invertido** | **29 horas** (estimación retrospectiva, ver [TIMELOG.md](TIMELOG.md)) |
| **Período** | Septiembre 2026 – diciembre 2026 (última actualización: 7/12/2026) |
| **Tipo** | Proyecto freelance para un cliente real |

<!-- CAPTURAS: cuando agregues las imágenes a docs/screenshots/, descomentá esto
<p>
  <img src="docs/screenshots/inicio.png" width="240" alt="Pantalla de inicio">
  <img src="docs/screenshots/kits.png" width="240" alt="Kits para consorcios">
  <img src="docs/screenshots/cotizador.png" width="240" alt="Cotizador">
</p>
-->

## Qué resuelve

La empresa vendía por contacto directo y necesitaba un sitio que ordene su oferta y facilite el primer contacto. El enfoque comercial es la venta de kits en comodato (equipo, instalación y soporte con un abono mensual), con prioridad en consorcios. El diseño apunta a un público de 30 a 50+ años que navega sobre todo desde el celular, así que es limpio y sin recursos decorativos innecesarios.

## Funcionalidades

- Cuatro secciones de productos: kits para consorcios, kits para comercio y residencia, sistema CCTV y cámaras.
- Cotizador paso a paso (7 preguntas) que arma una consulta lista para enviar por WhatsApp.
- Fichas de producto en panel, con botón "Consultar" que abre WhatsApp con un mensaje prearmado.
- Kits destacados en carrusel y galería de proyectos realizados.
- Servicios: cableado estructurado y desarrollo de sistemas a medida (presupuesto a consultar).
- Formulario de contacto, enlace a Instagram con animación y modo claro y oscuro.
- Animaciones de aparición al hacer scroll (`IntersectionObserver`) e intro animada del logo.
- Backend en PHP y MySQL para administrar productos, con consultas preparadas, sesión segura, protección CSRF y bloqueo temporal tras 5 intentos fallidos de inicio de sesión (pendiente de migrar al hosting).

## Tecnologías

- HTML5, CSS3 y JavaScript sin frameworks.
- PHP y MySQL/MariaDB para el catálogo y el panel de administración (probado en local con XAMPP).
- Node.js para un script de armado y despliegue.
- Git, Netlify para la versión de prueba y Claude Code como herramienta de desarrollo.
- Hosting de destino: DonWeb (PHP y MySQL).

## Estructura

```
proinseg/
├── index.html              # Estructura del sitio principal
├── login.html              # Acceso al panel de administración
├── css/
│   ├── styles.css          # Estilos del sitio
│   └── login.css           # Estilos del acceso al panel
├── js/
│   ├── main.js             # Lógica del sitio (cotizador, catálogo, animaciones)
│   └── login.js            # Lógica del acceso al panel
├── backend/
│   ├── productos.php       # API del catálogo (alta, edición y baja con sesión de admin)
│   ├── login.php           # Inicio de sesión con bloqueo por intentos fallidos
│   ├── logout.php
│   ├── session_check.php   # Verificación de sesión y token CSRF
│   ├── config.example.php  # Plantilla de configuración (la real, config.php, no se publica)
│   ├── schema.sql          # Estructura de la base de datos
│   ├── seed.sql            # Datos iniciales del catálogo
│   └── .htaccess           # Bloquea el acceso web a los .sql y el listado de carpetas
├── scripts/
│   ├── build-deploy.js     # Arma la carpeta dist/ lista para subir al hosting
│   └── extract-images.js   # Utilidad puntual: extrae imágenes embebidas a archivos
├── images/                 # Logo, banner y fotos de productos y proyectos
├── experiments/
│   └── index-bento.html    # Variante de diseño explorada (bento grid)
├── README.md
├── TIMELOG.md
└── CHANGELOG.md
```

## Cómo ejecutarlo localmente

**Solo el sitio (sin backend):** abrí `index.html` en el navegador, o levantá un servidor local con `python3 -m http.server`.

**Con backend:**
1. Instalá XAMPP (Apache, MariaDB y PHP).
2. Creá una base de datos e importá `backend/schema.sql` y luego `backend/seed.sql`.
3. Copiá `backend/config.example.php` a `backend/config.php` y completá tus credenciales.
4. En `backend/seed.sql`, reemplazá `REEMPLAZAR_CON_HASH_BCRYPT` por el hash de la contraseña que quieras para el administrador. Generalo con `php -r "echo password_hash('TU_CONTRASEÑA', PASSWORD_DEFAULT);"`.
5. Poné el proyecto dentro de `htdocs` y abrilo desde `http://localhost`.

## Estado y próximos pasos

- Migrar el sitio y el backend al hosting con PHP y MySQL.
- Definir la contraseña definitiva del administrador en el servidor de producción.
- Sumar fotos propias de cada kit.
- Medir qué consultas llegan por el cotizador y ajustar las preguntas.

## Desarrollo y créditos

Desarrollado por Elian Laudari con asistencia de IA (Claude y Claude Code) en la generación de código. Los requisitos, la revisión, las pruebas y la publicación fueron míos.

El código se publica con fines de portfolio. La marca, los textos y las imágenes pertenecen a la empresa y se muestran con autorización.

## Nota sobre el historial de Git

El proyecto se desarrolló antes de publicarse en GitHub, así que el historial de commits empieza en la fecha de publicación. No se modificaron fechas ni se generaron commits artificiales. El tiempo real de trabajo está documentado en [TIMELOG.md](TIMELOG.md).
