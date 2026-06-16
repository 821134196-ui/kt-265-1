import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/store/use-app-store';
import type { FunctionEntry, FunctionType } from '@/types';
import { cn } from '@/lib/utils';

// 预设颜色列表
const PRESET_COLORS = [
  '#ff4757', '#ff6b6b', '#ee5a24', '#f39c12', '#f9ca24',
  '#00e5a0', '#2ed573', '#7bed9f', '#1dd1a1', '#10ac84',
  '#00d2d3', '#54a0ff', '#2e86de', '#5f27cd', '#9b59b6',
  '#e056fd', '#ff9ff3', '#f368e0', '#48dbfb', '#0abde3',
];

// 函数类型标签
const FUNCTION_TYPE_LABELS: Record<FunctionType, string> = {
  'cartesian': '笛卡尔',
  'parametric': '参数曲线',
  'polar': '极坐标',
  'implicit': '隐函数',
  'surface': '曲面',
  'parametric-surface': '参数曲面',
};

// 颜色选择器组件
function ColorPicker({
  color,
  onChange,
}: {
  color: string;
  onChange: (color: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={pickerRef}>
      {/* 颜色小色块按钮 */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'h-6 w-6 rounded-md border-2 transition-all duration-200',
          'hover:scale-110 hover:shadow-lg',
          open ? 'border-[#00e5a0]/80 scale-110' : 'border-white/20'
        )}
        style={{ backgroundColor: color }}
        title="选择颜色"
      />
      {/* 颜色选择弹出面板 */}
      {open && (
        <div className="absolute left-0 top-8 z-50 w-56 rounded-xl border border-gray-700/60 bg-[#111827] p-3 shadow-xl shadow-black/40">
          <p className="mb-2 text-[10px] font-medium text-gray-400">预设颜色</p>
          <div className="mb-3 grid grid-cols-5 gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                }}
                className={cn(
                  'h-7 w-full rounded-md border-2 transition-all',
                  'hover:scale-105',
                  c.toLowerCase() === color.toLowerCase()
                    ? 'border-white/80 ring-2 ring-white/40'
                    : 'border-transparent'
                )}
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>
          <div className="border-t border-gray-700/50 pt-3">
            <p className="mb-2 text-[10px] font-medium text-gray-400">自定义颜色</p>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="color"
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-gray-600/50 bg-transparent"
              />
              <input
                type="text"
                value={color}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^#[0-9a-fA-F]{0,6}$/.test(val) || /^#[0-9a-fA-F]{0,8}$/.test(val)) {
                    onChange(val);
                  }
                }}
                className="flex-1 rounded-md border border-gray-600/50 bg-[#0a0e1a] px-2 py-1 text-xs font-mono text-gray-200 outline-none focus:border-[#00e5a0]/50"
                spellCheck={false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 添加函数菜单组件
function AddFunctionMenu({
  onAdd,
}: {
  onAdd: (type: FunctionType) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const types: FunctionType[] = [
    'cartesian', 'parametric', 'polar', 'implicit', 'surface', 'parametric-surface'
  ];

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200',
          'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/40',
          'hover:bg-[#00e5a0]/25 hover:border-[#00e5a0]/60 active:scale-[0.98]'
        )}
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        添加函数
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-gray-700/60 bg-[#111827] shadow-xl shadow-black/40">
          {types.map((type) => (
            <button
              key={type}
              onClick={() => {
                onAdd(type);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-gray-200 transition-colors hover:bg-[#00e5a0]/10 hover:text-[#00e5a0]"
            >
              <svg className="h-3.5 w-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
              </svg>
              {FUNCTION_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// 单个函数条目组件
function FunctionItem({
  fn,
  isSelected,
  hasError,
  onToggleVisible,
  onColorChange,
  onSelect,
  onDuplicate,
  onRemove,
}: {
  fn: FunctionEntry;
  isSelected: boolean;
  hasError: boolean;
  onToggleVisible: () => void;
  onColorChange: (color: string) => void;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  // 拼接所有表达式用于预览
  const previewText = [fn.expression, fn.expressionY, fn.expressionZ]
    .filter(Boolean)
    .join(' | ');

  return (
    <div
      onClick={onSelect}
      className={cn(
        'group cursor-pointer rounded-xl border p-3 transition-all duration-200',
        isSelected
          ? 'border-[#00e5a0]/70 bg-[#00e5a0]/5 shadow-md shadow-[#00e5a0]/10'
          : 'border-gray-700/40 bg-[#0d1322]/50 hover:border-gray-600/60 hover:bg-[#0d1322]/80'
      )}
    >
      {/* 第一行：颜色 + 复选框 + 类型标签 + 操作按钮 */}
      <div className="mb-2 flex items-center gap-2">
        {/* 颜色选择器 */}
        <div onClick={(e) => e.stopPropagation()}>
          <ColorPicker color={fn.color} onChange={onColorChange} />
        </div>

        {/* 可见性复选框 */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisible();
          }}
          className={cn(
            'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition-all',
            fn.visible
              ? 'border-[#00e5a0]/60 bg-[#00e5a0]/20 text-[#00e5a0]'
              : 'border-gray-600/60 bg-transparent text-transparent hover:border-gray-500/60'
          )}
          title={fn.visible ? '点击隐藏' : '点击显示'}
        >
          {fn.visible && (
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          )}
        </button>

        {/* 类型标签 */}
        <span
          className={cn(
            'rounded-md px-1.5 py-0.5 text-[9px] font-medium',
            hasError
              ? 'bg-red-500/15 text-red-400 border border-red-500/30'
              : 'bg-gray-700/40 text-gray-400 border border-gray-600/30'
          )}
        >
          {FUNCTION_TYPE_LABELS[fn.type]}
        </span>

        {/* 错误标记 */}
        {hasError && (
          <svg className="h-4 w-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        )}

        {/* 操作按钮组 - 悬停显示 */}
        <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {/* 复制按钮 */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-all hover:bg-gray-700/40 hover:text-[#00e5a0]"
            title="复制函数"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
            </svg>
          </button>

          {/* 编辑按钮 */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md transition-all',
              isSelected
                ? 'bg-[#00e5a0]/20 text-[#00e5a0]'
                : 'text-gray-400 hover:bg-gray-700/40 hover:text-[#00e5a0]'
            )}
            title={isSelected ? '当前编辑中' : '编辑此函数'}
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
            </svg>
          </button>

          {/* 删除按钮 */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-all hover:bg-red-500/15 hover:text-red-400"
            title="删除函数"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
        </div>
      </div>

      {/* 第二行：表达式预览 */}
      <div
        className="truncate font-mono text-xs text-gray-300 pl-1"
        title={previewText}
        style={{ opacity: fn.visible ? 1 : 0.5 }}
      >
        {previewText || <span className="text-gray-500 italic">(空表达式)</span>}
      </div>
    </div>
  );
}

export default function FunctionList() {
  const functions = useAppStore((s) => s.functions);
  const compiledFunctions = useAppStore((s) => s.compiledFunctions);
  const selectedFunctionId = useAppStore((s) => s.selectedFunctionId);
  const addFunction = useAppStore((s) => s.addFunction);
  const removeFunction = useAppStore((s) => s.removeFunction);
  const updateFunction = useAppStore((s) => s.updateFunction);
  const duplicateFunction = useAppStore((s) => s.duplicateFunction);
  const setSelectedFunction = useAppStore((s) => s.setSelectedFunction);

  const visibleCount = functions.filter((f) => f.visible).length;

  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-700/40 bg-[#0d1322]/95 backdrop-blur-sm shadow-lg shadow-black/20">
      {/* 头部标题 */}
      <div className="flex items-center justify-between border-b border-gray-700/40 px-4 py-3 flex-shrink-0">
        <h3 className="text-sm font-semibold text-[#00e5a0] flex items-center gap-2">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
          </svg>
          函数列表
        </h3>
      </div>

      {/* 添加函数按钮 */}
      <div className="border-b border-gray-700/40 p-3 flex-shrink-0">
        <AddFunctionMenu onAdd={(type) => addFunction(type)} />
      </div>

      {/* 函数列表 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
        {functions.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-700/20">
              <svg className="h-6 w-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.422 48.422 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
              </svg>
            </div>
            <p className="text-xs text-gray-500">暂无函数</p>
            <p className="mt-1 text-[10px] text-gray-600">点击上方按钮添加第一个函数</p>
          </div>
        ) : (
          functions.map((fn) => {
            const compiled = compiledFunctions[fn.id];
            const hasError = !!(compiled?.error || compiled?.errorY || compiled?.errorZ);
            return (
              <FunctionItem
                key={fn.id}
                fn={fn}
                isSelected={selectedFunctionId === fn.id}
                hasError={hasError}
                onToggleVisible={() =>
                  updateFunction(fn.id, { visible: !fn.visible })
                }
                onColorChange={(color) =>
                  updateFunction(fn.id, { color })
                }
                onSelect={() => setSelectedFunction(fn.id)}
                onDuplicate={() => duplicateFunction(fn.id)}
                onRemove={() => removeFunction(fn.id)}
              />
            );
          })
        )}
      </div>

      {/* 底部统计 */}
      <div className="border-t border-gray-700/40 px-4 py-2 flex-shrink-0">
        <div className="flex items-center justify-between text-[10px] text-gray-500">
          <span>共 {functions.length} 个函数</span>
          <span>显示 {visibleCount} / {functions.length}</span>
        </div>
      </div>
    </div>
  );
}
