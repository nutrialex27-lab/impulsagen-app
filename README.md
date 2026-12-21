# impulsagen-app
Aplicación web instalable de ImpulsaFit EMS

## Registro del ciclo de un cliente

**Usar en Registro EMS** envía una copia de la rutina actual a Registro EMS y abre esa aplicación. Recoge los cambios de los campos de edición, los ejercicios seleccionados, los bloques repetidos y sus parámetros y vueltas resueltos. En Registro EMS abre la ficha del cliente y **Plan de cuatro semanas** para vincular la copia al ciclo. Las modificaciones posteriores del generador no alteran ese plan.

El envío directo utiliza el almacenamiento del navegador: ambas aplicaciones deben abrirse en el mismo navegador y origen. **Archivo para Registro EMS** descarga la misma copia en JSON para importarla desde otro dispositivo o navegador.

Verificación del formato y de los bloques/ejercicios exportados: `node --test registro-export.test.mjs`.

## Imágenes de los ejercicios

La galería y el PDF comparten la misma selección de figuras. Distinguen el gesto base, una posición y los componentes de una combinación. Las variantes sin una ilustración compatible se presentan con sus indicaciones; no se les asigna otro ejercicio por coincidencias de palabras. Las asociaciones de combinaciones se invalidan cuando se edita el nombre, las indicaciones o la colocación.

Se revisaron las posiciones del atlas de Open Exercise Illustrations (CC0, imágenes de origen generadas con IA). El atlas incluye 292 referencias, con posturas separadas para sentadilla dividida y planchas. Esto no equivale a disponer de una imagen exacta para cada variante del banco.

Regresiones de correspondencia visual y conservación del plan: `node --test exercise-visuals.test.mjs`.

## Recorrido completo del banco

Al pulsar Cambiar, las opciones compatibles sin mostrar tienen prioridad sobre la complejidad, las preferencias de apoyo o material y la familia. Después se recuperan primero las menos recientes. El nivel configurado sigue siendo el máximo permitido; las fichas retiradas, desactivadas o incompatibles con el bloque y sus filtros quedan fuera del recorrido. Full body conserva sus restricciones de movimientos distintos y Fuerza breve sus cuatro patrones.

El historial cubre hasta las 3000 fichas admitidas por el banco y se conserva en las sesiones, los borradores y las copias de seguridad. Las fichas compatibles que se añadan entran antes de repetir. Abrir o descargar una rutina no cambia sus ejercicios.

Verificación: `node --test bank-rotation.test.mjs all-blocks-variety.test.mjs slot-criteria.test.mjs`.
