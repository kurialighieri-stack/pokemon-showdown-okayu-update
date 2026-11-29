# Prototipos visuales del Teambuilder

Sirve el directorio `android` con `python3 -m http.server 8769 --bind 127.0.0.1` y abre `http://127.0.0.1:8769/prototypes/teambuilder/`. La vista usa el Dex preparado por `tools/prepare-client.py` y el catálogo de temas del APK. Las imágenes animadas se resuelven con `Dex.getSpriteData` y se cargan desde el servidor de recursos de Showdown. El modo de desarrollo publica esta página únicamente mediante el servidor local, fuera del empaquetado del APK.

El parámetro `screen` admite `team`, `general`, `stats`, `moves`, `details`, `training`, `picker-species`, `picker-move`, `picker-item`, `picker-ability`, `picker-nature` y `picker-tera`. El parámetro `theme` admite `okayu`, `baelz`, `amelia`, `cecilia`, `gura` y `raora`. Los datos pertenecen a la sesión de vista previa y se reinician al recargar.

## Auditoría y puntos de integración

| Área | Implementación actual y punto de integración |
| --- | --- |
| Sala y selección | La lista abre `team-<key>`. `TeamRoom.getTeam()` resuelve la clave en `PS.teams.byKey` y distingue equipos eliminados. `TeamRoom.load()` delega en `PS.teams.loadTeam`. |
| Edición | `TeamPanel` entrega el equipo y el modo de solo lectura al editor original. `TeamEditorState` mantiene los sets, el Dex de la generación y el estado de búsqueda. La capa móvil actual observa `.teameditor` y dispara controles del DOM. El prototipo monta sus propios componentes en `#preview`. |
| Persistencia | Usar `Teams.pack/unpack` para conservar el formato de datos y la ruta de guardado de `TeamRoom.save()`, que llama a `PS.teams.save()`. La fase funcional debe conservar también los equipos remotos y el modo de solo lectura. |
| Catálogos y validación | Reusar el Dex modificado del editor y sus búsquedas por formato, la lógica de `TeamEditorState.getStat` y el comando de validación de la sala, que envía `/utm` y `/vtm`. La lista y el cálculo del prototipo son de demostración. |
| Temas y estilos | `themes.js` expone las seis paletas y sincroniza las variables de tema con las preferencias del cliente. La página de desarrollo lee las paletas directamente. Su hoja de estilos se carga sin las hojas del editor clásico. |
| Entrada y navegación | `okayuAndroid.back()` despacha primero diálogos y luego `okayuTeambuilder.back()`. El editor actual escucha teclado y consulta `navigator.getGamepads()` mientras está activo. La integración debe conectar estas entradas a la navegación propia y verificar regreso, foco y cambios sin aplicar. La vista previa admite toque, ratón, Tab, Enter y Escape. |

## Comparación con los mockups

- **Equipo** reserva el resumen para el sprite, la identidad y las acciones. Los cuatro movimientos se consultan en su propia pestaña y al escoger uno.
- **General, Estadísticas, Movimientos y Detalles** comparten el escenario del sprite, con una fila compacta de pestañas. El radial va junto al acceso a Entrenamiento. Los campos de Detalles tienen controles propios y el editor queda fijo.
- **Entrenamiento** mantiene el presupuesto y la naturaleza en la columna izquierda y seis filas simultáneas a la derecha. Los campos numéricos compactos permiten editar directamente. El radar refleja el borrador tras pulsar Aplicar cambios.
- **Selectores** repiten la división diagonal y mantienen la confirmación al pie, con desplazamiento interno para resultados y descripciones largas. Los filtros usan catálogos de muestra. Teratipo usa una cuadrícula elemental.
- El selector de tema del pie sirve para revisar las seis paletas durante el desarrollo. La zona de acciones técnicas demuestra la navegación y el contenido del menú con confirmaciones locales de muestra.

## Pendientes tras la revisión visual

Conectar los controles a los equipos, los catálogos completos, las reglas de cada formato y las operaciones técnicas reales. Incorporar foco direccional de mando, Atrás de Android y pruebas de paridad con el cliente. Mantener la página independiente hasta que se apruebe el diseño.

## Integración Android

El APK monta las vistas aprobadas en un Shadow DOM dentro de la sala del equipo. El adaptador usa el estado de la sala para buscar, calcular y guardar. La vista independiente conserva el catálogo de prueba. Las ediciones compatibles de novena generación abren en la vista nueva. Las cajas, las salas de solo lectura, las generaciones anteriores y los formatos con reglas especiales conservan la entrada habitual. **Editor de texto** abre una edición del equipo completo desde Equipo o del set seleccionado desde sus pestañas. El texto usa el formato portátil de Showdown. Copiar y Pegar usan el portapapeles de Android, Importar y Exportar usan su selector de documentos y Aplicar cambios guarda el borrador tras comprobar el alcance. Copiar/Mover conserva el portapapeles de equipos y sets de Showdown.

La prueba `android/tests/native-teambuilder.js` usa el equipo de seis Pokémon aportado para esta revisión. Crea una copia temporal en el cliente, recorre las vistas, guarda una edición, verifica los otros cinco sets, restaura el primero mediante importación y comprueba la reapertura. El bloque de limpieza elimina la copia de prueba.
