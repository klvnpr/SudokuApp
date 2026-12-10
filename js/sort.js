// ========== Algoritmo de ordenamiento: Insertion Sort ==========
// Se usa en "Mis partidas" para ordenar el historial por puntos, tiempo, errores o fecha.
//
// Idea: se recorre la lista de izquierda a derecha. Cada elemento se "inserta" en su lugar
// dentro de la parte izquierda, que ya está ordenada, moviendo a la derecha los que son mayores
// (como cuando ordenas cartas en la mano).
//
// compare(a, b) decide el orden:
//   negativo -> a va antes que b
//   positivo -> b va antes que a
//   0        -> son iguales (se respeta el orden que ya tenían)
//
// Por qué Insertion Sort:
//   - Es ESTABLE: dos partidas con los mismos puntos conservan su orden anterior.
//   - Con listas pequeñas o casi ordenadas (como un historial) es muy rápido.
// Complejidad: O(n²) en el peor caso, O(n) en el mejor caso (lista ya ordenada).
// Memoria: O(n), porque ordena una copia y no modifica la lista original.
function insertionSort(list, compare) {
  const a = [...list]; // copia de la lista
  let comparisons = 0; // cuántas veces se compararon dos elementos
  let moves = 0; // cuántas veces se movió un elemento a la derecha

  for (let i = 1; i < a.length; i++) {
    const current = a[i]; // elemento que vamos a insertar
    let j = i - 1;

    // Mientras el elemento de la izquierda deba ir DESPUÉS de current, lo movemos a la derecha
    while (j >= 0) {
      comparisons++;
      if (compare(a[j], current) <= 0) break; // ya está en su lugar
      a[j + 1] = a[j];
      moves++;
      j--;
    }
    a[j + 1] = current; // insertamos current en el hueco que quedó
  }

  return { sorted: a, comparisons, moves };
}
