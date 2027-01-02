# NAV217 — Qué compra realmente cada una de las ocho clases core
02/01/2027. Comparación de características de fondos, no nuevas rentabilidades ni señal de inversión. El universo coincide con los ocho fondos Vanguard EUR Acc de NAV82 y el catálogo activo de Custodia; no se amplía. Fuentes KID de gestora, índices y datos de cartera publicados con fecha.

| Fondo (ISIN) | Índice | Coste funcionamiento + transacción interna estimada | Riesgo PRIIPs |
|---|---|---:|---:|
| Global IE00B03HD191 | MSCI World | 0,18 + 0,01 = 0,19% | 4/7 |
| USA 500 IE0032126645 | S&P 500 | 0,10 + 0,01 = 0,11% | 4/7 |
| Europa IE0007987708 | MSCI Europe | 0,12 + 0,05 = 0,17% | 4/7 |
| Eurozona IE0008248803 | MSCI EMU | 0,12 + 0,03 = 0,15% | 4/7 |
| Japón IE0007286036 | MSCI Japan | 0,16 + 0,01 = 0,17% | 5/7 |
| Emergentes IE0031786696 | MSCI Emerging Markets | 0,23 + 0,06 = 0,29% | 4/7 |
| ESG desarrollado IE00B5456744 | FTSE Developed All Cap Choice | 0,20 + 0,01 = 0,21% | 4/7 |
| ESG emergentes IE00BKV0W243 | FTSE Emerging All Cap Choice | 0,26 + 0,06 = 0,32% | 4/7 |

Siete KID fechados 29/09/2026 y Japón 21/10/2026. El ejemplo de un año sobre 10.000 € concuerda con las sumas (11–32 €). No incluye gastos del distribuidor, fiscalidad de Fer ni ajuste antidilución efectivo. Los VL históricos ya incluyen los gastos cargados al fondo, no descontarlos dos veces. El riesgo de PRIIPs supone cinco años de tenencia y no mide protección frente a una caída concreta. El coste inferior de USA es de 8 €/10.000 €/año frente a Global, insuficiente por sí solo para compensar concentrarse en un país. Europa, Eurozona y Japón son apuestas regionales; no son diversificadores independientes del MSCI World.

## Hallazgo: mezclar proveedores de índices no es neutro
El conjunto de elegibilidad FTSE 06/10/2026 frente a MSCI noviembre 2026 contiene 51 buckets de país (normalizamos la etiqueta conjunta Bélgica/Luxemburgo como Bélgica para comparar; no es un recuento de títulos). No es una comprobación de holdings ni participación concreta: la pertenencia al conjunto de mercados no garantiza que una empresa entre tras filtros de tamaño, liquidez o ESG.

- MSCI global desarrollado + MSCI emergentes: 47 buckets, sin solapes por clasificación. Respecto a la unión de ambas familias no cubren Islandia, Pakistán, Rumanía y Vietnam, que MSCI clasifica frontera.
- FTSE desarrollado + FTSE emergentes: 50 buckets, sin solapes por clasificación; Perú queda fuera (FTSE frontera). La entrada de Vietnam es gradual, inicialmente 10% desde 21/09/2026, no un peso de cartera del 10%.
- FTSE desarrollado + MSCI emergentes: **Grecia, Corea del Sur y Polonia aparecen en ambos conjuntos**. En cambio, faltan los cuatro mercados frontera MSCI mencionados.
- MSCI desarrollado + FTSE emergentes: esos tres mercados más Perú quedan fuera. No atribuir literalmente peso cero al fondo: se trata de la elegibilidad de índice, no de posiciones, derivados ni clasificación de emisores en tiempo real.

Grecia pasó a desarrollado FTSE el 21/09/2026; MSCI anunció cambio para la revisión de mayo de 2027, aún futuro. Esta diferencia es temporal, no una recomendación de reacción. Corea y Polonia siguen difiriendo en las clasificaciones consultadas. En el NAV216 ya se acreditó que el ESG desarrollado cambió de índice el 13/05/2020. Para el ESG emergentes, el informe de 30/06/2021 ya documenta el índice FTSE Emerging All Cap Choice y el inicio de la clase EUR Acc el 09/06/2020; coincide con la ficha actual. Sin prueba de todas las revisiones posteriores, no declarar que el método nunca cambió.

