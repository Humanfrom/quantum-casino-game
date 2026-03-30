import type { Complex } from "../math/complex";
import type { State } from "../math/state";
import { Card } from "./card";

interface IQuantumCard {
  card: Card;
  state: State;
  isEntangled: boolean;
  phase?: Complex;
}

export class QuantumCard implements IQuantumCard {
  constructor(
    public card: Card,
    public state: State,
    public isEntangled: boolean,
    public phase?: Complex,
  ) {}
}
