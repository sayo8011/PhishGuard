# 🛡️ PhishGuard

Extensión de Chrome que ayuda a reconocer phishing en español, con explicaciones claras y sin enviar tu navegación a ningún servidor.

> Proyecto en desarrollo. Es un detector por reglas (heurísticas), no una garantía de seguridad.

![Popup en nivel Peligroso](docs/popup-peligroso.png)
![Pantalla de advertencia](docs/pantalla-bloqueo.png)
![Aviso dentro de Gmail](docs/gmail-banner.png)

## Qué hace

- **Analiza la dirección (URL)**: HTTPS, IP en lugar de dominio, punycode, `@` en la URL, exceso de subdominios o guiones, TLD sospechosos y dominios que imitan marcas (`paypa1-login.com`).
- **Analiza el contenido de la página**: formularios de contraseña que envían los datos a otro dominio, texto de urgencia típico de estafas y páginas que dicen ser una marca (Bancolombia, Nequi, Mercado Libre, DIAN, etc.) pero viven en un dominio que no es el oficial.
- **Sello de sitio oficial**: en la dirección verificada de un banco u otro servicio crítico, el ícono muestra un ✓ y el popup confirma "Oficial: [marca]". El usuario marca en "Mis servicios" cuáles usa, y recibe alertas con el nombre de su servicio.
- **"Ir al sitio oficial"**: cuando una página imita a una marca verificada, la pantalla de bloqueo y la barra de aviso ofrecen un botón directo a la dirección real.
- **Edad del dominio (opcional)**: en páginas con campo de contraseña, consulta un registro público (RDAP) y avisa si el dominio se creó hace muy pocos días. No funciona para `.co`, porque su servidor RDAP no responde de forma confiable.
- **Analiza correos en Gmail**: enlaces cuyo texto dice un dominio y llevan a otro, enlaces acortados y remitentes que fingen ser una marca. Marca el enlace y pide confirmación antes de abrirlo.
- **Revisa adjuntos en Gmail**: detecta ejecutables, doble extensión (`factura.pdf.exe`), documentos con macros, imágenes de disco, páginas web y archivos comprimidos, por su nombre y extensión.
- **Lista de phishing conocido (opcional)**: si el usuario la activa, descarga cada 12 horas la lista pública de OpenPhish y revisa las direcciones en el equipo.
- **Pantalla de bloqueo clara**: título directo con el motivo principal, comparación lado a lado de la dirección real contra la falsa cuando hay una marca de por medio, y los detalles técnicos colapsados para quien quiera verlos.
- **Explica en español y dice qué hacer**: cada alerta trae su motivo y un consejo.
- **Cuida los falsos positivos**: el nivel rojo (bloqueo) exige señales de al menos dos categorías distintas o una señal fuerte. Una sola señal débil solo da un aviso naranja. Probado contra 57 sitios legítimos (0 falsos positivos) y 10 direcciones de phishing (0 sin detectar).
- **Tema claro/oscuro**: se elige desde Opciones y aplica al popup, la pantalla de advertencia y la propia página de opciones.
- **Historial de alertas**: guarda solo los sitios que generaron una alerta (no la navegación normal), con buscador y un botón para borrarlo.
- **Sitios de confianza**: el usuario puede marcar sitios para no recibir avisos y administrarlos desde la página de opciones.

## Niveles de riesgo

| Nivel | Qué ve el usuario |
|---|---|
| ✅ Seguro | Sin señales de riesgo |
| ✅ Oficial | Dirección verificada de una marca (banco, gobierno) |
| ⚠️ Revisa con cuidado | Aviso discreto, sin bloqueo |
| ⛔ Peligroso | Pantalla de advertencia o barra roja, con opción de continuar |

## Instalación (modo desarrollador)

1. Descarga o clona este repositorio.
2. Abre `chrome://extensions` y activa **Modo desarrollador**.
3. Clic en **Cargar descomprimida** y selecciona la carpeta del proyecto.
4. Fija PhishGuard en la barra de extensiones.

## Cómo probarlo

| Prueba | Resultado esperado |
|---|---|
| `https://google.com` | ✅ Seguro |
| `http://192.168.1.1` | ⛔ Pantalla de advertencia (IP + sin HTTPS) |
| Página local con formulario de contraseña que envía a otro dominio y texto de urgencia | ⛔ Barra roja y popup en Peligroso |
| Correo en Gmail con texto `www.bancolombia.com` que apunta a `paypa1-login.com` | Banner rojo, enlace marcado y confirmación al hacer clic |
| Correo en Gmail con un adjunto `.zip` | Banner naranja con la advertencia del adjunto |
| `https://www.bancolombia.com` (o cualquier marca verificada) | ✓ en el ícono y "Oficial: [marca]" en el popup |
| Página que imita a una marca verificada | Pantalla de bloqueo con comparación de dominios y botón "Ir al sitio oficial" |
| Cambiar entre Claro/Oscuro en Opciones | El popup, Opciones y la pantalla de advertencia cambian de tema |
| Provocar una alerta y abrir Opciones | Aparece en "Historial de alertas" con hora y se puede buscar |

## Marcas verificadas (sello de sitio oficial)

Verificar significa entrar a la app o al sitio oficial de la marca escribiendo la dirección a mano (nunca por un buscador), llegar hasta la pantalla de clave y confirmar el dominio exacto antes de marcarlo como verificado en `shared/shared.js` (lista `SEAL_BRANDS`). Varias marcas resultaron tener su login en un dominio o subdominio distinto al principal; por eso se verifica una por una en vez de asumirlo.

