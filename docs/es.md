# Swisscom Internet-Box

Siga su **Internet-Box de Swisscom** en Gladys Assistant: quién está en casa, el estado de Internet
y de la línea, las velocidades de sincronización, los dispositivos conectados y un aviso cuando un
dispositivo nunca visto se une a su red. Todo se queda en su red local: la integración lee los
servicios web del router, como su interfaz web, sin ninguna nube. Solo lee: nunca se modifica nada
en el router.

Desarrollada sin el hardware: sus comentarios son bienvenidos, en
[las issues del proyecto](https://github.com/guim31/gladys-swisscom/issues). Esta integración no
está afiliada a Swisscom.

## Presentación

- **Presencia**: cada dispositivo que elija (un teléfono, un portátil, un NAS por cable) se
  convierte en un sensor de presencia, presente mientras la Internet-Box lo ve conectado, por Wi-Fi
  o por cable.
- **Línea**: Internet conectado, línea activa, las velocidades de sincronización de la línea (VDSL,
  G.fast o fibra, cuando el router las da), desde cuándo está encendido el router, el firmware.
- **Nuevos dispositivos**: un disparador de escena cuando el router muestra un dispositivo que no
  conocía.
- **Escenas**: ha llegado o se ha ido un dispositivo seguido, un nuevo dispositivo, Internet cortado
  y restablecido; una acción que lee el router de inmediato.
- **Widgets**: la Internet-Box y los dispositivos en casa.

## Requisitos

- Una **Internet-Box de Swisscom** (Internet-Box 2, 3, 4, 5, standard, plus, ultra) con su
  interfaz web local.
- La **contraseña** de la interfaz web (usuario `admin`), impresa en la etiqueta del router si no
  la ha cambiado. Sin ella, solo se leen el estado de Internet, de la línea y las velocidades.
- Gladys Assistant 5.3 o posterior, en la misma red local que el router.

## Configuración

- **Dirección de la Internet-Box**: `192.168.1.1` (por defecto) o la dirección de su router, por
  ejemplo `internetbox.home`, con `:puerto` si hace falta. Se prueba primero HTTPS (los firmwares
  recientes solo sirven la interfaz web por HTTPS, con un certificado que no puede corresponder a
  una dirección local: se acepta) y luego HTTP (firmwares antiguos). Escriba `https://` o `http://`
  para imponer uno.
- **Contraseña del router**: la contraseña de la interfaz web. Necesaria para la presencia, los
  dispositivos conectados y los nuevos dispositivos. Solo sirve para leer.
- **Intervalo de actualización**: de 30 segundos a 5 minutos (1 minuto por defecto).
- **Retardo de salida (minutos)**: un dispositivo que ya no se ve solo cuenta como ausente tras
  este retardo (5 minutos por defecto, de 0 a 60).
- **Idioma de los nombres**: idioma de los nombres de dispositivos y funciones (francés por
  defecto), fijados cuando se añade un dispositivo a Gladys.

## Dispositivos

Abra la pestaña **Descubrir** de la integración: primero la Internet-Box, luego los dispositivos que
conoce, los seguidos primero, luego los que tienen nombre, luego los vistos más recientemente (250
como máximo).

### La Internet-Box

Con el nombre de su modelo («Internet-Box 4»), con las funciones que expone el router:

| Función                         | Significado                                             |
| ------------------------------- | ------------------------------------------------------- |
| Internet conectado              | 1 mientras el router está en línea                      |
| Línea activa                    | 1 mientras la línea (DSL, fibra, Ethernet) está activa  |
| Velocidad de bajada de la línea | velocidad de sincronización de bajada, en Mbit/s        |
| Velocidad de subida de la línea | velocidad de sincronización de subida, en Mbit/s        |
| Router encendido desde hace     | horas desde el arranque del router                      |
| Dispositivos conectados         | dispositivos conectados al router (requiere contraseña) |
| Versión del firmware            | la versión de software del router                       |

Las velocidades existen en una línea VDSL o G.fast y en fibra, cuando el router las da; en una WAN
Ethernet no existen. Nada se puede controlar.

### Dispositivos de la red (presencia)

Cada dispositivo añadido recibe una función, **Presencia**: 1 mientras la Internet-Box lo ve
conectado, 0 cuando no se ha visto durante el retardo de salida. Un teléfono en reposo deja el
Wi-Fi unos minutos: mantenga un retardo de unos minutos. Cuando no se puede leer el router, las
presencias no cambian.

## Widgets

- **Internet-Box**: velocidades de bajada y subida, dispositivos conectados, el estado de Internet
  y de la línea, el tiempo desde el arranque del router y el firmware. Ajustes: Mostrar las
  velocidades de la línea, Mostrar los dispositivos conectados, Mostrar estado de la línea, tiempo
  y firmware.
- **Dispositivos en casa**: los dispositivos seguidos con el nombre que les dio en Gladys, los
  presentes primero, y desde cuándo se fue uno ausente. Ajuste: todos los dispositivos seguidos o
  solo los presentes.

## Disparadores de escena

- **Ha llegado un dispositivo seguido**: uno de los dispositivos añadidos a Gladys vuelve a estar
  conectado. Variables: dispositivo, nombre del dispositivo, dirección MAC, dirección IP.
- **Se ha ido un dispositivo seguido**: uno de los dispositivos añadidos a Gladys no se ha visto
  durante el retardo de salida. Las mismas variables.
- **Un nuevo dispositivo se ha unido a la red**: el router muestra un dispositivo que no conocía
  desde el inicio de la integración (una visita, un dispositivo desconocido). Variables: nombre del
  dispositivo, dirección MAC, dirección IP. El router guarda mucho tiempo los dispositivos vistos:
  un dispositivo conocido que vuelve no es nuevo.
- **Internet cortado**: la Internet-Box pierde su conexión a Internet.
- **Internet restablecido**: la Internet-Box vuelve a estar en línea. Variable: duración del corte
  (minutos).

Ningún evento en la primera lectura tras un arranque, solo en un cambio.

## Acciones de escena

- **Leer la Internet-Box ahora**: lee el router de inmediato y pasa tres valores a los siguientes
  pasos de la escena: Internet conectado (sí o no), Dispositivos conectados, Dispositivos seguidos
  presentes. Un router que no responde aparece en rojo.

## Acciones de configuración

- **Probar la conexión**: vuelve a leer la Internet-Box (e inicia sesión con la contraseña) y
  muestra el modelo, el firmware, Internet, la línea y el número de dispositivos. Un fallo aparece
  en rojo con su motivo.

## Ejemplos de escenas

- «Cuando **Se ha ido un dispositivo seguido** y no hay nadie, apagar las luces.»
- «Cuando **Un nuevo dispositivo se ha unido a la red**, enviarme su nombre y su dirección MAC.»
- «Cuando **Internet cortado**, encender una lámpara en rojo; cuando **Internet restablecido**,
  enviarme la duración del corte.»

## Uso de la red

La integración habla con el router en `/ws`, como su interfaz web. En cada lectura pide la
información del router y el estado de la conexión a Internet (públicos), luego, con la contraseña,
la lista de dispositivos en una sesión que queda abierta entre lecturas (el router la cierra tras
diez minutos de inactividad y la integración vuelve a iniciar sesión), y luego las velocidades de la
línea. Cinco peticiones pequeñas como máximo. Tras una contraseña rechazada, espera una hora antes
de reintentar: cinco contraseñas erróneas seguidas hacen que el router bloquee los accesos un
tiempo. Nada sale a Internet.

## Solución de problemas

- **La Internet-Box no responde en esta dirección**: compruebe la dirección (`192.168.1.1` por
  defecto). Si impuso `http://`, pruebe sin él: los firmwares recientes solo responden por HTTPS.
- **No hay interfaz web de Internet-Box en esta dirección**: otro dispositivo responde en ella.
- **Contraseña rechazada por la Internet-Box**: compruébela en la interfaz web. Tras un rechazo, la
  integración espera una hora antes de reintentar; guardar la configuración o «Probar la conexión»
  reintenta de inmediato.
- **Demasiadas contraseñas erróneas**: el router bloquea los accesos un tiempo; la integración
  espera una hora (o el retardo que anuncia el router, si es mayor), no envía nada mientras tanto,
  ni siquiera con «Probar la conexión», y luego reintenta; corrija antes la contraseña.

`LOG_LEVEL=debug` muestra cada lectura en los registros de la integración; nunca la contraseña.

## Límites

- Desarrollada y probada sin el hardware, contra una simulación del router construida a partir de
  las respuestas publicadas por proyectos abiertos (citados en el README): por confirmar en un
  router real.
- Las velocidades de la línea dependen del modelo y del firmware; algunos routers pueden no darlas.
- La presencia sigue la lista de dispositivos del router: un teléfono con una dirección MAC
  aleatoria por red aparece con esa dirección.
- La integración solo lee: sin interruptor Wi-Fi, sin reinicio, sin teléfono.
