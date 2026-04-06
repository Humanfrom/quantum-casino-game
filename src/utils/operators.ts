import { getRandom } from ".";
import { Complex } from "../engine/math/complex";

const tensorProduct = (a: Complex[][], b: Complex[][]): Complex[][] => {
  const result: Complex[][] = [];

  for (let i = 0; i < a.length; i++) {
    for (let bi = 0; bi < b.length; bi++) {
      const row: Complex[] = [];

      for (let j = 0; j < a[i].length; j++) {
        for (let bj = 0; bj < b[bi].length; bj++) {
          row.push(Complex.product(a[i][j], b[bi][bj]));
        }
      }

      result.push(row);
    }
  }

  return result;
};

export const getEvolutionMatrix = (H: Complex[][], dt: number): Complex[][] => {
  const size = H.length;
  const U: Complex[][] = [];

  for (let i = 0; i < size; i++) {
    U[i] = [];
    for (let j = 0; j < size; j++) {
      const identity = i === j ? new Complex(1, 0) : new Complex(0, 0);
      const term = new Complex(H[i][j].im * dt, -H[i][j].re * dt);

      U[i][j] = Complex.sum(identity, term);
    }
  }
  return U;
};

export const createHamiltonian = (size: number): Complex[][] => {
  const H: Complex[][] = [];

  for (let i = 0; i < size; i++) {
    H[i] = new Array(size);
  }

  for (let i = 0; i < size; i++) {
    for (let j = i; j < size; j++) {
      if (i === j) {
        H[i][j] = new Complex(getRandom(), 0);
      } else {
        const re = getRandom();
        const im = getRandom();
        H[i][j] = new Complex(re, im);
        H[j][i] = new Complex(re, -im);
      }
    }
  }

  return H;
};

export const createHadamard = (n: number): Complex[][] => {
  const inv = 1 / Math.sqrt(2);

  let H = [
    [new Complex(inv, 0), new Complex(inv, 0)],
    [new Complex(inv, 0), new Complex(-inv, 0)]
  ];

  for (let i = 1; i < n; i++) {
    H = tensorProduct(H, [
      [new Complex(inv, 0), new Complex(inv, 0)],
      [new Complex(inv, 0), new Complex(-inv, 0)]
    ]);
  }

  return H;
};
