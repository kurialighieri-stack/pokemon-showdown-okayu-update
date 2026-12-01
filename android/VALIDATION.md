# Validación Android — 23 de noviembre de 2026

Estado: prototipo funcional; paridad completa pendiente. Publicación de código y APK de prueba con firma de depuración.

## Verificado

- `assembleDebug` y `lintDebug`: compilación correcta; firma de depuración comprobada con apksigner.
- 50 pruebas Python del gestor Linux, 3 pruebas Python de recursos Android y 4 casos Node de geometría correctos.
- Emulador API 37 y teléfono autorizado modelo 2311DRK48G, API 36. Una WebView persistente; no se instaló ni modificó la aplicación Linux durante estas pruebas.
- Conexión oficial como invitado y petición nativa `upkeep` al servidor de login. No se introdujeron contraseñas ni se iniciaron partidas.
- Combates simulados de dobles y solicitudes originales de movimientos. Antes del fixture se sustituye el envío al servidor por una función vacía. En el teléfono los cuatro movimientos quedaron en columna y conservaron objetivos táctiles de al menos 48 dp.
- La geometría de columna fija de la primera prueba fue sustituida por el rediseño del 24 de noviembre: escenario a pantalla completa, sprites contenidos con escala uniforme y menú contextual flotante. Viewport físico útil de aproximadamente 862 × 406 dp.
- Los cinco iconos dan RGB 255/255/255, fondo alfa 0, borde 0 y sombra negra. Sus botones mantienen áreas táctiles de 48 dp. Separación menú/banners rivales: 8 dp.
- Seis casillas por equipo en filas horizontales. Herramientas y turno en zonas separadas. El fixture de colisiones comprueba sus rectángulos.
- Log, salas y Calcdex abren y cierran sin cambiar la instancia de Battle. Calcdex se muestra como panel amplio y se oculta sin dejar una capa interceptando el combate. Showdex inicializó y Showdown+ completó su cargador hasta debug.js, con barras y sprites HD visibles.
- Pulsación larga sobre un movimiento: tooltip bloqueado/visible y decisiones vacías antes/después. Se reutiliza el comportamiento táctil original del cliente.
- Pro/Okayu/claro/oscuro cambian sus clases y conservan la elección original al terminar el test.
- El puente nativo rechazó un método desconocido. Un iframe del mismo origen tuvo el objeto de mensajería pero no pudo modificar preferencias: el filtro de frame principal lo impidió.
- Muestra inicial de 300 frames con sprites animados en primer plano: mediana 8.3 ms, p95 8.4 ms y máximo 16.7 ms en el teléfono. No es un benchmark de turnos, autonomía o temperatura sostenida.

## Todavía no aceptado como versión completa

- Cuenta real, matchmaking y desafíos, reconexión y muerte de proceso.
- Todos los formatos/fases: triples, objetivos de dobles, cambios forzados, Tera y decisiones comparadas exhaustivamente con la referencia.
- Flujos completos de los cuatro módulos Showdex y los seis addons originales Pro.
- Hub completo, estadísticas/historial/mensajes, búsqueda y guardado integrado de replays.
- Actualizador propio, importación/exportación mediante el selector de documentos y pruebas de teclado/accesibilidad exhaustivas.
- Matriz nativa de todos los tamaños de pantalla y pruebas térmicas prolongadas. Se verificaron cuatro tamaños con la función geométrica pura; no se presentan como cuatro dispositivos físicos.
- Derechos sobre recursos gráficos: el APK de prueba incluye avisos de fans y créditos; no se afirma haber obtenido autorización adicional ni que la atribución sustituya permisos de los titulares.

Los fixtures y sus resultados no contienen cuentas reales. Las capturas del teléfono se conservaron como evidencia local, fuera del repositorio.

## Revisión visual Android del 24 de noviembre