| Marca | Estado | Dominio verificado |
|---|---|---|
| Bancolombia | ✅ Verificado | `bancolombia.com` |
| Nequi | ✅ Verificado | `nequi.com.co`, `nequi.com` |
| Davivienda | ✅ Verificado | `davivienda.com`, `transacciones.davivienda.com` |
| Daviplata | ✅ Verificado | `daviplata.com` |
| Banco de Bogotá | ✅ Verificado | `bancodebogota.co` |
| BBVA Colombia | ✅ Verificado | `bbvanet.com.co` |
| DIAN | ✅ Verificado | `dian.gov.co` |
| Banco Popular | ✅ Verificado | `bancopopular.com.co` |
| Banco de Occidente | ✅ Verificado | `bancodeoccidente.com.co` |
| Banco Caja Social | ✅ Verificado | `bancocajasocial.com` |
| Scotiabank Colpatria | ✅ Verificado | `scotiabankcolpatria.com` |
| Banco AV Villas | ✅ Verificado | `avvillas.com.co` |
| Colpensiones | ✅ Verificado | `colpensiones.gov.co` |
| Registraduría | ✅ Verificado | `registraduria.gov.co` |
| Movii | ➖ No aplica | Solo tiene app móvil, no banca web para personas |

## Estructura

```
phishguard/
├── manifest.json
├── icons/        ícono de la extensión (16, 48 y 128) y el logo usado dentro de las pantallas
├── background/   análisis de navegación, pantalla de bloqueo, sello y actualización de listas
├── content/      análisis de páginas (content.js) y de Gmail (email.js)
├── shared/       motor de reglas, marcas, sello de sitio oficial, lista de phishing, edad de dominio, tema, historial de alertas
├── popup/        resumen del sitio actual
├── options/      sitios de confianza, Mis servicios, protección ampliada, tema e historial de alertas
└── warning/      pantalla de advertencia
```

## Cómo funciona el motor de reglas

Cada señal es una regla con categoría, peso, mensaje y consejo (`shared/shared.js`). Los pesos se suman y el nivel final depende del puntaje y de cuántas categorías distintas se activaron. Agregar una regla nueva es agregar un objeto a `URL_RULES`.

El sello de sitio oficial es independiente del motor de reglas: compara el dominio exacto contra `SEAL_BRANDS`, una lista corta de marcas verificadas a mano, y solo se activa en HTTPS.

## Permisos

| Permiso | Para qué |
|---|---|
| `webNavigation` | Detectar la navegación de la pestaña principal, analizar la URL antes de cargar y actualizar el sello de sitio oficial |
| `activeTab` | Leer la URL de la pestaña activa cuando el usuario abre el popup |
| `storage` | Guardar sitios de confianza, sitios permitidos, Mis servicios, el tema elegido, el historial de alertas, la lista de phishing descargada y el mapa de servidores RDAP |
| `alarms` | Actualizar la lista de phishing conocido cada 12 horas, solo si el usuario la activa |

Los content scripts se declaran en el manifest para `http`/`https` y para Gmail. La extensión no pide acceso global a los sitios (`<all_urls>`) ni el permiso `tabs`.

## Privacidad

Todo el análisis ocurre en tu navegador. No se envían URLs, contenido de páginas ni correos a ningún servidor. Hay dos conexiones de red, ambas opcionales y apagadas por defecto: la descarga de la lista de phishing (no envía tu navegación) y la consulta de edad de dominio (sí envía el dominio que visitas a un servicio externo, RDAP, solo en páginas con clave). El historial de alertas se queda en tu equipo. Ver [PRIVACY.md](PRIVACY.md).

## Limitaciones conocidas

- Es un sistema de reglas: puede dejar pasar phishing nuevo o marcar sitios legítimos.
- La lista de marcas para detectar suplantación (`BRANDS`) es pequeña. Un dominio oficial de otra región que no esté en la lista puede aparecer como sospechoso (para eso existe "Confío en este sitio").
- El sello de sitio oficial (`SEAL_BRANDS`) solo cubre entidades colombianas verificadas a mano; otros países o marcas no tienen sello todavía.
- La edad de dominio no funciona para `.co` ni sus variantes (`.com.co`, `.gov.co`), porque su servidor RDAP no respondió de forma confiable en las pruebas.
- El análisis de correo solo funciona en Gmail y depende de la estructura de Gmail, que puede cambiar.
- La lista de phishing conocido es la versión comunitaria de OpenPhish (uso no comercial, se actualiza cada 12 horas), así que puede ir por detrás de los sitios más nuevos.
- La revisión de adjuntos mira el nombre y la extensión, no el contenido del archivo.
- El ícono de la extensión usa trazos finos (es una ilustración, no un logo de bloque sólido), así que a 16px se distingue menos que íconos de fondo sólido como los de otras extensiones.

## Hoja de ruta

- [x] Lista de phishing conocido (OpenPhish), activable por el usuario
- [x] Revisión de adjuntos en Gmail por nombre y extensión
- [x] Prueba sistemática contra falsos positivos con sitios legítimos
- [x] Sello de sitio oficial y "Mis servicios"
- [x] Edad del dominio (RDAP), activable por el usuario
- [x] Pantalla de bloqueo con comparación de dominios
- [x] Tema claro/oscuro
- [x] Historial de alertas con buscador
- [x] Verificar las marcas colombianas de `SEAL_BRANDS`
- [ ] Reputación de archivos (requiere backend gratuito o llave propia del usuario)
- [ ] Análisis de correos con IA, bajo demanda
- [ ] Soporte para Outlook Web
- [ ] Verificador de mensajes de WhatsApp/SMS pegados por el usuario
- [ ] Reporte de falsos positivos por parte del usuario
- [ ] Marcas verificadas fuera de Colombia

## Licencia

MIT. Ver [LICENSE](LICENSE).