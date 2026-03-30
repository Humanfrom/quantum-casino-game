interface IComplex {
  re: number;
  im: number;
}

export class Complex implements IComplex {
  static sum(a: Complex, b: Complex): Complex {
    return new Complex(a.re + b.re, a.im + b.im);
  }

  static difference(a: Complex, b: Complex): Complex {
    return new Complex(a.re - b.re, a.im - b.im);
  }

  static product(a: Complex, b: Complex): Complex {
    const re = a.re * b.re - a.im * b.im;
    const im = a.re * b.im + a.im * b.re;
    return new Complex(re, im);
  }

  static quotient(a: Complex, b: Complex): Complex {
    const denominator = b.re * b.re + b.im * b.im;
    if (denominator === 0) {
      throw new Error("Division by zero");
    }
    const re = (a.re * b.re + a.im * b.im) / denominator;
    const im = (a.im * b.re - a.re * b.im) / denominator;
    return new Complex(re, im);
  }

  static magnitudeSquared(z: Complex): number {
    return z.re * z.re + z.im * z.im;
  }

  constructor(
    public re: number = 0,
    public im: number = 0,
  ) {}

  rotatePhase(angle: number) {
    const { re, im } = this;
    this.re = re * Math.cos(angle) - im * Math.sin(angle);
    this.im = re * Math.sin(angle) + im * Math.cos(angle);
  }

  conjugate(): Complex {
    return new Complex(this.re, -this.im);
  }

  scale(factor: number): Complex {
    return new Complex(this.re * factor, this.im * factor);
  }
}
