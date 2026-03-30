import type { State } from "./state";

export class Matrix {
  apply(U: Matrix, psi: State): State {
    return U.map((row) => {
      return row.reduce(
        (sum, u_ij, j) => {
          const z = psi[j];
          return add(sum, multiply(u_ij, z));
        },
        { re: 0, im: 0 },
      );
    });
  }
}
