# Política de privacidad de PhishGuard

Última actualización: 28 de noviembre de 2026

## Resumen

PhishGuard analiza las páginas y correos **dentro de tu navegador**. No envía tu navegación a ningún servidor, no tiene cuentas y no usa analítica ni publicidad. Hay dos conexiones de red, ambas opcionales y apagadas por defecto: una descarga pública de phishing conocido y una consulta de edad de dominio.

## Qué datos se analizan

Para detectar phishing, la extensión lee de forma local:

- La dirección (URL) de las páginas que visitas.
- El contenido de la página: título, textos visibles, textos alternativos de imágenes y destino de los formularios con campos de contraseña.
- En Gmail: los enlaces, el remitente y los nombres de los adjuntos del correo que tienes abierto.

Este análisis ocurre en tu equipo y los resultados no salen de él.

## Qué datos se guardan

| Dato | Dónde | Cuánto dura |
|---|---|---|
| Lista de sitios de confianza que tú agregas | Almacenamiento local de la extensión | Hasta que los quites o desinstales la extensión |
| Servicios que marcaste en "Mis servicios" | Almacenamiento local de la extensión | Hasta que los quites o desinstales la extensión |
| Tema elegido (claro/oscuro) | Almacenamiento local de la extensión | Hasta que lo cambies o desinstales la extensión |
| Historial de alertas (solo sitios que generaron una alerta, no tu navegación normal) | Almacenamiento local de la extensión | Hasta 100 entradas; se puede borrar en cualquier momento desde Opciones |
| Sitios que permitiste continuar desde la pantalla de advertencia | Almacenamiento de sesión | Hasta que cierres el navegador |
| Lista pública de phishing conocido (solo si activas la opción) | Almacenamiento local de la extensión | Se reemplaza cada 12 horas y se borra al desactivar la opción |
| Mapa de servidores RDAP (solo si activas "Avisar si el dominio es muy nuevo") | Almacenamiento local de la extensión | Se actualiza cada 30 días |

PhishGuard **no guarda** tu historial de navegación completo ni el contenido de las páginas o correos que visitas; solo registra, en el historial de alertas, el sitio y el motivo cuando algo generó una alerta.

## Qué datos se comparten

Ninguno de tu navegación, salvo lo siguiente, y solo si tú lo activas:

- **Lista de phishing conocido**: descarga cada 12 horas un archivo público (OpenPhish, versión comunitaria, uso no comercial) desde GitHub. GitHub puede ver tu dirección IP, como en cualquier descarga, pero no se envía ninguna dirección que visites, solo se descarga la lista.
- **Avisar si el dominio es muy nuevo**: cuando entras a una página con un campo de contraseña, se consulta un registro público (RDAP) para saber cuándo se creó ese dominio. Esto sí envía el dominio (no la URL completa, ni lo que escribes en la página) a ese servicio externo, que no es de PhishGuard ni de Anthropic. No funciona para dominios `.co`.

## Sello de sitio oficial

Para marcar una dirección como oficial, PhishGuard compara el dominio que visitas contra una lista corta guardada dentro de la extensión (`SEAL_BRANDS`), verificada a mano por el autor. Esta comparación es local y no envía nada a ningún servidor.

## Contraseñas y datos personales

La extensión detecta que existe un campo de contraseña y a dónde envía el formulario. **No lee ni almacena lo que escribes** en esos campos. Tampoco abre ni analiza el contenido de los archivos adjuntos: solo revisa su nombre.

## Cambios futuros

Si en el futuro se agrega una función que requiera conectarse a un servicio externo con más datos del usuario (por ejemplo, analizar correos con IA o consultar reputación de archivos), será opcional, se activará solo con tu consentimiento y esta política se actualizará antes.

## Eliminar tus datos

Quita los sitios de confianza o los servicios marcados, borra el historial de alertas, o desactiva la lista de phishing conocido o la edad de dominio (esto borra lo descargado), todo desde la página de opciones. Desinstalar la extensión borra todo lo almacenado.

## Contacto

sayo — _(https://github.com/sayo8011/PhishGuard)_