### Ejemplo cuantitativo, no asignación recomendada
Combinar hipotéticamente 90% desarrollado y 10% emergentes usando pesos nacionales publicados 30/11/2026 (Corea 2,56% en ESG desarrollado y 18,44% en MSCI emergentes) y exclusión estructural de índice para las otras dos patas:

| Mezcla | Peso indicativo Corea | Costes internos estimados €/10.000 € año |
|---|---:|---:|
| Global + emergentes MSCI | 1,844% | 20,00 |
| ESG desarrollado + ESG emergentes FTSE | 2,304% | 22,10 |
| ESG desarrollado + emergentes MSCI | 4,148% | 21,80 |
| Global + ESG emergentes FTSE | 0% de referencia por clasificación | 20,30 |

Con 20% emergente, la mezcla cruzada FTSE desarrollado + MSCI emergentes pasa a 5,736% indicativo frente a 3,688% en combinación MSCI y 2,048% en FTSE coherente; con 30% se aproxima al 7,324%. Son snapshots lineales, no ponderación de un índice mundial oficial ni estimación de riesgo, y no sustituyen un inventario completo de posiciones. En emergentes, pese a 3.622 vs 1.137 valores, la clase ESG acumula 78,06% en Taiwán/China/India frente a 61,06%, y la posición TSMC pesa 18,74440% vs 15,02204%. Más nombres no garantizan menor concentración.

**Conclusión:** mantener la referencia Global y exigir coherencia de clasificación antes de considerar un complemento. Si se estudia una alternativa de núcleo mundial con emergentes, la comparación debe separar geografía, ESG y tamaño; una mezcla de proveedores provoca sesgos que pueden parecer alfa. No cambiar la regla del motor ni probar variantes retrospectivamente sobre la muestra consumida. Siguiente unidad: investigar un comparador mundial estructural coherente de los activos ya elegibles, únicamente si hay acceso conocido y la comparación no usa datos reservados; evaluar composición y costes de intermediario sin inferir operabilidad.

Fuentes primarias: KIDs exactos [Global](https://fund-docs.vanguard.com/ie00b03hd191_priipskid_en.pdf), [USA](https://fund-docs.vanguard.com/ie0032126645_priipskid_en.pdf), [Europa](https://fund-docs.vanguard.com/ie0007987708_priipskid_en.pdf), [Eurozona](https://fund-docs.vanguard.com/ie0008248803_priipskid_en.pdf), [Japón](https://fund-docs.vanguard.com/ie0007286036_priipskid_en.pdf), [EM](https://fund-docs.vanguard.com/ie0031786696_priipskid_en.pdf), [ESG DM](https://fund-docs.vanguard.com/ie00b5456744_priipskid_en.pdf), [ESG EM](https://fund-docs.vanguard.com/ie00bkv0w243_priipskid_en.pdf); [MSCI GIMI noviembre 2026, apéndice I págs. 72–74](https://app2.msci.com/eqb/methodology/meth_docs/MSCI_GIMIMethodology_Nov2026.pdf), [FTSE matriz 06/10/2026](https://www.lseg.com/content/dam/ftse-russell/en_us/documents/country-classification/matrix-of-markets.pdf), [FTSE septiembre 2026](https://www.lseg.com/en/media-centre/press-releases/ftse-russell/2026/ftse-country-classification-review-september-2026), [MSCI Grecia](https://www.msci.com/discover-msci/media-room/msci-to-reclassify-the-msci-greece-indexes-press-release), [FTSE calendario](https://www.lseg.com/content/dam/ftse-russell/en_us/documents/country-classification/country-classification-roadmap.pdf), [Vanguard EM](https://www.vanguard.co.uk/professional/product/etf/equity/9229/emerging-markets-stock-index-fund-eur-acc), [Vanguard ESG EM](https://www.vanguard.co.uk/professional/product/fund/equity/9684/esg-emerging-markets-all-cap-equity-index-fund-eur-acc), [informe ESG 2021](https://fund-docs.vanguard.com/SAReportSWEN.pdf#page=80). Global/ESG desarrollado se enlazan a NAV216 exacto. No se utilizaron retornos ni escenarios KID, cuenta privada o protocolos cerrados.

76 controles: identidad exacta de universo activo, suma KID, conjuntos disjuntos y complemento, aritmética Decimal/Fraction independiente; repetición byte idéntica, py_compile. Sin cambios en motor, agentes, cuenta u órdenes.
