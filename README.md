# 30 minutos — PWA

Aplicación web progresiva para iPhone. Muestra el reloj local del dispositivo con segundos y permite crear tickets con la hora prevista exactamente 30 minutos después de pulsar **INICIAR**.

## Funciones
- Reloj digital rojo sobre fondo negro, actualizado en tiempo real.
- Día de la semana y fecha en español.
- Dos tickets activos como máximo.
- Al pulsar INICIAR cuando ya existen dos tickets, se eliminan esos dos y se crea un nuevo ticket.
- Los tickets muestran la hora prevista y la fecha correspondiente.
- Los datos se guardan en `localStorage` al crear tickets y al ocultar/cerrar la vista.
- Al detectar el cambio de fecha, los tickets del día anterior se archivan y se inicia el nuevo día.
- Service Worker para que la app pueda funcionar sin conexión tras su primera carga.

## Publicar en GitHub Pages
1. Descomprime este ZIP.
2. Sube el contenido de esta carpeta a la raíz de un repositorio de GitHub.
3. En el repositorio abre **Settings → Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)`. Guarda.
6. Abre la URL que GitHub Pages publique en Safari desde tu iPhone.
7. En Safari pulsa **Compartir → Agregar a pantalla de inicio**.

## Uso sin internet
Abre la URL una vez con internet para que el Service Worker guarde los archivos. Después podrás abrirla desde el icono de la pantalla de inicio sin conexión.

## Nota sobre los registros diarios
Los tickets se guardan en el dispositivo conforme se crean; no dependen de que iOS envíe un evento de cierre de la app. Cuando la app detecta una fecha nueva, guarda el registro del día anterior en el archivo local y comienza los tickets del día actual.
