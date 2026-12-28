# NAV82 · Recuperación oficial de los ocho históricos exactos del core

Investigación documental; sin cambios en el motor, operaciones, cartera, política, avisos, datos productivos o interfaz. El 28/12/2026 se recuperaron mediante los botones de exportación XLSX de los sitios públicos de inversores particulares de Vanguard seis históricos antes ausentes y dos actualizados. Se verificaron identidad ISIN en las páginas y denominación EUR Acc de cada fichero. No se sortearon barreras ni se accedió a documentación profesional restringida.

**Cobertura diaria adquirida 8/8 (antes 2/8): 23.572 valores liquidativos, 1.689 fechas comunes, 1.688 intervalos compartidos desde 09/06/2020 hasta 24/12/2026.** El registro bruto se mantiene en un paquete privado local/Library, no se redistribuye en GitHub. Las fuentes y sus huellas permiten repetir la auditoría con descargas idénticas. Los datos no están aún consumidos por la app ni acreditan contratación histórica ni horario real de publicación.

| ISIN | Clase EUR Acc | Valores | Inicio | Fuente |
|---|---|---:|---|---|
| IE0031786696 | Emerging Markets Stock Index Fund EUR Acc | 3133 | 2014-10-31 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9229/emerging-markets-stock-index-fund-eur-acc) |
| IE00B5456744 | ESG Developed World All Cap Equity Index Fund EUR Acc | 3133 | 2014-10-31 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9164/esg-developed-world-all-cap-equity-index-fund) |
| IE00BKV0W243 | ESG Emerging Markets All Cap Equity Index Fund EUR Acc | 1689 | 2020-06-09 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9684/esg-emerging-markets-all-cap-equity-index-fund-eur-acc) |
| IE0007987708 | European Stock Index Fund EUR Acc | 3121 | 2014-11-18 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9922/european-stock-index-fund) |
| IE0008248803 | Eurozone Stock Index Fund EUR Acc | 3121 | 2014-11-18 | [Vanguard](https://www.ch.vanguard/en/private-investor/product/fund/equity/9927/eurozone-stock-index-fund-eur-acc) |
| IE00B03HD191 | Global Stock Index Fund EUR Acc | 3121 | 2014-11-18 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9837/global-stock-index-fund-eur-acc) |
| IE0007286036 | Japan Stock Index Fund EUR Acc | 3133 | 2014-10-31 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9113/japan-stock-index-fund-eur-acc) |
| IE0032126645 | U.S. 500 Stock Index Fund EUR Acc | 3121 | 2014-11-18 | [Vanguard](https://global.vanguard.com/de-de/investment-products/funds/equities/9834/us-500-stock-index-fund-eur-acc) |

## Validación reproducible
- Se analizaron de forma independiente los 23.572 pares fecha/valor con openpyxl y XML bruto XLSX; coincidencia exacta decimal de cuatro posiciones, con identificador de clase, orden estricto descendente, fechas únicas, valor positivo y última sesión común comprobados. No se interpoló ni rellenó ningún hueco. Los seis nuevos aportan 17.318 observaciones y los dos antiguos 6.254.
- Contraste NAV70: últimos VL etiquetados 29/12/2023, 31/12/2024 y 30/06/2025 frente a cifras contables redondeadas. Todas las direcciones relativas de H1 2025 se mantienen; siete fondos presentan diferencias H1 inferiores a 0,02 pp frente a la tabla publicada, Europa +9,0446 % diario frente a +8,81 % contable (diferencia aproximada +0,235 pp), requiere conciliación. Año 2024 las ocho diferencias son inferiores a 0,025 pp. No se ajusta ninguna cifra para forzar coincidencias. Diferencia de fecha y naturaleza de la valoración pueden afectar; no se presupone la causa.
- No se ha probado que cada clase estuviese contratable por Fer en esas sesiones. Las conclusiones son retrospectivas. El simulador de traspasos debe tener en cuenta publicación, corte y liquidación, costes y fiscalidad; ninguna recomendación de compra/venta se deriva de esta recuperación.
- Siguiente: contrastar el recorrido ideal diario contra restricciones de contagio temporal, traspaso y esfuerzo, con periodo común de ocho clases, benchmark mantener global, y validación separada fuera de muestra. Nunca convertir el oráculo retrospectivo en una señal operativa.

Ficheros fuente (SHA-256):
- Vanguard-EM-IE0031786696.xlsx: `170ebd9c5ffcf573e889fef936e0e9cc78353269f7798f0869034bf1777cde00`
- Vanguard-ESGDev-IE00B5456744.xlsx: `123225edd07dabe4b47aa8adb6ad78f3d0023e040eee9bab980b9170f293a589`
- Vanguard-ESGEM-IE00BKV0W243.xlsx: `b3ed5cc8e46f9c0498bb49dfae09194db8962e353632e12e80424b4d38b45119`
- Vanguard-Europe-IE0007987708.xlsx: `f4eb061236992a0d9704e7be5b11a76839c90523f7ad86b983d4d01afb5e975f`
- Vanguard-Eurozone-IE0008248803.xlsx: `ba092c2711e8a2a12ae203b1d26f11ec369b32799449633f0dad5c07af006b63`
- Vanguard-Global-IE00B03HD191.xlsx: `36a1f3d0d3cd03980fc881fe5c087d7531748ee1bed696008e8e35d349da6c14`
- Vanguard-Japan-IE0007286036.xlsx: `c5f6fc524c938b4e6e6affc7f2e42032e7a74b4a43f6bfd2726bf112c57830fa`
- Vanguard-US500-IE0032126645.xlsx: `8a6fc7db7cc15c8e3164602883086bd5acb36a6de994b86d7938b0d77b9739fd`

CSV común privado SHA-256 `532d007969b81d0b125510444350b1d4816e7b7833c376a7b707738acf33c6ef`. Validador reproducible `scripts/research/parse_exact_nav82.py` (ejecutar junto a los ocho XLSX exactos).
