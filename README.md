# SARUED · Portafolio y editor de proyectos

## Sitio publicado

- **Portafolio (GitHub Pages):** https://rsgomez0526.github.io/portafolio/
- **Código:** https://github.com/rsgomez0526/portafolio

GitHub Pages sirve la portada desde `docs/index.html`. La vista portátil `portafolio.html` incorpora los estilos, las fuentes y las ilustraciones locales. Las imágenes externas y los enlaces requieren conexión.

## Actualizar proyectos

1. En Windows, abre `Abrir editor.cmd`. También puedes ejecutar `npm ci` una vez y luego `npm run editor`. El editor escucha exclusivamente en [este equipo](http://127.0.0.1:4176/editor/).
2. Elige una ficha o pulsa **Nuevo proyecto**. Puedes cambiar el orden con las flechas y marcar el proyecto que aparece en **En marcha**. Los enlaces de descarga necesitan una descripción del archivo. Para los enlaces externos usa HTTPS.
3. Pulsa **Guardar cambios** y abre **Ver portafolio**. El editor actualiza `docs/catalogo.js` y genera `portafolio.html`. Al abrir dos ventanas, la segunda avisa si la primera ya guardó una versión más reciente.
4. Para actualizar GitHub Pages publica los cambios de `docs/` en la rama `main`. Los archivos de `editor/` son locales. Para rehacer el HTML portátil después de editar el diseño ejecuta `npm run build`.

La sección de donaciones admite un enlace público. Si el campo está vacío, la página estática indica que los aportes están en pausa. Con `npm start` se usa el mismo diseño y se habilitan los servicios existentes de Stripe cuando están configurados. El instalador de pago necesita precio y archivo privado. Los ZIP públicos corresponden al código fuente de cada repositorio.

## Referencia de la plantilla anterior

La documentación que sigue describe la plantilla de `public/` y sus servicios opcionales. La portada actual usa `docs/catalogo.js` para los proyectos.

Plantilla para una persona que está empezando a crear proyectos. Incluye un portafolio progresivo, proyecto actual, hoja de ruta, formas de apoyo, comunidad, novedades, FAQ, contacto, **donaciones puntuales** y **cobro por entregar un instalador**. Usa Node.js + Express y **Stripe Checkout**.

No incluye contenido real, logros, clientes, testimonios, métricas, seguidores, patrocinadores ni funcionalidad adicional inventada. Los textos entre marcadores como `Tu nombre`, `Hito` o `Proyecto actual` deben reemplazarse por información real y verificable.

## Qué incluye

### Página

- **Inicio:** qué estás creando, estado actual, acciones claras.
- **Sobre mí:** historia, motivación, aprendizajes, objetivos y primeros pasos.
- **Proyectos:** lista renderizada desde `public/projects.json`; proyectos pequeños, prototipos, trabajos en curso o publicados.
- **En marcha:** proyecto actual, siguientes pasos, hitos y hoja de ruta.
- **Formas de apoyar:** compartir, probar, dar feedback, contribuir, sugerir, recomendar, seguir novedades, donar y comprar un producto.
- **Donaciones:** Stripe Checkout para una donación puntual con monto validado.
- **Instalador:** Stripe Checkout para un precio de producto; entrega privada verificada.
- **Comunidad:** redes sociales renderizadas desde `public/social.json`, boletín opcional y acceso a contribuir.
- **FAQ:** preguntas iniciales sobre proyectos, apoyo, producto, licencia, donaciones y contacto.
- **Contacto:** canal `mailto`, redes y marcadores; añade un canal real.
- **Página de gracias:** `public/gracias.html` para donaciones, sin afirmar por sí sola que el pago se haya confirmado.

### Pagos y servidor

- `POST /api/donations/checkout`
- `POST /api/installer/checkout`
- `GET /download-installer`
- `POST /webhook` con validación de firma de Stripe.
- `POST /api/newsletter` con validación de correo, consentimiento y reenvío JSON a `NEWSLETTER_WEBHOOK_URL`.
- `GET /api/config` sin exponer secretos.
- Variables `.env`, `.gitignore`, instrucciones y carpeta privada `downloads/`.

### No incluye

Base de datos, cuentas, perfil de usuario, cuenta de administración, editor CMS, proyectos iniciales, blog generado, comentarios, reacciones, patrocinadores persistentes, nivel de patrocinio recurrente, donaciones recurrentes, reembolsos, impuestos, facturación persistente, licencias automáticas, claves de producto, descarga protegida adicional, acceso de un solo uso, revocación, registro de ventas, email transaccional, confirmación de suscripción por correo, moderación ni páginas legales completas.

## Requisitos

- Node.js 18 o posterior.
- Opcional: cuenta de Stripe en modo de prueba.
- Opcional: webhook o adaptador para el proveedor de correo del boletín.
- Para ver la página sin pagos ni boletín no necesitas configurar ningún servicio externo.

## Instalación local

```powershell
cd C:\Users\rsgom\portafolio
npm install
Copy-Item .env.example .env
npm start
```

Abre `http://localhost:3000`. En esta sesión se usó `http://localhost:3001` porque el puerto `3000` ya estaba ocupado.

Si `.env` ya existe, edítalo en lugar de ejecutar `Copy-Item`. Sin variables de Stripe, el portafolio funciona pero los botones de pago responden con un error de configuración. Sin `NEWSLETTER_WEBHOOK_URL`, el boletín responde con un error de configuración.

## Completar el portafolio

### Información personal

Sustituye los marcadores en `public/index.html`, entre ellos:

- `Tu nombre`
- `Nombre de tu proyecto actual`
- `Nombre del proyecto`
- `Hito`
- `Primer paso`, `Siguiente paso`
- `Tecnología`, `Diseño`, `Creación`, `Producto`
- `contacto@tu-dominio.com`
- `Foto`, `Año`, `Año Tu nombre`
- Descripciones, objetivos, licencia, requisitos y estado.

No marques un hito como `Hecho`, un proyecto como `Publicado`, una suscripción como activa ni una métrica como verificada hasta que lo sea.

### `public/projects.json`

La lista empieza vacía. Todos los campos son opcionales excepto `title` en la práctica.

```json
[
  {
    "title": "Nombre del proyecto",
    "description": "Qué hace, para quién y qué has aprendido.",
    "summary": "Resumen breve; tiene prioridad sobre description.",
    "status": "En curso",
    "image": "/images/proyecto.webp",
    "tags": ["Etiqueta", "Otra"],
    "year": 2026,
    "version": "0.1.0",
    "url": "https://ejemplo.com",
    "demo": "https://demo.ejemplo.com",
    "repo": "https://github.com/tu-usuario/tu-repo"
  }
]
```

Estados sugeridos: `Idea`, `Prototipo`, `En curso`, `Publicado`, `Pausado`, `Archivado`. Usa `summary` o `description`. No publiques imágenes, enlaces, código ni nombres sin permiso.

### `public/social.json`

```json
[
  { "name": "GitHub", "url": "https://github.com/tu-usuario" },
  { "name": "YouTube", "url": "https://youtube.com/@tu-canal" }
]
```

Puedes añadir X, LinkedIn, Instagram, TikTok, Mastodon, Discord, Bluesky, foro o web personal. Solo se renderizan URLs HTTP/HTTPS seguras. No uses enlaces `javascript:`. Publica únicamente perfiles reales que quieras compartir.

Las imágenes locales pueden guardar en `public/images/`. No pongas datos privados, `.env`, claves ni instaladores en `public/`.

## Formas de apoyo

No es necesario pagar dinero. La página incluye caminos para:

- compartir proyectos y novedades;
- probar prototipos;
- reportar errores;
- proponer funciones o mejoras;
- revisar documentación;
- contribuir con código, diseño o traducciones;
- recomendar el proyecto;
- responder feedback;
- seguir actualizaciones;
- donar;
- comprar el instalador.

Si añades contribución real, documenta licencia, pautas, código de conducta, proceso de revisión, alcance, canal de incidencias y decisiones. No prometas respuesta, roadmap, soporte o reembolso sin un plan.

## Donaciones con Stripe

Configura en `.env`:

```dotenv
STRIPE_SECRET_KEY=sk_test_...
PUBLIC_URL=http://localhost:3000
CURRENCY=usd
DONATION_MIN_AMOUNT=1
DONATION_MAX_AMOUNT=1000
```

- `STRIPE_SECRET_KEY`: clave secreta. Nunca la pongas en HTML, JavaScript público, commits, logs ni chats.
- `PUBLIC_URL`: URL pública completa. En producción usa HTTPS y no `/` final.
- `CURRENCY`: moneda de donaciones, código ISO de tres letras. El instalador usa la moneda del precio de Stripe.
- `DONATION_MIN_AMOUNT` / `DONATION_MAX_AMOUNT`: límites en unidades de moneda.
- Se crea `mode: "payment"` con `submit_type: "donate"`.
- El monto se convierte a la unidad menor que Stripe espera; se incluyen monedas sin decimales habituales, monedas con céntimos y casos especiales como `ISK`/`UGX`. Verifica la moneda real antes de producción.
- Un monto sugerido en el formulario no significa un pago realizado.

`POST /api/donations/checkout` devuelve una URL de Stripe Checkout. El retorno a `/gracias.html` **no demuestra por sí solo** que el pago esté confirmado. Usa `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` o consulta la sesión en el servidor. Registra eventos de forma idempotente. Añade agradecimientos o beneficios solo cuando el pago esté confirmado. Incluye reembolsos, disputas y pagos fallidos en cualquier automatización.

Si no sabes si quieres donaciones para un proyecto no comercial, un producto o una iniciativa, no uses este formulario hasta revisar qué actividad permite Stripe en tu país y qué obligaciones legales o fiscales corresponden.

## Instalador de pago

### 1. Crear producto y precio en Stripe

Crea un producto para tu instalador y un precio. Configura:

```dotenv
INSTALLER_PRICE_ID=price_...
INSTALLER_PRODUCT_NAME=Instalador de mi producto
```

`INSTALLER_PRICE_ID` debe contener el ID `price_...`. El nombre mostrado por Stripe Checkout viene del producto asociado; `INSTALLER_PRODUCT_NAME` personaliza el título de este portafolio. No envíes un precio arbitrario desde el navegador.

### 2. Entregar un archivo privado

Coloca el instalador real en `downloads/` o en otra carpeta privada. Configura:

```dotenv
INSTALLER_PATH=downloads/MiProducto-Setup.exe
INSTALLER_FILENAME=MiProducto-Setup.exe
```

- `INSTALLER_PATH` acepta ruta relativa a la raíz del proyecto o absoluta.
- `INSTALLER_FILENAME` es el nombre sugerido para descarga.
- **No coloques el instalador en `public/`.** Esa carpeta se sirve sin verificar pago. El servidor rechaza `INSTALLER_PATH` dentro de `public/`.
- `downloads/*` está ignorado por Git salvo `downloads/README.md`.
- No añadas instaladores, claves ni `.env` al repositorio.
- En producción, una ruta local puede no sobrevivir a redespliegues. Usa volumen persistente o adapta el código a S3/R2/Azure Blob u otro almacenamiento privado.
- Documenta versiones, requisitos, instalación, actualización, desinstalación, sistema operativo, licencia, soporte, privacidad, reembolso y firma del instalador. Considera checksums y firma de código si el formato lo permite.

### 3. Verificación antes de entrega

1. `POST /api/installer/checkout` crea una sesión `mode: "payment"`, con `INSTALLER_PRICE_ID` y `metadata.type === "installer"`.
2. Stripe redirige a `/download-installer?session_id={CHECKOUT_SESSION_ID}`.
3. El servidor recupera la sesión directamente desde Stripe.
4. Requiere:
   - `payment_status === "paid"`;
   - `status === "complete"`;
   - `mode === "payment"`;
   - `metadata.type === "installer"`.
5. Comprueba que `INSTALLER_PATH` apunta a un archivo real y no a `public/`.
6. `res.download` envía el instalador.

La verificación impide pedir el archivo sin una sesión pagada, pero **no impide compartir después el `session_id`, el archivo o el enlace**. No se implementa acceso por cuenta, expiración, revocación, reembolso, control de redescargas, un solo uso ni licencia. Para restringir distribución, añade accesos por usuario, tokens de descarga de un solo uso o caducidad, registro, límites, revocación, firma, emisión de licencia y revisión de reembolsos. Revisa tu licencia de producto.

## Boletín

`POST /api/newsletter`:

```json
{ "email": "persona@ejemplo.com", "consent": true }
```

- Valida correo y consentimiento explícito.
- Requiere `NEWSLETTER_WEBHOOK_URL`.
- Reenvía JSON `{ "email", "consent", "source", "timestamp" }` con `POST`.
- No guarda suscriptores en una base de datos.
- No envía correo por sí mismo ni verifica la confirmación del proveedor.
- No incluye página `privacidad`, lista de supresión, registro de consentimiento ni cifrado adicional.

`NEWSLETTER_WEBHOOK_URL` debe apuntar a un proveedor real o adaptador compatible. Puede requerir autenticación, esquema distinto, campos adicionales o tratamiento de respuesta; adapta el servidor. En producción usa HTTPS, consentimiento claro, enlace de privacidad, salida/baja, gestión de rebotes, supresión, protección antispam, retención y cumplimiento. No registres correos ni secretos innecesariamente.

## Webhook de Stripe

La ruta `POST /webhook`:

- recibe cuerpo sin procesar;
- lee `stripe-signature`;
- valida la firma con `STRIPE_WEBHOOK_SECRET`;
- contiene marcadores para registrar donaciones, registrar compras, emitir licencias, avisar o revertir accesos;
- reconoce eventos de Checkout como `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` y `checkout.session.expired`.

Para local:

```powershell
stripe listen --forward-to localhost:3000/webhook
```

Copia el `whsec_...` temporal a `STRIPE_WEBHOOK_SECRET`, reinicia y prueba. En producción registra `https://tu-dominio/webhook`, usa claves y webhook secreto de producción y procesa eventos idempotentemente. Guarda `event.id`, resultado, importe, moneda, producto, cliente, `metadata`, reembolsos y disputas si son necesarios. No confíes en datos enviados por el navegador.

## Publicar

Necesitas Node.js persistente o serverless compatible con Express; una página estática no puede verificar pagos, proteger descargas ni reenviar el boletín. En tu proveedor:

1. `npm install`, `npm run check`, `node server.js` o `npm start`.
2. Define `PUBLIC_URL`, `PORT`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `INSTALLER_PRICE_ID`, `INSTALLER_PATH`, `INSTALLER_FILENAME`, `INSTALLER_PRODUCT_NAME`, `CURRENCY`, `DONATION_MIN_AMOUNT`, `DONATION_MAX_AMOUNT`, `NEWSLETTER_WEBHOOK_URL`. No subas `.env`.
3. Usa HTTPS y URL pública correcta.
4. Sube el instalador a almacenamiento privado; no lo incluyas públicamente si no debe ser libre.
5. Si usas `downloads/`, configura persistencia.
6. Stripe test → Stripe production; webhook production.
7. Añade contenido real, redes, contacto, roadmap, licencia, `terms`, `privacidad`, `reembolsos`, `support`, `security`, identidad, contacto legal, responsabilidad, propiedad intelectual, privacidad, cookies si procede, impuestos, obligaciones fiscales o regulatorias, condiciones de Stripe y términos del producto.
8. Revisa accesibilidad, SEO, rendimiento, backups, monitorización, rate limits, CSP, seguridad, spam, reembolsos y recuperación.

## Comprobaciones

```powershell
npm run check
node --check public/app.js
```

Prueba sin claves, con Stripe test y con webhook test:

- página, proyectos vacíos, proyecto real, imagen autorizada, redes, FAQ;
- donación exitosa, cancelada, rechazada, mínima/máxima, moneda, webhook duplicado;
- checkout del instalador, pago exitoso, cancelado, rechazado, async, reembolso;
- sin pago, sesión inválida, tipo incorrecto, sesión incompleta, pago no realizado;
- instalador ausente, ruta incorrecta, nombre de descarga, archivo no público;
- boletín correo inválido, sin consentimiento, proveedor ausente, proveedor error, salida/baja;
- móvil, teclado, lector de pantalla, consola, formularios y producción.
