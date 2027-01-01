# NAV189 · Salidas sin saldo acreditado en la evolución reconstruida

**1 de enero de 2027.** Base NAV188, main 9184fd1c256f8b4c9e2f2fefc0ae7a04914a85ba.

Reproducción sintética, sin acceder a cartera real: aportación y compra de 10 títulos por 1.000 EUR; una venta registrada de 12 títulos a 150 EUR produce 1.800 EUR de liquidez y cero títulos después del recorte de saldo negativo. En la base no había advertencia, de modo que incluso ambas cifras finales coincidentes con los registros actuales permitían anunciar un beneficio ficticio.

La reconstrucción mantiene su valoración diagnóstica no negativa, pero advierte de cada salida superior al saldo previo conocido (tolerancia exclusivamente al redondeo binario). Esa advertencia ya impide mostrar capital, beneficio, rentabilidad y gráfico histórico conciliado. No deduce la adquisición ausente ni permite ventas en corto. La fecha y el instrumento aparecen en «Precisión de la reconstrucción» para revisar compras, lotes y orden de la fecha. La presentación de datos inconciliados deja de atribuir todas las incidencias exclusivamente a identidad/divisa/precios. La comparación válida de 10 títulos comprados por 1.000 EUR y vendidos por 1.500 EUR conserva un beneficio de 500 EUR y 50 % sobre aportación neta.

La secuencia intradía de movimientos de una misma fecha sigue sin acreditarse automáticamente; si el orden reconstruido ocasiona salida sin saldo, se exige revisión. No se modifican cartera, operaciones, fiscalidad, engine LEGACY, estrategia, estudios congelados ni proveedores.

Validación: la base falla la nueva prueba de venta excesiva; candidato 38 comprobaciones sintéticas de reconstrucción, incluidas 6 nuevas; ocho suites relacionadas (flujos, evidencia directa, fondos, analítica, cartera, plan de ejecución, cierre de superficie 44 y UI 23); TypeScript y compilación Vite/servidor correctos. Navegador Chromium real a 1280 y 390 px: 11 comprobaciones por tamaño, aviso y detalle visibles, gráfico y beneficio ocultos ante exceso, caso correcto recuperado, sin errores ni solicitudes externas. No se acredita publicación web ni acceso a datos personales.
