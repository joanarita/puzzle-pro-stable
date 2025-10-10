declare module 'canvas-confetti' {
  interface Options {
    particleCount?: number;
    angle?: number;
    spread?: number;
    origin?: { x?: number; y?: number };
    colors?: string[];
    zIndex?: number;
  }

  interface ConfettiFunction {
    (options?: Options): Promise<null>;
    reset: () => void;
  }

  const confetti: ConfettiFunction;
  export default confetti;
}
