# Procedencia y componentes externos

- **Pokémon Showdown Pro 1.2.0**, Ryukotsuki y colaboradores: https://github.com/Ryukotsuki/PokemonShowdownPro — AGPL-3.0-or-later. Los módulos contienen adaptaciones de sus archivos; `LICENSE` conserva el texto de la licencia. La aplicación y su runtime no se incluyen en este repositorio.
- **Pokémon Showdown client**, Smogon y colaboradores: https://github.com/smogon/pokemon-showdown-client — AGPL-3.0. Se usa el cliente que entrega Pro; este repositorio no incorpora una distribución propia del cliente.
- **Showdex 1.4.2**, Keith Choison y colaboradores: https://github.com/doshidak/showdex/tree/165abdb05ad08c5b286f71e21cc1907852efd76f — AGPL-3.0. Las transformaciones locales están en los módulos de tema e idiomas. El gestor compila a partir del archivo de código fuente entregado con Pro y conserva sus recursos/avisos en la instalación. El calculador compilado no se añade a Git; el APK Android de prueba incorpora la build standalone y conserva sus avisos.
- **Showdown+ 1.4**, Nathan Michael / JxstMichie: https://github.com/JxstMichie/PokemonShowdownPlus (XPI oficial v1.4: https://github.com/JxstMichie/PokemonShowdownPlus/releases/tag/v1.4) y https://addons.mozilla.org/firefox/addon/pokemon-showdown-plus/. Mozilla identifica su licencia como **Partial PolyForm Non-Commercial License**, con términos propios: https://addons.mozilla.org/firefox/addon/pokemon-showdown-plus/license/. La licencia AGPL del gestor no concede derechos sobre ese componente. El repositorio entrega el adaptador para Electron y deltas de compatibilidad; el usuario importa el paquete oficial localmente. Git no incluye el XPI, renders, sprites, sonidos ni fondos del complemento. El APK Android de prueba importa esos recursos localmente y los atribuye en su aviso de fans, sin presentar la atribución como un permiso adicional.
- **Electron, Node.js, pnpm y extensiones incluidas con Pro** conservan las licencias y avisos de la distribución original. El gestor no los redistribuye.

Este proyecto es independiente y no es una publicación oficial de Pokémon Showdown, Showdex, Showdown+, Nintendo, Game Freak ni The Pokémon Company.

## Identidad Okayu

El logo de onigiri morado fue proporcionado por el mantenedor para integrarlo en el paquete. Se conserva su PNG sin alterar. No es un recurso extraído de Showdown ni de Showdown+; la licencia del código no cambia los derechos que correspondan a esa imagen.


## Sprites de los controles

