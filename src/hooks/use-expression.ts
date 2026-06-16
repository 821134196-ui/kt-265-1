import { useMemo } from 'react';
import { useAppStore } from '@/store/use-app-store';
import { evaluate } from '@/engine';
import type { FunctionEntry } from '@/types';
import { computeNumericalDerivative, computeSecondDerivative } from '@/utils';

export interface CompiledEvaluators {
  fn1D?: (x: number) => number;
  fn2D?: (x: number, y: number) => number;
  fnParamT?: (t: number) => { x: number; y: number };
  fnPolar?: (theta: number) => number;
  fnParamUV?: (u: number, v: number) => { x: number; y: number; z: number };
  derivative?: (x: number) => number;
  secondDerivative?: (x: number) => number;
  valid: boolean;
  errors: string[];
}

export function useExpression(fn: FunctionEntry | undefined): CompiledEvaluators {
  const compiled = useAppStore((s) => fn ? s.compiledFunctions[fn.id] : undefined);
  const paramValues = useAppStore((s) => s.getParamValues());

  return useMemo(() => {
    const errors: string[] = [];
    if (!fn || !compiled) {
      return { valid: false, errors: ['No function'] };
    }
    if (compiled.error) errors.push(compiled.error.message);
    if (compiled.errorY) errors.push('Y: ' + compiled.errorY.message);
    if (compiled.errorZ) errors.push('Z: ' + compiled.errorZ.message);

    const valid = !compiled.error &&
      (!fn.expressionY || !compiled.errorY) &&
      (!fn.expressionZ || !compiled.errorZ) &&
      !!compiled.ast;

    const vars = paramValues;

    const buildFn1D = () => {
      if (!compiled.ast) return undefined;
      return (x: number) => evaluate(compiled.ast!, { ...vars, x });
    };

    const buildFn2D = () => {
      if (!compiled.ast) return undefined;
      return (x: number, y: number) => evaluate(compiled.ast!, { ...vars, x, y });
    };

    const buildFnParamT = () => {
      if (!compiled.ast || !compiled.astY) return undefined;
      return (t: number) => ({
        x: evaluate(compiled.ast!, { ...vars, t }),
        y: evaluate(compiled.astY!, { ...vars, t }),
      });
    };

    const buildFnPolar = () => {
      if (!compiled.ast) return undefined;
      return (theta: number) => evaluate(compiled.ast!, { ...vars, t: theta });
    };

    const buildFnParamUV = () => {
      if (!compiled.ast || !compiled.astY || !compiled.astZ) return undefined;
      return (u: number, v: number) => ({
        x: evaluate(compiled.ast!, { ...vars, u, v }),
        y: evaluate(compiled.astY!, { ...vars, u, v }),
        z: evaluate(compiled.astZ!, { ...vars, u, v }),
      });
    };

    const result: CompiledEvaluators = { valid, errors };

    switch (fn.type) {
      case 'cartesian': {
        const f = buildFn1D();
        if (f) {
          result.fn1D = f;
          result.derivative = (x: number) => computeNumericalDerivative(f, x);
          result.secondDerivative = (x: number) => computeSecondDerivative(f, x);
        }
        break;
      }
      case 'parametric': {
        result.fnParamT = buildFnParamT();
        break;
      }
      case 'polar': {
        result.fnPolar = buildFnPolar();
        break;
      }
      case 'implicit':
      case 'surface': {
        result.fn2D = buildFn2D();
        break;
      }
      case 'parametric-surface': {
        result.fnParamUV = buildFnParamUV();
        break;
      }
    }

    return result;
  }, [fn, compiled, paramValues]);
}
