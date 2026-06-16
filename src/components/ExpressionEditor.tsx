import { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '@/store/use-app-store';
import type { FunctionType, ParseError } from '@/types';
import { cn } from '@/lib/utils';

// 表达式编辑器组件属性
interface ExpressionEditorProps {
  functionId: string;
}

// 函数类型配置
const FUNCTION_TYPE_CONFIG: Record<FunctionType, {
  label: string;
  variables: string;
  expressionLabels: string[];
}> = {
  'cartesian': {
    label: '笛卡尔',
    variables: '变量: x',
    expressionLabels: ['y = f(x)'],
  },
  'parametric': {
    label: '参数曲线',
    variables: '变量: t',
    expressionLabels: ['x(t) =', 'y(t) ='],
  },
  'polar': {
    label: '极坐标',
    variables: '变量: t (θ)',
    expressionLabels: ['r = f(t)'],
  },
  'implicit': {
    label: '隐函数',
    variables: '变量: x, y',
    expressionLabels: ['f(x, y) = 0'],
  },
  'surface': {
    label: '曲面',
    variables: '变量: x, y',
    expressionLabels: ['z = f(x, y)'],
  },
  'parametric-surface': {
    label: '参数曲面',
    variables: '变量: u, v',
    expressionLabels: ['x(u, v) =', 'y(u, v) =', 'z(u, v) ='],
  },
};

// 所有函数类型顺序
const FUNCTION_TYPES: FunctionType[] = [
  'cartesian', 'parametric', 'polar', 'implicit', 'surface', 'parametric-surface'
];

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// 根据错误位置计算行号和列号
function calculateLineCol(text: string, pos: number): { line: number; col: number } {
  const lines = text.slice(0, pos).split('\n');
  return {
    line: lines.length,
    col: lines[lines.length - 1].length + 1,
  };
}

// 错误显示组件
function ErrorDisplay({ error, sourceText }: { error: ParseError; sourceText: string }) {
  const { line, col } = useMemo(() => calculateLineCol(sourceText, error.start), [sourceText, error.start]);
  const lines = sourceText.split('\n');
  const errorLineContent = lines[line - 1] || '';

  return (
    <div className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
      {/* 错误位置头部 */}
      <div className="mb-2 flex items-center gap-2 text-red-400">
        <svg className="h-4 w-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <span className="font-semibold">语法错误</span>
        <span className="text-red-400/70">行 {line}, 列 {col}</span>
      </div>
      {/* 错误行代码显示 */}
      <div className="rounded-md bg-[#0a0e1a]/80 p-2 font-mono text-xs">
        <div className="flex">
          <span className="mr-3 w-8 flex-shrink-0 select-none text-right text-gray-500">{line}</span>
          <div className="flex-1 overflow-x-auto whitespace-pre">
            {errorLineContent.slice(0, col - 1)}
            <span className="bg-red-500/40 text-red-300 underline decoration-red-400 decoration-wavy underline-offset-2">
              {errorLineContent.slice(col - 1, col - 1 + (error.end - error.start)) || errorLineContent.slice(col - 1)}
            </span>
            {errorLineContent.slice(col - 1 + (error.end - error.start))}
          </div>
        </div>
        {/* 指示器 */}
        <div className="flex">
          <span className="mr-3 w-8 flex-shrink-0" />
          <span className="text-red-400">{' '.repeat(Math.max(0, col - 1))}{'^'.repeat(Math.max(1, error.end - error.start))}</span>
        </div>
      </div>
      {/* 错误消息 */}
      <div className="mt-2 text-red-300/90">
        {error.message}
      </div>
    </div>
  );
}

// 表达式输入框组件
function ExpressionInput({
  label,
  value,
  error,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  error: ParseError | null | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [localValue, setLocalValue] = useState(value);
  const debouncedValue = useDebounce(localValue, 300);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (debouncedValue !== value) {
      onChange(debouncedValue);
    }
  }, [debouncedValue]);

  return (
    <div className="mb-3">
      <label className="mb-1 block text-xs font-medium text-gray-400">{label}</label>
      <textarea
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className={cn(
          'w-full resize-none rounded-lg border bg-[#0f1524] px-3 py-2 font-mono text-sm text-gray-100',
          'placeholder-gray-600 outline-none transition-all duration-200',
          'focus:border-[#00e5a0]/60 focus:ring-1 focus:ring-[#00e5a0]/40',
          error
            ? 'border-red-500/70 ring-1 ring-red-500/30 focus:border-red-500 focus:ring-red-500/50'
            : 'border-gray-700/60 hover:border-gray-600/60'
        )}
        spellCheck={false}
      />
      {error && <ErrorDisplay error={error} sourceText={localValue} />}
    </div>
  );
}

