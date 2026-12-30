# NAV173 · Calendarios distintos y solapamiento de ejecución

Caso sintético: 310 sesiones nominales, dos activos con observaciones ausentes alternadas en cuatro fechas, 1.000 EUR iniciales, 0 o 5 % TAE fija, cuatro frecuencias, motor y mantener, inicio desde efectivo o cartera con 400+400 EUR y 200 EUR líquidos. No son datos de mercado ni previsión.

El trabajador real completa 31 de 32 escenarios y verifica identidad del recibo, primera fecha de valoración, ninguna ejecución anterior al inicio y reconciliación final. En el caso diario/motor/5 %/efectivo, decisión de 28-10-2020, ejecución pendiente 30-10 y nueva revisión 29-10 se solapan: el guard existente detiene el tramo sin publicar resultado. No es una anomalía que deba silenciarse. La frecuencia semanal sí completa esta muestra, pero cambia el ejercicio; puede fallar en otros calendarios. El mensaje de error explica esta alternativa sin cambiar el motor, sin anticipar fondos o operaciones y sin reintentar de oficio.

Reproducir: `npx --no-install tsx tests/replayMixedCalendarNav173.unit.ts`.