- Se reemplazó la apariencia de escritorio de los controles por un estilo Android aislado (`combat-skin.css`): cápsulas blancas/negras y movimientos por tipo, PP en segmento negro diagonal, sin degradados Pro ni contenedor sólido detrás.
- Se corrigió la reutilización de nodos por Preact: al salir del selector de equipo se eliminan exclusivamente las marcas visuales de ese rol. No se alteran `data-cmd`, restricciones ni manejadores de decisiones.
- `native-context.js`: cinco acciones en orden, apertura sin enviar decisiones, seis tarjetas, objetivos de dobles y vuelta mediante cancelación original, confirmación original de abandono y cambio forzado sin salida inválida.
- `native-skin.js`: transición equipo → ataques sin etiquetas de salud o estado residuales; cuatro cápsulas de al menos 48 dp, sin solapamientos, colores distintos por tipo y PP dentro del contorno. Comprueba ausencia de degradados de escritorio y desplazamiento horizontal del control Tera.
- La matriz completa y las pruebas térmicas sostenidas continúan pendientes. Los fixtures usan una sala sintética y envío al servidor anulado; se reinicia la aplicación al finalizar para restaurar su funcionamiento normal.
- `native-team-confirm.js`: previsualización sin elegir; confirmación delegada a un único cambio original; ninguna decisión parcial de dobles enviada.
- En pantallas de poca altura, el listado de equipo puede desplazarse para conservar objetivos táctiles de 48 dp; los botones inferiores permanecen fuera del desplazamiento.

## Barras, temas y cierre de combate

- `native-themes.js`: cinco paletas distintas en el selector Android, clases base conservadas, banner diagonal por tema y seis casillas sobre cada cápsula horizontal. Pro se migra a Gawr Gura.
- `native-end-menu.js`: acciones originales de cierre/replay en cápsulas de 48 dp, sin degradados de escritorio. Se marca únicamente `battle.ended` en la sala sintética; no se envían victorias ni resultados al servidor.
- Inspección visual en teléfono: banner diagonal y tarjetas de equipo, barras horizontales y cinco acciones finales visibles. Android mantiene datos y preferencias; esa revisión se mantuvo local antes de preparar la publicación de prueba.

## Narración, perspectiva y controles compactos

- Controles del menú compactados al 85 % visual aproximado, conservando áreas táctiles de al menos 48 dp; el tamaño de toda la WebView permanece igual.
- Narración en barra inferior de ancho completo, con colores del tema. Mientras está visible se ocultan controles, barras de vida, turno e indicadores de equipo, conservando su geometría. Al terminar se restauran; no se insertan esperas en el motor de combate.
- Showdown+ usa anclas ligadas a las barras aliadas en dobles. Tras el ajuste inicial de proximidad, se aplica el aumento adicional solicitado del 30 % (factor de presentación total 1.456 sobre la referencia original). Singles y rivales conservan su escala. Se reutiliza la misma ruta de posición para animaciones, FX y tooltips.
- Los banners de habilidad traducen el nombre mediante `TL(Dex.abilities.get(...))` al mostrarse, con el nombre original como fallback. Se retira el posesivo inglés fijo del nombre del Pokémon. El teléfono verificó «Pressure» → «Presión».
- `native-presentation.js`: ancho y posición de la narración, ocultación/restauración del HUD, escala y anclas de dobles, invariancia de singles y habilidad localizada.

## Pulido de utilidades, replays y eficacia

- `native-ui-polish.js`: reloj con 1:33, órdenes start/stop capturadas sin red, temporizador nativo duplicado oculto, confirmación original de rendición centrada encima del menú, opciones claras con cápsulas y Bae, contraste de información de movimientos/Calcdex y cierre sin capa residual. Misma instancia de combate.
- `native-viewer.js`: siete controles originales de reproducción/espectador, sin solapamiento, disponibles durante la narración y fuera de la franja de texto. Avanzar no recrea el combate.
- `native-effectiveness.js`: el ataque de hielo usa el cálculo original para mostrar Dragonite 4× y Stantler 1× por separado, con descripción localizada, sin alterar elecciones.
- Las pruebas se ejecutan solo en salas sintéticas, capturando el envío antes de simular comandos. No prueban partidas reales, permisos de detener el temporizador de otra persona ni paridad completa del port.
- `native-close-controls.js`: cierre por botón de Opciones, log, salas, Hub, opciones nativas, confirmación de rendición y ficha de movimiento; X y Atrás de Calcdex, incluyendo reapertura y repetición. Diez cierres completados sin capa residual y sin recrear el combate.
- Calcdex cierra primero su interfaz nativa y después el panel Android. Log, salas y Hub tienen un botón visible de vuelta. El fondo de Calcdex usa el acento del tema; las tarjetas conservan superficie clara y texto oscuro.

