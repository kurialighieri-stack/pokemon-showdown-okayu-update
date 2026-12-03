# Combate offline de Okayu para Android

En Inicio, abre **Combate offline**. Puedes enfrentar dos equipos guardados, generar uno o los dos equipos, jugar contra entrenadores del catálogo o iniciar una racha en la Torre. La primera matriz de equipos guardados y aleatorios cubre individual y dobles de Gen 9. Los entrenadores usan el motor de la generación indicada en la configuración. Si el equipo guardado incluye datos incompatibles con esa generación, el motor muestra los errores antes de abrir el combate.

## Empaquetado

Desde la raíz del repositorio, ejecuta `npm --prefix offline ci --ignore-scripts`, `npm --prefix offline run check` y `npm --prefix offline test`. Las pruebas requieren Node 22.7 o posterior con la opción de transformación de TypeScript. Ejecuta después el empaquetado habitual de Android. `prepare-client.py` compila el cliente y el worker con esbuild e incluye sus archivos y avisos en el manifiesto SHA-256 de Android. El APK ejecuta JavaScript en WebView y no instala Node.js, Python ni un servidor HTTP.

`npm --prefix offline run build` genera por separado los recursos web bajo `offline/dist`. Es la base compartida para un futuro adaptador de escritorio. Esta entrega no modifica el gestor ni los lanzadores de Windows y Linux.

## Protocolo, persistencia y privacidad

El worker empaqueta el simulador, el validador y los generadores de equipos de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown/tree/0e0041bb5ae5813806ed5514409aaa0a6232b0b4). La compilación verifica el SHA-256 de esa revisión y guarda la fuente en `android/build/data-cache/showdown`. La app usa los archivos incluidos en el APK. La vista crea una sala Showdown por partida y añade el identificador de solicitud a cada elección enviada al worker. Las otras salas conservan la conexión oficial. La IA recibe sus propias solicitudes y la vista pública del registro. Utiliza `@smogon/calc` para aproximar el daño. Difícil considera la respuesta a corto plazo y Experto incorpora el posible ataque siguiente. Los cálculos se detienen al agotar el presupuesto. La validación definitiva de cada jugada la realiza el simulador.

Android usa el Teambuilder existente como origen de equipos. El historial y la racha emplean la clave independiente `okayu.offline.v1`. Cada resultado se registra por identificador de sala. La Torre guarda un equipo al comenzar la racha, conserva ese equipo hasta el final y sube una dificultad cada tres victorias.

## Recursos

La instalación incluye fondos y efectos del cliente ya empaquetados. Las hojas locales cubren los iconos de Pokémon y objetos. Cuando hay internet, Android carga los sprites Showdown+ al aparecer un Pokémon en un combate local, a través de la misma caché del modo online. También se pueden preparar de antemano los sprites de equipos existentes desde Recursos. El combate offline reutiliza los sprites disponibles y usa las fichas con icono de especie y color de tipo cuando falta el sprite grande. **Combate offline → Recursos** permite instalar o quitar un paquete visual local. El paquete es un archivo JSON con `schema: 1`, `title`, `version` y una lista `files`. Cada entrada tiene `path`, `mime`, `data` en Base64 y `sha256` hexadecimal. Se comprueban todos los archivos antes de reemplazar la versión instalada.

| Clave | Formatos |
| --- | --- |
| `front/manaphy`, `back/manaphy` | PNG, GIF, WebP |
| `front-shiny/toxapex`, `back-shiny/toxapex` | PNG, GIF, WebP |
| `audio/cries/manaphy.mp3` | MP3 |

Utiliza archivos que puedas redistribuir. Los hashes verifican la integridad de los bytes. Los paquetes se conservan en IndexedDB y se cargan desde el dispositivo. La importación es local. Con internet, el combate reproduce la música de Showdown. Sin conexión, utiliza el bucle original de Okayu incluido en Android.

## Catálogo

El catálogo inicial extrae composiciones y apariciones de [Scotts-Thoughts/pokemon-data](https://github.com/Scotts-Thoughts/pokemon-data) con el permiso comunicado por el mantenedor y atribución al proyecto. Cada entrada incluye la revisión, el identificador de origen y los campos que el simulador completa. Incluye una selección de Kanto, Hoenn y Sinnoh. `node offline/catalog.mjs` reproduce el subconjunto fijado desde la raíz del repositorio.

Las variantes normalizadas cambian el nivel. Las competitivas ajustan entrenamiento y se incluyen cuando pasan el validador de obtención. El catálogo omite los equipos creados para torneos de autores de terceros. Para ampliar o contrastar el catálogo se revisaron [Pokémon Trainer Tournament Simulator](https://github.com/cRz-Shadows/Pokemon_Trainer_Tournament_Simulator), [Nuzlocke Tracker](https://github.com/domtronn/nuzlocke.data) y [PokéSlate](https://github.com/DrewTico/pokeslate-project). El APK no incorpora sus bases de datos ni retratos.

El modelo de doble motor en navegador de [Rollmon](https://github.com/ziangit/Rollmon) y las heurísticas de [poke-env](https://github.com/hsahovic/poke-env) se consultaron como referencias. [poke-engine](https://github.com/pmariglia/poke-engine) se documenta como alternativa para búsqueda en individual. La versión actual mantiene la IA en TypeScript para compartir la misma política entre individual y dobles.


## Reglamentos

En **Combate offline → Combate personalizado → Reglamento**, elige el tipo de combate y un formato. El selector agrupa los reglamentos por familia y permite buscar por nombre o filtrar por generación. El catálogo se genera al compilar desde los datos fijados del simulador. Incluye los formatos de dos jugadores disponibles, con reglamentos de Smogon de las generaciones 1 a 9, National Dex, VGC y formatos alternativos. En **Combate aleatorio** aparecen los formatos cuyo generador se comprobó durante la compilación. Al seleccionar uno, el simulador elige ambos equipos. La Torre y los desafíos conservan sus propias reglas.

**Sin restricciones** admite especies y formas de la Pokédex Nacional, incluidos legendarios y singulares, y permite Megaevolución, movimientos Z, Dinamax y Teracristalización en la misma partida. Conserva seis Pokémon por equipo, cuatro movimientos por Pokémon, el máximo de nivel 100 y los requisitos de objeto y especie de cada mecánica. El modo conserva la resolución de Gen 9 y habilita el Dinamax para esa partida local. Los reglamentos competitivos usan el validador y las cláusulas del formato original.

### Catálogo de validación

**Equipos → Validar** incluye todas las entradas de [la configuración oficial de Pokémon Showdown fijada para este catálogo](https://github.com/smogon/pokemon-showdown/blob/362d3972f02ecc7a1cf69de7d4415e37754202df/config/formats.ts) y los formatos adicionales del simulador local. El selector separa los formatos de consulta de los que admiten validar equipos guardados. Los reglamentos aleatorios generan los equipos y aparecen para consulta. La validación aplica la revisión del simulador incluida en la app.

Para actualizar el catálogo, guarda el archivo upstream `config/formats.ts` de la revisión elegida y ejecuta `node offline/smogon-catalog.mjs RUTA_AL_ARCHIVO SHA_DEL_COMMIT`. La compilación cruza el índice con el simulador fijado en el proyecto.

El catálogo de validación abarca todos los reglamentos públicos de esa revisión que admiten equipos guardados. La interfaz de combate local admite individuales y dobles. El editor de Champions usa 32 puntos por estadística y 66 en total, con las estadísticas finales y los PP propios del formato.
