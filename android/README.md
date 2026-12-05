# Okayu Update Android 0.3.0

La distribución publicada funciona en Android 10 o posterior y conserva el certificado de 0.2.3 para instalaciones existentes que usen esa misma firma. [Descarga y notas de la versión](https://github.com/theflanproject/pokemon-showdown-okayu-update/releases/tag/android-v0.3.0)

Desarrollado con asistencia de IA; véase ../AI_DISCLOSURE.md. **No es todavía la versión completa del plan.** Glass y streamer se excluyen. Se publica el código y la documentación; el APK se publica como prueba con recursos y créditos de terceros.

## Funciona en esta etapa

- APK de depuración firmado, Android 10+, horizontal, una sola WebView con recursos locales HTTPS. Cliente fijado al commit `f7dac498bb00b920227a32502267d7de358ae965`, archivo fuente validado por SHA-256 antes de empaquetar.
- Conexión oficial como invitado, cliente y constructor de equipos originales; puente para las peticiones originales del servidor de login. El test de login solo comprobó `upkeep`, no utilizó contraseñas.
- Combate con escenario a pantalla completa y sprites escalados uniformemente. Menú flotante de cinco acciones: Luchar, Pokémon, Calcdex, Chat y Huir. Los ataques son cápsulas coloreadas por tipo con segmento negro para PP; el resto de acciones usa blanco/negro. No hay panel rectangular detrás ni columna permanente que reduzca el escenario. Se conservan los botones y comandos originales.
- Selector de equipo a pantalla completa con seis cápsulas, vista previa y confirmación explícita. Objetivos de dobles en dos filas de cápsulas: rivales arriba y aliados abajo, manteniendo restricciones originales. Opciones a pantalla completa con lista desplazable y botón inferior para volver.
- Iconos superiores blancos con sombra y sin fondo; indicadores de equipo horizontales. Narración en superficie fija con escritura progresiva, configurable y compatible con Unown y movimiento reducido. Información de ataques mediante pulsación larga y tarjeta amplia basada en el tooltip original.
- Showdex standalone, tema Okayu/Pro/claro/oscuro, controles Unown y Solrock/Lunatone, carga de Showdown+ y transporte de sus sprites HD. Se reutilizan los módulos presentes en la instalación Pro de entrada.
- Preferencias nativas privadas, compartir, apertura de enlaces HTTPS y código de selector de documentos/importación/exportación. Los flujos de documentos todavía requieren validación manual.
- Respeto de barras/cutouts/IME, cierre de utilidades con Atrás y recuperación básica de navegación. No se promete conexión permanente en segundo plano.

## Mandos

- Switch usa **A** para confirmar y **B** para volver. Xbox usa **A/B** y PlayStation, **×/○**. Las indicaciones aparecen al usar un mando y se retiran al tocar la pantalla o desconectarlo.
- En las fichas del editor, la cruceta cambia de pestaña con izquierda/derecha y de Pokémon con arriba/abajo. El stick izquierdo recorre los controles de la pestaña activa. En el resto de la app, la cruceta y el stick permiten mover el foco.
- Los botones superiores cambian de pestaña o sección. En combate recorren las herramientas flotantes. Los gatillos cambian de Pokémon en el editor. Al confirmar un campo de texto se usa el teclado de Android.
- Calcdex, las salas y los diálogos muestran la acción de salida en una barra negra inferior. Sobre el escenario de combate siguen flotando los iconos.

## Compilar

Requiere Node 24, Python 3.10+, JDK **17**, SDK Android plataforma 35 / build-tools 35.0.0. El wrapper fija Gradle 8.11.1 con SHA-256. Si abres el proyecto en Android Studio, selecciona JDK 17 para Gradle: el JBR 25 incluido en Studio no es el JDK del proyecto.

1. Obtén la distribución original Pro 1.2.0 y prepara la instalación local con los módulos Okayu/idiomas/Showdown+. Su XPI se importa mediante el gestor habitual. No se distribuyen estos recursos con el código Android.
2. Extrae `resources/app/build/upstream/pokemon-showdown-client-source.zip` en una carpeta de trabajo. Copia `android/client-package-lock.json` como `package-lock.json` allí y ejecuta `npm ci --ignore-scripts` y `node build`. No modifiques los fuentes del cliente.
3. Instala las dependencias fijadas del módulo offline con `npm --prefix offline ci --ignore-scripts`. Ejecuta `python3 android/tools/prepare-client.py --source /ruta/al/cliente --pro /ruta/Pro/resources/app`. Se comprueba el archivo fuente original, los fuentes TS y los hashes de datos fijados en `client-data.lock.json`. Los recursos generados quedan ignorados por Git. Un cambio de datos remoto detiene el empaquetado en lugar de aceptarlo silenciosamente.
4. Configura `android/local.properties` con `sdk.dir=/ruta/al/SDK` y `JAVA_HOME` apuntando a JDK 17. Ejecuta `cd android && ./gradlew :app:assembleDebug :app:lintDebug`.
5. Resultado: `android/app/build/outputs/apk/debug/app-debug.apk`. El build verifica todos los hashes del manifiesto de recursos. La firma de depuración se mantiene fuera del repositorio. La compilación publicada desactiva la depuración y conserva el certificado usado en las betas para permitir la actualización sobre la instalación existente.

## Pruebas

- `node android/tools/layout-test.cjs`: siete tamaños geométricos.
- `python3 -m unittest discover -s android/tests -q`: integridad del paquete, exclusiones y datos fijados.
- `python3 -m unittest discover -s tests -q`: regresión del gestor Linux.
- `android/tests/native-*.js` y `native-touch.cjs`: fixtures CDP para WebView. Usan batallas simuladas y sustituyen el envío de comandos antes de montar la sala. No ejecutar estos fixtures en una sesión de juego real.
- `android/tools/cdp.cjs archivo.js`: ejecuta el fixture con un puerto CDP ya redirigido por adb (variable `CDP_PORT`, por defecto 9222). Depuración WebView habilitada solo en builds debuggable.

## Limitaciones y distribución

Los seis addons originales de Pro, el Hub completo (historial/estadísticas/mensajes), la integración de búsqueda/guardado de replays y el actualizador/instalador propio **aún no están portados**. El botón de actualizaciones abre GitHub Releases; no es un actualizador automático. Matchmaking real, autenticación con cuenta, muerte de proceso, reconexión, funcionamiento completo de los cuatro módulos Showdex, importación/exportación y pruebas térmicas prolongadas siguen pendientes. El cliente conserva esas funciones originales donde son web, pero no se consideran verificadas por ello.

Showdown+ incluye recursos cuyo aviso oficial separa el código de las ilustraciones/renders. El APK de prueba usa la copia importada localmente por el usuario. La distribución incluye avisos de fans y atribuciones por decisión del mantenedor; no se afirma contar con autorización adicional ni que los créditos concedan derechos. Código y APK tienen alcances de licencia distintos. Véase https://github.com/JxstMichie/PokemonShowdownPlus/blob/main/LICENSE.

No anunciar paridad completa antes de completar `VALIDATION.md`.

## Temas y acabado del combate

Android ofrece Okayu, Gawr Gura (sustituye Pro y migra esa preferencia), Raora Panthera, Cecilia Immergreen y Amelia Watson, además de Claro/Oscuro/Sistema. Son paletas originales inspiradas en los personajes, sin incorporar ilustraciones ni implicar afiliación. Comparten la estructura Pro; el cambio de tema actualiza colores y el banner diagonal del selector de equipo sin recrear el combate. Las barras de seis Pokémon son cápsulas horizontales y respetan el control de HUD claro/oscuro. Los controles originales de final de batalla también usan píldoras.

Referencias visuales: [Gawr Gura](https://hololive.hololivepro.com/en/talents/gawr-gura/), [Raora Panthera](https://hololive.hololivepro.com/en/talents/raora-panthera/), [Cecilia Immergreen](https://hololive.hololivepro.com/en/talents/cecilia-immergreen/), [Watson Amelia](https://hololive.hololivepro.com/en/talents/watson-amelia/). Los colores son interpretaciones de diseño propias, no códigos oficiales.

### Revisión de pantallas y reproducción

El selector muestra Okayu, Raora, Ceci, Gura, Bae y Amelia. Bae corresponde a una paleta roja/carbón/blanco cálido inspirada en Hakos Baelz; se mantienen las claves persistentes `okayu`, `raora`, `cecilia`, `gura`, `baelz` y `amelia`.

Opciones utiliza el papel claro, acento diagonal y cápsulas del selector de equipo. Calcdex emplea el color de acento como fondo, con tarjetas claras y la misma identidad de controles. Los paneles de movimientos de Calcdex conservan los colores semánticos y usan texto oscuro. El botón de cierre elimina el estado del panel Android, sin reconstruir el calculador.

Replays y partidas espectadas mantienen un dock de controles original accesible durante la narración. Esta sigue ocultando el resto del HUD; no cubre el dock. El temporizador es una única cápsula con reloj y el tiempo original: tocarla envía `/timer start` o `/timer stop`, sin anticipar la respuesta del servidor; en modo espectador es informativa.

Los movimientos de daño muestran la eficacia calculada por `BattleTooltips.getMoveEffectiveness`, con el tipo efectivo producido por el cliente. En dobles, resultados diferentes se muestran por rival con sus multiplicadores y descripción accesible. Se conserva la información conocida, sin estimar habilidades u objetos ocultos, y no cambia la elección enviada. Los movimientos de estado no reciben una etiqueta de daño.

## Rotación de fondos

Cada combate moderno nuevo utiliza el siguiente fondo del catálogo de diez escenarios. Incluye los tres fondos originales de Showdown+ y siete imágenes aportadas para Okayu, empaquetadas en WebP. La tarjeta de Combate rápido elige aleatoriamente del mismo catálogo al abrir la app o regresar a Inicio y evita repetir el escenario inmediatamente anterior. La asignación por identificador se guarda únicamente en el almacenamiento privado del WebView, para conservarla al abrir su replay o reiniciar la aplicación. El cambio sucede al crear el combate, no durante un turno. Fondos especiales y generaciones antiguas conservan el comportamiento original. Si el almacenamiento está bloqueado o lleno, se utiliza una selección determinista por identificador.

Los tres recursos ya deben existir en el Showdown+ importado localmente: el empaquetado verifica sus hashes de `backgrounds.lock.json` y falla si faltan o difieren. No se descargan dinámicamente ni se añaden al repositorio. `node android/tools/backgrounds-test.cjs` prueba el ciclo, persistencia y fallos de almacenamiento; `native-backgrounds.js` verifica las tres imágenes en WebView.

La publicación de fuentes no implica que se haya completado la matriz funcional del port. Los APK locales son de depuración y prueba, no versiones estables firmadas con una clave definitiva. El workflow Android solo comprueba geometría, rotación y sintaxis, sin descargar componentes externos ni utilizar claves.

## Interfaz de tableta y tablas de Calcdex (beta.1)

Las reglas de ampliación se activan desde 1000 CSS px. En tableta, controles de 72 dp y texto ampliado; tarjetas de nombre/vida completas y menú principal/final alineados con el HUD aliado cuando hay ancho suficiente. Volver permanece debajo de los ataques, en una franja reservada. El tamaño de los Pokémon no cambia. Las tabletas más estrechas desplazan las listas dentro de su columna para conservar separación.

Calcdex apila movimientos y estadísticas en teléfono y tableta, con columnas propias para cada tamaño y salida accesible. En el teléfono también se utiliza la cabecera horizontal de la tableta en Inicio, con el menú a ancho completo. Se conservan las preferencias y los controles originales.

Pruebas específicas: `native-tablet-ui.js`, `native-tablet-menus.js`, `native-calcdex-tables.js` y `native-phone-ui.js`. Para emular otro viewport en el dispositivo de pruebas: `CDP_PORT=9224 CDP_VIEWPORT=800x360 node android/tools/cdp.cjs android/tests/native-calcdex-tables.js`. No ejecutar fixtures con una batalla real activa; reiniciar al finalizar.

## Combate offline

El modo local se abre desde **Inicio → Combate offline**. El motor y los generadores se ejecutan en un Web Worker. Consulta [el módulo offline](../offline/README.md) para ver el catálogo, los recursos descargables por el usuario y la estructura de las pruebas.

## Sprites Moemon

El APK incluye los sprites Moemon y los carga cuando activas **Sprites Moemon** en **Animaciones**. Elige **Solo online**, **Solo offline** o **Ambos**. La opción viene desactivada inicialmente. Si faltan recursos para una forma concreta, el combate usa su sprite habitual.

En combate, pulsa **− / Select / View / Share** o toca **Diseños de Moemon** en la barra superior. Elige un Pokémon activo y después su diseño. La elección se guarda por especie y forma para futuras partidas. El número más bajo de la serie se usa inicialmente. Los archivos MASC quedan excluidos.

El paquete se genera desde las hojas originales con Pillow y la Pokédex local que prepara el empaquetador de Android. El informe JSON registra las hojas de referencia, las formas sin correspondencia, las omisiones MASC y los diseños añadidos desde Sprite sets. Usa la carpeta extraída que contiene MAIN y ADDITIONAL para incorporar los diseños distintos de las dos secciones. El generador compara las vistas con transparencia por especie y conserva el orden de las hojas originales. La opción `--cleaned` guarda las hojas con transparencia en una carpeta independiente. Meowstic usa solo un diseño por forma: el diseño 1 se asigna al macho y el diseño 2 a la hembra, tanto en base como en Mega. Oinkologne también usa un diseño por forma: el 1 queda en la hembra y el 2 pasa al macho con su variocolor rosado. La variante 3 se conserva en las hojas fuente, no en el selector.

```bash
python3 android/tools/prepare-moemon.py /ruta/a/Moemon android/moemon/Moemon-Okayu.json \
  --supplement "/ruta/a/Sprite sets" --missing /ruta/a/moemon-faltantes-showdown.md
```

**Moemon Unleashed** viene incluido con Moemon. Aporta los diseños de Enamorus Avatar, Orbeetle y Orbeetle Gigamax. Para cada vista y estado variocolor, el cliente busca primero una ilustración del paquete original y después una de Unleashed. Moemon Beta solo se consulta si ambas fuentes carecen de esa imagen y Beta está activo.

El importador de Unleashed recorta los márgenes transparentes y conserva los píxeles de las ilustraciones aprobadas. Una sola ejecución empaqueta el catálogo aprobado completo, con ambos diseños de Enamorus Avatar y las variantes indicadas para cada forma. Las hojas ajenas a esa lista quedan fuera.

```bash
python3 android/tools/prepare-moemon-unleashed.py "/ruta/a/Moemon Unleashed" android/moemon/Moemon-Unleashed.json
```

### Entradas de Moemon

En **Animaciones → Animaciones de entrada de Moemon** se pueden desactivar las entradas. Se respeta también la preferencia de movimiento reducido de la WebView. La opción se aplica tanto a partidas locales como online según el ámbito de Moemon.

[entry-assignments.tsv](moemon/entry-assignments.tsv) conserva las 2050 asignaciones y su procedencia. Las formas y diseños comparten el número nacional base. Para una excepción, se puede definir un par de identificadores frontal/trasero por ID de forma de Showdown o por ID de diseño en `okayuMoemonEntry.overrides`. El diseño tiene prioridad sobre la forma.

Las curvas numéricas se derivan de [pret/pokeemerald](https://github.com/pret/pokeemerald/tree/3dfc6a03000c10c66923850a0e8b38539349a284), con la primera variante de cada familia trasera. El TSV acredita también a [Pokéemerald Expansion](https://github.com/rh-hideout/pokeemerald-expansion) y [PokéAPI](https://github.com/PokeAPI/pokeapi). Para regenerarlas, ejecutar `python3 android/tools/generate-moemon-entries.py DIRECTORIO` con los archivos `pokemon_animation.c`, `pokemon_animation.h` y `trig.c` de esa revisión en el directorio.

Las entradas usan la imagen estática existente con pivote inferior y una capa de transformación adicional. Los cambios de pose de dos fotogramas se representan mediante esa misma imagen. Los brillos blanco y morado reutilizan la cadencia del brillo azul lento. El parpadeo se representa mediante cambios de brillo. Tras una búsqueda en el historial o una reconstrucción instantánea de la escena, solo se muestra la pose final.

### Animaciones de Poké Ball

El selector de **Detalles** del editor incluye las 28 esferas de la tabla de combate de [Pokéemerald Expansion](https://github.com/rh-hideout/pokeemerald-expansion/blob/master/src/pokeball.c). Las familias de partículas se inspiran en [battle_anim_throw.c](https://github.com/rh-hideout/pokeemerald-expansion/blob/master/src/battle_anim_throw.c). La representación, los efectos y los sonidos de Okayu reutilizan la hoja de objetos local o se generan para Android. El interruptor en **Animaciones** es independiente del de las animaciones de especie y respeta la preferencia de movimiento reducido.

Las partidas offline usan la esfera del equipo cuando se puede identificar al ejemplar. En online, se usa la esfera del equipo propio que comunica el servidor. Cuando la información falta o la coincidencia es ambigua, se muestra una Poké Ball. Los valores de equipos importados se conservan hasta que se elige otra esfera en el editor.

### Paquete opcional Emerald Expansion

El APK incluye los sprites y activa **Placeholder** por defecto. En **Animaciones** puedes elegir **Paquete principal**, **Placeholder** o **Desactivado** por separado para online y offline. Los cambios se aplican en la siguiente entrada o transformación.

Emerald y Moemon usan los mismos anclajes de combate, el mismo factor de escala sobre la silueta recortada y el mismo interruptor de animaciones de entrada.

El editor muestra los sprites del último modo de combate abierto. Antes de abrir un modo, usa las opciones online si hay conexión y las offline si la aplicación está sin red. Elegir Emerald como paquete principal desactiva Moemon y Moemon Beta. Activar Moemon pone Emerald en **Placeholder** para ambos modos.

El paquete usa hojas indexadas y paletas de [Pokéemerald Expansion](https://github.com/rh-hideout/pokeemerald-expansion/tree/36d10277063731f3d5ff0d8781093a64d814be4f/graphics/pokemon). Para regenerar el archivo incluido, ejecuta `python3 android/tools/prepare-emerald.py DIRECTORIO_EXPANSION android/moemon/emerald-sprites.zip`. El exportador conserva la transparencia del índice cero, reutiliza las paletas compartidas declaradas para Unown, Minior, Arceus y Silvally, y toma la pose inicial para las animaciones procedurales. Las formas que carecen de recursos identificables pasan al siguiente estilo disponible.

### Activaciones de Moemon y Emerald

En **Animaciones → Efectos de combate**, el interruptor **Animaciones de mecánicas de Moemon y Emerald** controla la presentación de Mega, Dinamax/Gigamax, Tera y movimientos Z. La selección usa el sprite del Pokémon al confirmar la activación. Incluye Moemon Beta y Emerald en modo Placeholder. Cada cambio de forma y tamaño sigue usando el estado y el resolver del combate.

La puesta en escena se inspira en [los efectos de RHH / Pokéemerald Expansion](https://github.com/rh-hideout/pokeemerald-expansion/blob/01abcebe1054d2846f0d2af2d1b18cd1697ab964/data/battle_anim_scripts.s) y en [el orden de sus scripts de combate](https://github.com/rh-hideout/pokeemerald-expansion/blob/01abcebe1054d2846f0d2af2d1b18cd1697ab964/data/battle_scripts_1.s). Okayu dibuja sus propias partículas, destellos e insignias con CSS y SVG, y sintetiza sus cuatro pistas de activación con `android/tools/generate-activation-audio.py`. Los tiempos están adaptados al cliente web. Los permisos sobre los sprites y muestras de GBA de esas secuencias no se pudieron confirmar, por lo que la presentación usa exclusivamente estos efectos originales.
