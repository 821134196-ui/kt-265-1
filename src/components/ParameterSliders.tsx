import { useState, useEffect, useRef } from 'react';
import { useAppStore } from '@/store/use-app-store';
import { useParameterAnimator } from '@/hooks/use-animation';
import type { ParameterDef } from '@/types';
import { cn } from '@/lib/utils';

// 单个参数滑块组件
function ParameterItem({
  param,
  onValueChange,
  onRangeChange,
  onRename,
  onRemove,
  onAnimate,
  isAnimating,
}: {
  param: ParameterDef;
  onValueChange: (name: string, value: number) => void;
  onRangeChange: (name: string, min: number, max: number) => void;
  onRename: (oldName: string, newName: string) => void;
  onRemove: (name: string) => void;
  onAnimate: (name: string, from: number, to: number) => void;
  isAnimating: boolean;
}) {
  // 重命名状态
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameInput, setRenameInput] = useState(param.name);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // 数值编辑状态
  const [isEditingValue, setIsEditingValue] = useState(false);
  const [valueInput, setValueInput] = useState(String(param.value));
  const valueInputRef = useRef<HTMLInputElement>(null);

  // 范围编辑状态
  const [showRangeInput, setShowRangeInput] = useState(false);
  const [minInput, setMinInput] = useState(String(param.min));
  const [maxInput, setMaxInput] = useState(String(param.max));

  // 删除确认菜单
  const [showContextMenu, setShowContextMenu] = useState(false);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // 进入重命名时聚焦
  useEffect(() => {
    if (isRenaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [isRenaming]);

  // 进入数值编辑时聚焦
  useEffect(() => {
    if (isEditingValue && valueInputRef.current) {
      valueInputRef.current.focus();
      valueInputRef.current.select();
    }
  }, [isEditingValue]);

  // 同步参数值变化到输入框
  useEffect(() => {
    if (!isEditingValue) {
      setValueInput(formatNumber(param.value));
    }
  }, [param.value, isEditingValue]);

  // 同步范围变化
  useEffect(() => {
    setMinInput(String(param.min));
    setMaxInput(String(param.max));
  }, [param.min, param.max]);

  // 点击外部关闭右键菜单
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setShowContextMenu(false);
      }
    };
    if (showContextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showContextMenu]);

  // 格式化数字显示
  const formatNumber = (n: number): string => {
    if (Number.isInteger(n)) return String(n);
    return n.toFixed(2).replace(/\.?0+$/, '');
  };

  // 提交重命名
  const commitRename = () => {
    const trimmed = renameInput.trim();
    if (trimmed && trimmed !== param.name) {
      onRename(param.name, trimmed);
    } else {
      setRenameInput(param.name);
    }
    setIsRenaming(false);
  };

  // 提交数值编辑
  const commitValueEdit = () => {
    const parsed = parseFloat(valueInput);
    if (!isNaN(parsed)) {
      onValueChange(param.name, parsed);
    }
    setIsEditingValue(false);
  };

  // 提交范围编辑
  const commitRange = () => {
    const min = parseFloat(minInput);
    const max = parseFloat(maxInput);
    if (!isNaN(min) && !isNaN(max) && min < max) {
      onRangeChange(param.name, min, max);
    }
    setShowRangeInput(false);
  };

  // 滑块值变化
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onValueChange(param.name, val);
  };

  return (
    <div className="relative rounded-xl border border-gray-700/40 bg-[#0d1322]/70 p-3 transition-all duration-200 hover:border-gray-600/60">
      {/* 参数名 + 操作按钮行 */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* 动画播放按钮 */}
          <button
            onClick={() => {
              if (isAnimating) return;
              onAnimate(param.name, param.min, param.max);
            }}
            className={cn(
              'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg transition-all duration-200',
              isAnimating
                ? 'bg-[#00e5a0]/30 text-[#00e5a0] animate-pulse'
                : 'bg-gray-700/40 text-gray-400 hover:bg-[#00e5a0]/20 hover:text-[#00e5a0]'
            )}
            title={isAnimating ? '动画播放中...' : '播放动画'}
          >
            {isAnimating ? (
              <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          {/* 参数名（可双击重命名） */}
          {isRenaming ? (
            <input
              ref={renameInputRef}
              type="text"
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') {
                  setRenameInput(param.name);
                  setIsRenaming(false);
                }
              }}
              className="flex-1 min-w-0 rounded-md border border-[#00e5a0]/50 bg-[#0f1524] px-2 py-0.5 font-bold text-[#00e5a0] outline-none text-sm"
              spellCheck={false}
            />
          ) : (
            <span
              onDoubleClick={() => setIsRenaming(true)}
              onContextMenu={(e) => {
                e.preventDefault();
                setShowContextMenu(true);
              }}
              className="truncate cursor-pointer select-none font-bold text-[#00e5a0] text-sm hover:bg-[#00e5a0]/10 rounded px-1.5 py-0.5 transition-colors"
              title="双击重命名，右键删除"
            >
              {param.name}
            </span>
          )}
        </div>

        {/* 数值显示（可编辑） */}
        <div className="flex-shrink-0">
          {isEditingValue ? (
            <input
              ref={valueInputRef}
              type="number"
              step={param.step}
              value={valueInput}
              onChange={(e) => setValueInput(e.target.value)}
              onBlur={commitValueEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitValueEdit();
                if (e.key === 'Escape') setIsEditingValue(false);
              }}
              className="w-20 rounded-md border border-[#00e5a0]/50 bg-[#0f1524] px-2 py-0.5 text-right font-mono text-gray-100 outline-none text-xs"
              spellCheck={false}
            />
          ) : (
            <button
              onClick={() => {
                setValueInput(formatNumber(param.value));
                setIsEditingValue(true);
              }}
              className="w-20 rounded-md bg-gray-700/30 px-2 py-0.5 text-right font-mono text-xs text-gray-200 transition-colors hover:bg-gray-700/50 hover:text-white"
              title="点击编辑数值"
            >
              {formatNumber(param.value)}
            </button>
          )}
        </div>
      </div>

      {/* 滑块 + 范围按钮行 */}
      <div className="flex items-center gap-2">
        {/* 范围显示按钮 */}
        <button
          onClick={() => setShowRangeInput(!showRangeInput)}
          className="flex-shrink-0 rounded-md bg-gray-700/30 px-2 py-1 text-[10px] font-mono text-gray-400 transition-all hover:bg-gray-700/50 hover:text-gray-200"
          title="点击调整范围"
        >
          [{formatNumber(param.min)}, {formatNumber(param.max)}]
        </button>

        {/* 滑块 */}
        <input
          type="range"
          min={param.min}
          max={param.max}
          step={param.step}
          value={param.value}
          onChange={handleSliderChange}
          className={cn(
            'flex-1 h-1.5 appearance-none cursor-pointer rounded-full bg-gray-700/60',
            'accent-[#00e5a0]',
            'focus:outline-none focus:ring-2 focus:ring-[#00e5a0]/30 focus:ring-offset-0'
          )}
          style={{
            background: `linear-gradient(to right, #00e5a0 0%, #00e5a0 ${((param.value - param.min) / (param.max - param.min)) * 100}%, #374151 ${((param.value - param.min) / (param.max - param.min)) * 100}%, #374151 100%)`,
          }}
        />
      </div>

      {/* 范围输入框面板 */}
      {showRangeInput && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#0a0e1a]/80 p-2 border border-gray-700/50">
          <label className="text-[10px] text-gray-400">最小:</label>
          <input
            type="number"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="w-20 rounded-md border border-gray-600/50 bg-[#0f1524] px-2 py-0.5 text-xs font-mono text-gray-200 outline-none focus:border-[#00e5a0]/50"
          />
          <label className="text-[10px] text-gray-400">最大:</label>
          <input
            type="number"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="w-20 rounded-md border border-gray-600/50 bg-[#0f1524] px-2 py-0.5 text-xs font-mono text-gray-200 outline-none focus:border-[#00e5a0]/50"
          />
          <button
            onClick={commitRange}
            className="ml-auto rounded-md bg-[#00e5a0]/20 px-2 py-0.5 text-xs font-medium text-[#00e5a0] transition-colors hover:bg-[#00e5a0]/30 border border-[#00e5a0]/30"
          >
            确定
          </button>
        </div>
      )}

      {/* 右键菜单 */}
      {showContextMenu && (
        <div
          ref={contextMenuRef}
          className="absolute left-12 top-8 z-50 min-w-[120px] rounded-lg border border-gray-700/60 bg-[#111827] py-1 shadow-xl shadow-black/40"
        >
          <button
            onClick={() => {
              onRemove(param.name);
              setShowContextMenu(false);
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-red-400 transition-colors hover:bg-red-500/10"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
            删除参数
          </button>
        </div>
      )}
    </div>
  );
}

