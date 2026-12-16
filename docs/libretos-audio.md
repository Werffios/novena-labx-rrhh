# Libretos de audio — borrador para revisar

Son 21 archivos `.mp3` que van en `public/audio/`, con **exactamente** estos nombres (minúsculas, sin tildes). La app detecta los audios al compilar: después de copiarlos hay que volver a construir (`npm run build` o la imagen de Docker). Si falta alguno, ese momento simplemente queda en silencio.

Los textos de voz son una **propuesta**: ajústenlos a su gusto. Ninguno dice nombres de personas, porque son los mismos para todos.

> Pronunciación: escribí «Lab Equis» y «Recursos Humanos» para que la voz no deletree «LabX» ni «RRHH».

---

## 1. Voz (13 archivos) — ElevenLabs, texto a voz

> Los textos que se envían de verdad están en [`scripts/voces.json`](../scripts/voces.json), con las etiquetas de dirección de Eleven v4 (`[calm, reverent]`, etc.). Se generan con `powershell -ExecutionPolicy Bypass -File .\scripts\generar-voces.ps1`. La tabla de abajo es solo la referencia de cuándo suena cada uno.

Una sola voz para todo: cálida, pausada, en español latinoamericano (idealmente colombiano). Velocidad un poco más lenta de lo normal: en una sala con eco se entiende mejor.

| Archivo | Cuándo suena | Texto |
|---|---|---|
| `intro.mp3` | Al salir de la portada. La escena **pasa sola cuando el audio termina** (15–20 s) | Hola a todos. Bienvenidos al tercer día de la Novena de Aguinaldos, de Lab Equis y Recursos Humanos. Hoy vamos a rezar juntos, a cantar y a jugar un rato. Acomódense, que ya vamos a empezar. |
| `elegido.mp3` | Justo antes de que caiga la estampita con el nombre del lector (2 s) | Y quien leerá es… |
| `parte-1.mp3` | Al abrir la parte 1 de la novena | Empezamos con la oración para todos los días. |
| `parte-2.mp3` | Parte 2 | Ahora, la consideración para el día tercero. |
| `parte-3.mp3` | Parte 3 | Sigue la oración a la Santísima Virgen. |
| `parte-4.mp3` | Parte 4 | Ahora, la oración a San José. |
| `parte-5.mp3` | Parte 5 | Llegan los gozos. Quien lee dice las estrofas, y todos respondemos el coro. |
| `parte-6.mp3` | Parte 6 | Vamos con la oración al Niño Jesús. |
| `parte-7.mp3` | Parte 7 | Y para terminar la novena, cantemos todos un villancico. |
| `juego-aguinaldos.mp3` | Al entrar a la ruleta de aguinaldos | Llegó la hora de los aguinaldos. La ruleta escoge a dos personas y el juego que les toca. Ojo, que el aguinaldo vale hasta el veinticuatro. |
| `juego-villancicos.mp3` | Al entrar a «Adivina el villancico» | Adivina el villancico. En la tarjeta van a ver unos emojis. El primero que diga cuál villancico es, se gana el punto. |
| `juego-trivia.mp3` | Al entrar a la trivia | Ahora, la trivia navideña. Una pregunta, cuatro opciones y veinte segundos para pensar. |
| `despedida.mp3` | En los créditos, después de la foto | Gracias por acompañarnos en este tercer día de la novena. De parte de Lab Equis y Recursos Humanos, feliz Navidad para ustedes y para sus familias. |

Cosas para decidir al revisar:
- Si el evento es en la mañana o en la tarde no importa: el texto no dice «buenos días» ni «buenas tardes».
- `juego-trivia` dice «veinte segundos» porque así está configurada la trivia. El villancico tiene treinta, pero ese texto no dice el tiempo.

---

## 2. Efectos (7 archivos) — ElevenLabs, efectos de sonido

Las indicaciones están en inglés porque el generador de efectos responde mejor así. Después de generar, recorten el silencio del principio: estos efectos tienen que sonar en el instante.

| Archivo | Cuándo suena | Duración | Indicación para ElevenLabs |
|---|---|---|---|
| `tic.mp3` | Cada vez que un segmento pasa por la manito de la ruleta (muchas veces seguidas) | Lo más corto posible (0.5 s, recortado a ~0.1 s) | single short dry wooden click, like a roulette wheel peg, no reverb |
| `redoble.mp3` | Durante todo el giro; se corta cuando la ruleta para | 7 s (el giro dura 5.6 s y no se repite) | steady snare drum roll, constant intensity, no cymbal crash at the end |
| `campanitas.mp3` | Cuando sale un nombre, al revelar una respuesta y al final de la cuenta de la foto | 2 s | small hand bells ringing briefly, bright and festive, indoor |
| `aplausos.mp3` | Cuando sale la boleta de aguinaldo | 3 s | warm applause from a small group of about twenty people in an office room |
| `acierto.mp3` | Al darle el punto a alguien | 1 s | short bright two-note marimba chime, correct answer |
| `error.mp3` | Cuando el temporizador llega a cero | 1 s | soft descending two-note marimba, gentle, not harsh |
| `reloj.mp3` | Cada segundo en los últimos 5 del temporizador y de la cuenta de la foto | 0.5 s | single crisp mechanical clock tick |

---

## 3. Música (1 archivo) — ElevenLabs Music

| Archivo | Cuándo suena | Duración | Indicación |
|---|---|---|---|
| `musica-fondo.mp3` | Toda la sesión, en bucle. Baja al 20 % cuando habla la voz | 2–3 min | instrumental Colombian Christmas music, warm and gentle, tiple and acoustic guitar, soft maracas and guacharaca, relaxed bambuco feel, no vocals, seamless loop |

Que no sea una canción conocida: así no hay problemas de derechos. Revisen que el final empalme con el principio sin un corte brusco.

---

## 4. Antes de entregar los archivos

- Formato mp3, 44.1 kHz; para la voz basta con 128 kbps.
- Volumen parejo, alrededor de −16 LUFS. Si queda instalado `ffmpeg`, se puede normalizar todo con un comando.
- Revisen el plan de ElevenLabs: el plan gratuito no permite uso comercial y pide atribución. Para un evento de la empresa conviene un plan pago.