export default function ExpressionEditor({ functionId }: ExpressionEditorProps) {
  const fn = useAppStore((s) => s.functions.find((f) => f.id === functionId));
  const compiled = useAppStore((s) => s.compiledFunctions[functionId]);
  const updateFunction = useAppStore((s) => s.updateFunction);
  const compileFunction = useAppStore((s) => s.compileFunction);

  // 当前类型
  const currentType: FunctionType = fn?.type ?? 'cartesian';
  const config = FUNCTION_TYPE_CONFIG[currentType];

  // 切换函数类型
  const handleTypeChange = (type: FunctionType) => {
    if (!fn || fn.type === type) return;
    const extra: { expressionY?: string; expressionZ?: string } = {};
    if (type === 'parametric') {
      extra.expressionY = fn.expressionY ?? 'sin(t)';
    } else if (type === 'parametric-surface') {
      extra.expressionY = fn.expressionY ?? 'sin(u)*sin(v)';
      extra.expressionZ = fn.expressionZ ?? 'cos(u)';
    }
    updateFunction(fn.id, { type, ...extra });
  };

  // 更新表达式
  const handleExpressionChange = (expr: string) => {
    if (!fn) return;
    updateFunction(fn.id, { expression: expr });
  };

  const handleExpressionYChange = (expr: string) => {
    if (!fn) return;
    updateFunction(fn.id, { expressionY: expr });
  };

  const handleExpressionZChange = (expr: string) => {
    if (!fn) return;
    updateFunction(fn.id, { expressionZ: expr });
  };

  if (!fn) {
    return (
      <div className="rounded-xl border border-gray-700/40 bg-[#0d1322] p-6 text-center text-gray-500">
        未找到函数
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-700/40 bg-[#0d1322]/95 backdrop-blur-sm shadow-lg shadow-black/20">
      {/* 头部标题 */}
      <div className="border-b border-gray-700/40 px-4 py-3">
        <h3 className="text-sm font-semibold text-[#00e5a0] flex items-center gap-2">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
          </svg>
          表达式编辑器
        </h3>
      </div>

      {/* 类型选择 Tab */}
      <div className="border-b border-gray-700/40 px-3 pt-3">
        <div className="flex flex-wrap gap-1">
          {FUNCTION_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeChange(type)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 mb-3',
                currentType === type
                  ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/50 shadow-sm shadow-[#00e5a0]/20'
                  : 'bg-transparent text-gray-400 border border-transparent hover:bg-gray-700/30 hover:text-gray-200'
              )}
            >
              {FUNCTION_TYPE_CONFIG[type].label}
            </button>
          ))}
        </div>
      </div>

      {/* 内容区域 */}
      <div className="p-4">
        {/* 变量提示 */}
        <div className="mb-4 inline-flex items-center gap-2 rounded-lg bg-[#00e5a0]/8 px-3 py-1.5 text-xs text-[#00e5a0]/90 border border-[#00e5a0]/20">
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
          </svg>
          {config.variables}
        </div>

        {/* 表达式输入框 */}
        <ExpressionInput
          label={config.expressionLabels[0]}
          value={fn.expression}
          error={compiled?.error}
          onChange={handleExpressionChange}
        />

        {/* 参数曲线第二个表达式 */}
        {(currentType === 'parametric' || currentType === 'parametric-surface') && config.expressionLabels[1] && (
          <ExpressionInput
            label={config.expressionLabels[1]}
            value={fn.expressionY ?? ''}
            error={compiled?.errorY}
            onChange={handleExpressionYChange}
          />
        )}

        {/* 参数曲面第三个表达式 */}
        {currentType === 'parametric-surface' && config.expressionLabels[2] && (
          <ExpressionInput
            label={config.expressionLabels[2]}
            value={fn.expressionZ ?? ''}
            error={compiled?.errorZ}
            onChange={handleExpressionZChange}
          />
        )}

        {/* 编译按钮 */}
        <div className="mt-2 flex justify-end">
          <button
            onClick={() => compileFunction(functionId)}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200',
              'bg-[#00e5a0]/10 text-[#00e5a0] border border-[#00e5a0]/30',
              'hover:bg-[#00e5a0]/20 hover:border-[#00e5a0]/50 active:scale-95'
            )}
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
            重新编译
          </button>
        </div>
      </div>
    </div>
  );
}
