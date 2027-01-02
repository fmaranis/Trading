# NAV219 — desfase de negociación entre ocho fondos indexados

Datos documentales, sin cotizaciones ni órdenes. [Calendario de Vanguard Investment Series plc 2027](https://fund-docs.vanguard.com/holiday-calendar-vanguard-investment-series-plc-irish-funds.pdf), edición 17/12/2026, PDF SHA256 `5668d956c85653744629f8cc510d9867dfa9d0d9422d49ecfc3156c3d27a87b8`, página 3. Se contrastan las marcas por dos métodos (texto con columnas y coordenadas PDF). Se conservan el código, ocho ISIN y cortes de NAV218 (folleto 29/07/2026). El día hábil del folleto excluye fines de semana y cierres LSE por Año Nuevo, Viernes Santo y Navidad: 01/01, 26/03, 27/12 según [calendario LSE](https://www.londonstockexchange.com/en/resources/markets-products/business-days). No se sustituyen los festivos específicos del fondo por festivos globales. CET/CEST se interpreta como hora local Madrid consistente con el corte irlandés en las fechas ensayadas. En el empate de hora se usa estrictamente anterior, no se presume aceptación al segundo exacto.

| Índice | Festivos específicos marcados en 2027 (no incluye fines de semana) | Corte gestora |
|---|---:|---|
| Global |12| 12h D |
| USA 500 |17| 15h D |
| Europa |7| 12h D |
| Eurozona |8| 12h D |
| Japón |20| 17h anterior |
| Emergentes |13| 17h anterior |
| ESG desarrollado |18| 17h anterior |
| ESG emergentes |12| 17h anterior |

Se evalúan 22 fechas predefinidas y 8 horas sintéticas, 176 instantes ×8 fondos. No se asigna automáticamente una fecha después de 2027. Para T−1 el folleto usa el día hábil previo, y la nota del calendario indica que debe estar abierto. Si el día hábil previo está marcado como festivo del fondo, no consta que el administrador acepte esa orden; se ofrecen dos escenarios de calendario y se señala el supuesto. En 182 de 1408 comparaciones de fondo e instante, excluir ese día anterior genera etiqueta distinta o no disponible. Las etiquetas son límites documentales de negociación **independientes** para solicitud hipotética, no fecha real de contratación ni una secuencia válida de traspaso. No se asume disponibilidad de efectivo ni aceptación simultánea.

Ejemplos: el 08/01/2027 a 16:59 Madrid, Global podría tener etiqueta mínima 11/01, Japón 12/01 (13/01 si se excluye el corte en festivo del fondo); 25/03 a 16:59, USA 29/03, Global 30/03, los T−1 con corte previo incierto 30/03 o 31/03. El 02/07 a 16:59, Global/USA 06/07, Japón 05/07 y ESG desarrollado 06/07 o 07/07. En 9856 pares ordenados de dos fondos para el mismo instante, 5836 comparten etiqueta teórica, 1786 destino posterior, 1786 anterior, 448 no acotados por año. Una fecha anterior del destino no habilita comprar antes de disponer del dinero.

10.337 controles, doble extracción de fechas y repetición exacta del resultado completo SHA `73471ed96793d514910ab00ce23d9a98c15636fe0e5366e210ee778a2fc64e8b`. El resumen JSON incluye calendarios, ejemplos y recuentos; el resultado completo se preserva en evidencia. No prueba condiciones de cuenta, fecha de liquidación, costes, fiscalidad, ni ventaja de inversión. El calendario puede revisarse: observar etiqueta, revisión y aceptación real antes de cualquier modelo aplicable. Mantener el motor sin cambios y no activar estrategia.
