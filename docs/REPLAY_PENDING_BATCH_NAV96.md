# NAV96 – dos relojes causales, decisión de política pendiente
Investigación sintética reproducible, no estrategia productiva. Conserva las dos guardas NAV95 en el motor y no toca LEGACY, órdenes, cartera ni muestra histórica sellada.
`node --import tsx scripts/research/replay_pending_batch_nav96.ts` ejecuta 86 comprobaciones. Cada tick trae sólo las valoraciones de ese día que se declaran observables en la prueba; no son horas reales de publicación ni plazos de liquidación.
## Dos contratos candidatos
- A: esperar a una fecha con todas las valoraciones del lote simultáneamente observadas. No se ejecuta venta unilateral. Si no existe fecha común, queda pendiente; si se alcanza, requiere revalidación expresa de intención/caducidad, que aquí es un booleano de prueba, no una política del motor implementada. Mientras tanto la posición original sigue valorada.
- B: venta y compra registradas en fechas distintas. Sólo admite la venta si se permite explícitamente esta semántica; separa efectivo disponible de remesa reservada, que no puede financiar otros gastos. Mantiene reserva fiscal provisional sin afirmar diferimiento antes de suscripción. Un destino ausente mantiene estado pendiente, no renta final realizada. Revisión intermedia es foto del estado causal, no nueva recomendación automática. No certifica una rotación atómica.
## Ensayos NAV95 con mismo calendario sintético y precio B=10
Misma información hasta 31/10/2020, sólo A futura cambia 01/11/2020 de 20 a 40. Valores finales marcados con efectivo y unidades:
| Caso | Esperar lote común A | Secuencial B |
|---|---:|---:|
| A disponible 29/10; B 30/10, futuro A=20 | 2.000 | 1.000 |
| mismo, futuro A=40 | 3.775 | 1.000 |
| ambos disponibles por primera vez 01/11; futuro A=20/40 | 2.000 / 3.775 | 2.000 / 3.775 |
Valores hipotéticos en EUR, no rentabilidades esperadas. La diferencia es real en el modelo: A conserva exposición al origen 29–31/10, B la cambia antes. Los prefijos de cada alternativa permanecen invariantes aunque se modifique o trunque el futuro; ninguna compra se financia antes de su venta.
En calendario disjunto, A conserva A y no fabrica fecha; B tiene 2.000 pendientes tras vender, 300 de impuesto potencial sin resolver y, sólo tras la compra de B a 25, 80 unidades con base fiscal 1.000. B vale 2.080 al último precio 26. Controles de flujos externos y retiro sobre remesa, rechazo sin autorización/revalidación, parcial 600 (base 300; 210 reserva inmediata, 90 provisional), pérdida 500 (base de origen 1.000), varios lotes y fechas. La prueba contrasta fecha, cash, base FIFO y patrimonio por eventos; no es una implementación completa del replay, no cubre toda la jerarquía ETF/rotaciones, conciliación real con broker, remuneración durante remesa, fiscalidad reglamentaria o corte/validez de señal.
## Decisión pendiente
Elegir A o B cambia exposición y resultados incluso sin anticipación. No sustituir automáticamente el comportamiento productivo por una de ellas; conservar guardas y diseñar integración explícita con conflictos entre lotes, señales que cambian mientras se espera, velocidad de ejecución real y flujos. Preferencia técnica para conservar rotación indivisible: A, pero no impedir arbitrariamente una venta independiente; las transferencias reales necesitarían contrato B verificado por separado. NAV95 y NAV93 deben seguir pasando. 
