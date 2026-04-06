# 🎮 Quantum Casino

## 🧠 Concept

**Quantum Casino** is a game based on principles of quantum mechanics.

Instead of classical cards, the player operates with a **quantum state**
--- a superposition of all possible card combinations.

-   You don't hold a fixed cards
-   You manipulate probabilities using quantum operations
-   The final card appears only after **measurement (collapse)**

------------------------------------------------------------------------

## ⚛️ Core Mechanics

### State

The game state is a vector of complex amplitudes:

-   Each index represents a possible combination
-   Each amplitude defines probability and phase

Probability is calculated using Born rule:

P = \|ψ\|²

------------------------------------------------------------------------

### Operations (Quantum Gates)

Players influence the state using quantum operators:

Like: **Hadamard, Phase Shift, CNOT**

------------------------------------------------------------------------

### Measurement

When the player reveals cards:

-   The state collapses
-   One combination is selected based on probabilities

------------------------------------------------------------------------

## 🧱 Architecture

UI (React / Vite)\

### Principles

-   Game layer does NOT know math
-   Quantum engine does NOT know game rules
-   Communication via abstract actions

------------------------------------------------------------------------

## 💻 Quantum Engine

### Types

-   `Complex` --- complex number
-   `State` --- vector of amplitudes
-   `Matrix` --- operator

### Core Functions

-   `applyMatrix(U, state)`
-   `normalize(state)`
-   `measure(state)`

------------------------------------------------------------------------

## 🎮 Gameplay Vision

-   Players manipulate probabilities instead of fixed outcomes
-   Risk vs control through quantum operations
-   Hidden mechanics via phase and interference
-   Potential multiplayer with deterministic simulation

------------------------------------------------------------------------

## 🌐 Multiplayer

**Soon...**

------------------------------------------------------------------------

## 🚀 Future Plans

-   Apply gates to individual qubits (cards)
-   Visualize quantum state (phase, amplitude)
-   Add entanglement-based mechanics
-   Expand strategy depth

------------------------------------------------------------------------

## 🧠 Key Insight

> The game is not about cards --- it's about controlling probability
> space.

------------------------------------------------------------------------

## ⚡ Tech Stack

-   TypeScript
-   React / (Three.js in future)
-   Custom Quantum Engine

------------------------------------------------------------------------

## ✨ Author Vision

A unique blend of: - game design - quantum physics - probabilistic
thinking

------------------------------------------------------------------------

Enjoy bending reality 🎲⚛️
