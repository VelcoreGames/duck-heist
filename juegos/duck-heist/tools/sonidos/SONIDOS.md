# Los sonidos de Duck Heist

Todo lo que se oye sale de dos cintas, `src/sonido/cinta/efectos.mp3` y `src/sonido/cinta/banda.mp3`. Cada una trae su mapa (`.json`) con el segundo en que empieza cada sonido. Se fabrican aquí; el juego no graba ni baja nada más.

- **efectos**: 256 sonidos. Síntesis propia (`hechos.py`) mezclada con grabaciones libres (`efectos.py`).
- **banda**: 117 notas y golpes de 23 instrumentos y 34 percusiones. Con ellas el juego toca en vivo las 27 canciones de `src/sonido/canciones.ts`.

## Volver a hacerlas

```bash
apt-get install ffmpeg fluidsynth fluid-soundfont-gm
python3 -m venv venv && venv/bin/pip install numpy scipy
python3 baja.py grabaciones
venv/bin/python efectos.py grabaciones
venv/bin/python banda.py
```

## Permisos

| Qué | De quién | Permiso |
| --- | --- | --- |
| Composición de las 27 canciones | Velcore Games | Propia |
| Instrumentos de la banda (Fluid R3 GM) | Frank Wen | MIT: pide conservar su aviso, que va en `public/duck-heist-sonidos.txt` |
| 100 CC0 metal and wood SFX, 80 CC0 RPG SFX, 100 CC0 SFX, 100 CC0 SFX #2, 25 CC0 bang/firework SFX, 75 CC0 breaking/falling/hit SFX, 80 CC0 creature SFX | rubberduck, OpenGameArt | CC0 |
| 50 RPG sound effects | Kenney, OpenGameArt | CC0 |
| 7 eating crunches | StarNinjas, OpenGameArt | CC0 |
| Crunch sounds (burnt toast) | cogitollc, OpenGameArt | CC0 |
| Crow | fvcalderan, OpenGameArt | CC0 |

`usadas.txt` lleva la lista exacta de las 185 grabaciones que se usan.

## Revisar

Con el servidor de desarrollo prendido, `/duck-heist?auditoria=1&sonido=1` y `/duck-heist-movil?auditoria=1&sonido=1` corren `src/sonido/revision.ts` y dejan el resultado en `window.duckHeistSonido`.