export default function ParameterSliders() {
  const parameters = useAppStore((s) => s.parameters);
  const setParameter = useAppStore((s) => s.setParameter);
  const setParameterRange = useAppStore((s) => s.setParameterRange);
  const removeParameter = useAppStore((s) => s.removeParameter);

  const { start, stop, isAnimating, animatingParam } = useParameterAnimator();

  // 重命名参数（实际上 store 没有 renameParameter，我们通过 remove+add 模拟，或者直接更新名称）
  const handleRename = (oldName: string, newName: string) => {
    const param = parameters.find((p) => p.name === oldName);
    if (!param || parameters.find((p) => p.name === newName)) return;
    // 注意：store 没有直接的重命名 API，这里假设可以通过 setParameter 等方式，
    // 但实际上需要直接操作 state，这里我们通过 useAppStore.setState 来实现
    useAppStore.setState((state) => ({
      parameters: state.parameters.map((p) =>
        p.name === oldName ? { ...p, name: newName } : p
      ),
    }));
  };

  // 处理动画启动
  const handleAnimate = (name: string, from: number, to: number) => {
    if (isAnimating && animatingParam === name) {
      stop();
      return;
    }
    start(name, from, to, 3000, (value) => {
      setParameter(name, value);
    });
  };

  return (
    <div className="rounded-xl border border-gray-700/40 bg-[#0d1322]/95 backdrop-blur-sm shadow-lg shadow-black/20">
      {/* 头部标题 */}
      <div className="flex items-center justify-between border-b border-gray-700/40 px-4 py-3">
        <h3 className="text-sm font-semibold text-[#00e5a0] flex items-center gap-2">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
          </svg>
          参数控制
        </h3>
        {isAnimating && (
          <button
            onClick={stop}
            className="flex items-center gap-1 rounded-md bg-red-500/20 px-2 py-1 text-[10px] font-medium text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-colors"
          >
            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" rx="1" />
            </svg>
            停止动画
          </button>
        )}
      </div>

      {/* 参数列表 */}
      <div className="p-3">
        {parameters.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-700/20">
              <svg className="h-6 w-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
            </div>
            <p className="text-xs text-gray-500">暂无参数</p>
            <p className="mt-1 text-[10px] text-gray-600">在表达式中使用变量即可自动创建参数</p>
          </div>
        ) : (
          <div className="space-y-2">
            {parameters.map((param) => (
              <ParameterItem
                key={param.name}
                param={param}
                onValueChange={setParameter}
                onRangeChange={setParameterRange}
                onRename={handleRename}
                onRemove={removeParameter}
                onAnimate={handleAnimate}
                isAnimating={isAnimating && animatingParam === param.name}
              />
            ))}
          </div>
        )}
      </div>

      {/* 底部统计 */}
      <div className="border-t border-gray-700/40 px-4 py-2">
        <p className="text-[10px] text-gray-500 text-center">
          共 {parameters.length} 个参数
        </p>
      </div>
    </div>
  );
}