## Rotación y créditos para prototype.1

- `backgrounds-test.cjs`: ciclo de diez fondos, compatibilidad con asignaciones anteriores, selección aleatoria de Inicio, persistencia entre instancias, almacenamiento malformado y fallback determinista cuando el almacenamiento falla.
- `native-backgrounds.js`: comprueba el ciclo completo de diez fondos, la estabilidad al reaplicar la escena y la decodificación de todos los recursos en WebView.
- `native-credits.js`: aviso local con GAME FREAK, The Pokémon Company, proyecto no oficial sin ánimo de lucro y asistencia de IA; vuelta de Créditos a Opciones correcta.
- Compilación/lint correctos; 3 pruebas de integridad Android y 60 pruebas del gestor ejecutadas (10 casos dependientes de otro entorno omitidos en Linux). Los checks de fuente para GitHub no sustituyen la validación física ni la matriz pendiente.

## Revisión local para tableta (24 de noviembre)

- Dispositivo físico: Samsung SM-X400, área WebView horizontal de 1408 × 880 dp. Se corrigió el contenedor de escritorio que recortaba el campo y dejaba una segunda sala visible detrás de Calcdex.
- Reglas de tableta a partir de 1000 CSS px: controles de 72 dp, iconos y tipografía ampliados; tarjetas de nombre/vida ampliadas otro 50% respecto de la primera revisión. Cada SVG queda completo dentro del área útil, incluso en dobles. Los sprites del combate mantienen su escala anterior.
- La columna de ataques permite desplazamiento cuando falta altura. Volver queda en una franja inferior reservada, debajo de los movimientos y fuera de las tarjetas de vida. Las tarjetas de vida, equipos y estados usan zonas separadas.
- Calcdex apila las tablas de movimientos y estadísticas para que la tipografía ampliada tenga columnas suficientes, conserva su instancia y usa un botón de salida Android cuando la distribución de escritorio no proporciona una X nativa.
- `native-tablet-ui.js` comprueba límites de las tarjetas/SVG, separación del HUD, movimientos y Volver, escala de sprites y salida de Calcdex. `native-tablet-menus.js` cubre menú principal, seis tarjetas, pie de confirmación, objetivos de dobles, Tera, filas y pie de opciones.
- `native-phone-ui.js` comprueba que la media query de tableta no aumenta controles del teléfono: movimientos y barra superior de 48 dp. La tipografía conserva el ajuste de accesibilidad del sistema.
- `CDP_VIEWPORT=WIDTHxHEIGHT` en `tools/cdp.cjs` permite comprobar otras áreas útiles dentro de una sesión de depuración; no equivale a probar otro dispositivo físico. Los fixtures deben ejecutarse únicamente sin partidas reales activas. Reiniciar la app al terminar restaura la conexión original.
- Revisión preparada para la pre-release Android 0.1.0-beta.1, sin cambios en los paquetes de escritorio.
- Se verificaron adicionalmente 1000 × 600, 1024 × 768 y 1280 × 800 dp mediante emulación de viewport sobre la tableta; no se presentan como dispositivos físicos distintos. En la altura menor los ataques se desplazan dentro de su columna, sin invadir el HUD inferior.
- Por petición posterior, el ajuste de tablas de Calcdex también se aplica al teléfono, conservando su tipografía y los tamaños de combate. `native-calcdex-tables.js` comprueba separación de movimientos/estadísticas y contención del texto en 52 celdas de dos calculadores; pasó a 640 × 360, 800 × 360 y 960 × 540, además de tableta.

- `native-phone-home.js`: cabecera horizontal, anchura completa de Inicio, formularios originales sin recortes y ninguna modificación de la preferencia `onepanel`, a 640 × 360, 800 × 360 y 960 × 540. La adaptación se limita a Inicio; no altera decisiones ni tamaños del combate.

## Pantallas complementarias de Android

- Clasificación, Combates, Salas, Recursos, Torneos, Amigos y páginas de servidor reutilizan los paneles de Showdown con cabecera y colores del tema. Las conversaciones conservan el registro, la lista de usuarios y el compositor originales.
- `native-room-surfaces.js` comprueba seis destinos, cinco diálogos, el ancho de las cabeceras y el cierre de Showdown+ en el móvil a 862 × 405 y con viewport emulado de 640 × 360. La prueba de almacenamiento de Showdown+ intercepta la escritura y conserva las preferencias del dispositivo.
- Los formularios de cuenta y el contenido variable de las páginas del servidor siguen sujetos a su disponibilidad en Showdown.