Los cuatro PNG de `modules/{battle-messages,showdown-plus}/files/app/assets/icons/controls/` proceden del repositorio [PokéAPI/sprites](https://github.com/PokeAPI/sprites) y se conservan sin modificar. Pokémon y sus imágenes pertenecen a sus respectivos titulares (Nintendo, Game Freak y The Pokémon Company); la licencia del código del gestor no concede derechos sobre esas imágenes. Se utilizan únicamente como iconos identificadores de Pokémon en este proyecto independiente.

- [Solrock, icono de generación VII](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-vii/icons/338.png) — SHA-256 `52877bd782ee0e53aea4666668600cbbb371cfe4ea36a98e445608dbd44d44a9`.
- [Lunatone, icono de generación VII](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-vii/icons/337.png) — SHA-256 `fedcea6c95b5866f08d2db569450139a460e98ae3250f99574b1ab2963aed4fb`.
- [Unown normal](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/201.png) — SHA-256 `f75c23d3c7717c325083edc902470d4007d8e491647320b75f9fdfc8d1f446ad`.
- [Unown shiny](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/201.png) — SHA-256 `42608a88b9f55f801a5a7d43e273171cc0c2e3b1ecb45d8e182eb6274f8b1d24`.

## Port Android experimental

El directorio `android/` publica adaptadores propios y deltas aplicados durante el empaquetado; no incorpora el cliente generado, Showdex compilado ni el paquete Showdown+.

- AndroidX WebKit: Android Open Source Project, Apache-2.0; dependencia declarada en Gradle y resuelta por el entorno de compilación.
- Gradle Wrapper: Gradle, Inc., Apache-2.0; se incluye el wrapper de Gradle 8.11.1. El ZIP de distribución se valida por SHA-256 y no se almacena en el repositorio.
- Fondos Showdown+: `battle-stadium.png`, `final-stadium.png` y `new-save.png`, importados localmente del complemento. Su procedencia y SHA-256 están en `android/backgrounds.lock.json`. El archivo upstream [LICENSE](https://github.com/JxstMichie/PokemonShowdownPlus/blob/main/LICENSE) excluye imágenes y renders de la licencia del código; publicar este adaptador no concede permisos sobre esos recursos. El APK de prueba conserva sus avisos y atribuciones, sin presentar estos créditos como permiso de los titulares.
- Los temas Okayu, Raora, Ceci, Gura, Bae y Amelia son paletas originales inspiradas en personajes, sin incorporar ilustraciones de ellos ni implicar afiliación.

## Combate offline de Android

- [`@pkmn/sim` y `@pkmn/randoms`](https://github.com/pkmn/ps), pkmn y colaboradores, MIT. Incluyen extracciones de componentes MIT de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown).
- [`@smogon/calc`](https://github.com/smogon/damage-calc), Honko, Austin, Kris y colaboradores, MIT.
- El catálogo inicial acredita a [Scotts-Thoughts y colaboradores de Pokémon Data](https://github.com/Scotts-Thoughts/pokemon-data). Los registros enlazan a la revisión y al archivo de procedencia. Las marcas de la interfaz identifican valores inferidos y variantes adaptadas.
- Hojas de [iconos de objetos](https://play.pokemonshowdown.com/sprites/itemicons-sheet.png) y [Pokémon](https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png) del cliente Pokémon Showdown. Se empaquetan como recursos gráficos de referencia para el modo sin conexión y se conservan sus atribuciones.
- Los PNG de categoría del menú de movimientos se conservan tal como los sirve Pokémon Showdown. [Físico](https://play.pokemonshowdown.com/sprites/categories/Physical.png) · [Especial](https://play.pokemonshowdown.com/sprites/categories/Special.png) · [Estado](https://play.pokemonshowdown.com/sprites/categories/Status.png)
- Los nombres de rivales genéricos de la IA son nombres artísticos públicos de talentos de hololive y se usan como referencia de fans. El catálogo se consultó el 29 de noviembre de 2026 y se completó con integrantes históricos de Japón y China. [Catálogo oficial](https://hololive.hololivepro.com/en/talents/) · [Mel](https://cover-corp.com/en/news/detail/20240116) · [Rushia](https://cover-corp.com/en/news/detail/20220224b) · [Aloe](https://prtimes.jp/main/html/rd/p/000000267.000030268.html) · [Cronología de debuts](https://kanata.enged.jp/en/debuts) · [Segunda generación de hololive China](https://cover-corp.com/news/detail/20200306) · [Cierre de hololive China](https://www.4gamers.com.tw/news/detail/45593/cover-dismiss-hololive-cn-group-members-update)
- Los iconos de las mecánicas de combate proceden de [Cobblemon](https://github.com/Cobblemon-Global/Cobblemon/tree/75bb1a6c2fe92ef54951fb68d16d21f290a9ee88/common/src/main/resources/assets/cobblemon/textures/gui/battle). Las cuatro hojas `battle_gimmick_*.png` se distribuyen sin modificar junto a la [licencia MPL 2.0 del proyecto](https://github.com/Cobblemon-Global/Cobblemon/blob/75bb1a6c2fe92ef54951fb68d16d21f290a9ee88/LICENSE).

- El paquete opcional de sprites Moemon utiliza las hojas aportadas por el mantenedor y los diseños de sus artistas respectivos. Los diseños de Moemon Unleashed incluidos para Enamorus Avatar, Orbeetle y Orbeetle Gigamax también proceden de archivos aportados por el mantenedor. El script de empaquetado recorta los fotogramas y prepara el paquete local. Los ZIP Linux y Windows incluyen la misma colección Moemon que Android 0.3.3. La licencia del código de Okayu no se aplica a estas ilustraciones.

En Android, la puesta en escena de las activaciones de Mega, Dinamax/Gigamax, Tera y Z para Moemon y Emerald toma como referencia los [scripts de efectos](https://github.com/rh-hideout/pokeemerald-expansion/blob/01abcebe1054d2846f0d2af2d1b18cd1697ab964/data/battle_anim_scripts.s) y [de combate](https://github.com/rh-hideout/pokeemerald-expansion/blob/01abcebe1054d2846f0d2af2d1b18cd1697ab964/data/battle_scripts_1.s) de RHH / Pokéemerald Expansion y sus colaboradores. Los gráficos procedurales y los sonidos sintetizados de estas activaciones se crearon para Okayu.

El simulador empaquetado en Android incluye código MIT de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown/tree/0e0041bb5ae5813806ed5514409aaa0a6232b0b4), por Guangcong Luo y colaboradores. Su licencia completa se empaqueta como `okayu/offline/showdown-LICENSE.txt`.
