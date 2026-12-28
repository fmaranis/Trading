# NAV103 — Guard de modos de replay actualizado sin cambiar producción

El guard antiguo buscaba la invocación literal
`const portfolioDecision = PortfolioDecisionEngine.evaluate({`.
Desde la separación de evaluadores de investigación, el núcleo ya
resuelve explícitamente `researchEvaluate ?? PortfolioDecisionEngine.evaluate.bind(PortfolioDecisionEngine)`
y usa ese evaluador sobre el escaneo filtrado. El guard fallaba también
en el main anterior, pese a ejecutar el motor canónico. Después de
corregir esa comprobación se identificó un segundo literal obsoleto:
el selector de activos iniciales ahora filtra EUR antes de mapear la
colección canónica, que era el comportamiento existente.

Las dos comprobaciones se sustituyen por análisis de los nodos reales
de TypeScript/TSX, no coincidencias superficiales: único evaluador
constante, hook de investigación opcional explícito, llamada única y
gate anterior con su escaneo, HOLD_ONLY retorna antes de ambos, mismo
wrapper y entrada worker CORE_ARCHITECTURE_V1, ruta LEGACY retorna
evaluador compartido, catálogo canónico EUR e IDs correctos. Las demás
comprobaciones previas permanecen. Doce mutaciones independientes se
rechazan (nueve del evaluador y tres del desplegable).

La prueba dinámica sintética instrumenta las funciones reales
temporalmente y restaura ambas en finally: ejecución por defecto,
hook explícito sin sustituir el default, ausencia de decisiones en
HOLD_ONLY y paridad económica con la composición canónica de gates.
No hay fetch de datos, órdenes, decisiones reales ni cambios en
archivos src, servidor, worker, escala fiscal, modelo de cartera o
políticas. Los artefactos económicos son idénticos al baseline.