## Mandos de Android

- Se comprobaron las indicaciones de Switch, Xbox, PlayStation y genérico inyectando acciones normalizadas en la WebView del móvil. Se probaron Inicio, los desplegables y la restitución del foco a 862 × 405, 640 × 360 y 1408 × 880. Las dos últimas áreas se emularon.
- Con el equipo de novena generación se verificaron cruceta y stick por separado en el editor. La batalla simulada de dobles cubrió selección de Pokémon, Calcdex y cierre de ventanas sin enviar decisiones.
- Pendiente la prueba física de cada familia por Bluetooth y USB. No había mandos conectados durante esta verificación.

## Combate offline

- El APK se probó en el teléfono a 862 × 405 dp y con viewport emulado de 640 × 360 dp. Aquamarine llegó a la selección inicial de dobles, seleccionó objetivo, teracristalizó, mostró resultados y guardó el historial. Se verificó que la partida local no enviara comandos de su sala a la conexión oficial. Se usaron entradas de mando simuladas.
- En el emulador Android, con modo avión, Wi‑Fi desactivado y sin red predeterminada, se arrancó la aplicación, se jugó un turno aleatorio y se llegó a resultados. La hoja de objetos cargó a 384 px en ese mismo recorrido. También se verificó en el emulador una victoria por resolución del turno, con el servidor oficial desconectado.
- Se guardaron y leyeron ocho recursos Showdown+ de Manaphy. Se verificaron el sprite frontal y trasero de la caché en combate, los iconos locales de objetos y Pokémon y el recurso alternativo para una especie sin sprite instalado. Un paquete multimedia corrupto fue rechazado y se conservó el paquete válido previo.
- El APK de depuración creció aproximadamente 2,2 MiB respecto del APK anterior. Una muestra del proceso de aplicación durante un combate en el teléfono registró 384 331 KiB de PSS. Las pruebas de latencia son mediciones de escenarios puntuales y no sustituyen la caracterización térmica ni de memoria prolongada.
- Queda pendiente verificar mandos físicos de las tres familias y completar la revisión en una tableta física. Windows y Linux quedaron fuera de esta integración y de la matriz de pruebas por el alcance acordado.

### Descarga automática de sprites

- En el teléfono con internet, un combate local de equipo guardado contra rival generado descargó el sprite de Forretress y añadió 19 animaciones a la caché de Showdown+. Se comprobó el icono alternativo ante un error de imagen.
- En el emulador, con modo avión y sin red predeterminada, un combate local pasó al segundo turno con iconos locales y terminó sin incorporar sprites nuevos a la caché.

### Reglamentos de combate local

- El selector respondió a entradas de mando simuladas y se probó en el teléfono a 862 × 405 dp y con viewport emulado de 640 × 360 dp. Se comprobó la búsqueda de OU de Gen 3, el filtro por generación, el retorno del foco y el Dinamax en una partida local con Aquamarine.
- El simulador ejecutó Megaevolución, movimiento Z, Dinamax y Teracristalización en una sola partida individual de Sin restricciones, y Dinamax y Teracristalización en el mismo turno de dobles. Las pruebas de Gen 9 OU y Anything Goes comprueban que los reglamentos originales conservan sus restricciones y mecánicas.

## Animaciones de entrada de Moemon — 1 de diciembre de 2026

- Se resolvieron las 2050 asignaciones nacionales a 106 curvas distintas. El APK incorpora aproximadamente 21 KiB comprimidos para los datos y su renderizador.
- En la WebView del teléfono conectado por USB, se reprodujeron entradas frontales y traseras en individuales y dobles simulados, un cambio de Pokémon, una variante shiny y el control de desactivación. El redibujado de la interfaz y Dynamax no repitieron la entrada.
- Una partida offline real de dobles con Aquamarine reprodujo las cuatro entradas y llegó al menú de acciones del turno 1. La prueba de la ruta online utilizó protocolo simulado. Quedan pendientes una partida online en vivo y mediciones de GPU en dispositivos modestos.
