import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Search, Grid3X3, Box, Layers, Sparkles } from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { CURVE_PRESETS, SURFACE_PRESETS, type PresetEntry } from '@/presets';
import { cn } from '@/lib/utils';

const PRESET_ICONS: Record<string, string> = {
  polar: '🌀',
  parametric: '📈',
  cartesian: '📉',
  implicit: '🔲',
  surface: '⛰️',
  'parametric-surface': '🎭',
};

const TYPE_LABELS: Record<string, string> = {
  polar: '极坐标',
  parametric: '参数曲线',
  cartesian: '笛卡尔',
  implicit: '隐式',
  surface: '显式曲面',
  'parametric-surface': '参数曲面',
};

type CategoryType = 'all' | 'curves' | 'surfaces';

export default function PresetLibrary() {
  const {
    uiState,
    togglePresets,
    setPresetsCategory,
    loadPreset,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');

  const isOpen = uiState.showPresets;
  const category: CategoryType = uiState.presetsCategory as CategoryType;

  const filteredPresets = useMemo(() => {
    let presets: PresetEntry[] = [];

    switch (category) {
      case 'curves':
        presets = CURVE_PRESETS;
        break;
      case 'surfaces':
        presets = SURFACE_PRESETS;
        break;
      case 'all':
      default:
        presets = [...CURVE_PRESETS, ...SURFACE_PRESETS];
        break;
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      presets = presets.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.expression.toLowerCase().includes(query)
      );
    }

    return presets;
  }, [category, searchQuery]);

  const groupedPresets = useMemo(() => {
    const grouped: Record<string, PresetEntry[]> = {
      curve: [],
      surface: [],
    };
    for (const p of filteredPresets) {
      if (grouped[p.category]) {
        grouped[p.category].push(p);
      }
    }
    return grouped;
  }, [filteredPresets]);

  const handleLoadPreset = (preset: PresetEntry) => {
    loadPreset(preset);
    if (isOpen) togglePresets();
  };

  const categories: { key: CategoryType; label: string; icon: typeof Layers }[] = [
    { key: 'all', label: '全部', icon: Layers },
    { key: 'curves', label: '曲线', icon: Grid3X3 },
    { key: 'surfaces', label: '曲面', icon: Box },
  ];

  return (
    <div className={cn(
      'fixed left-0 top-0 h-full transition-all duration-300 z-40',
      isOpen ? 'w-[min(420px,92vw)]' : 'w-12'
    )}>
      <div className="h-full bg-slate-900/95 backdrop-blur-md border-r border-cyan-500/30 flex flex-col shadow-2xl shadow-cyan-500/10">
        <div className="flex items-stretch border-b border-cyan-500/20 min-h-[52px]">
          <button
            onClick={togglePresets}
            className={cn(
              'flex items-center justify-center transition-colors shrink-0',
              isOpen
                ? 'w-12 hover:bg-slate-800/60 border-r border-slate-800'
                : 'w-full hover:bg-slate-800/60'
            )}
            title={isOpen ? '收起预设库' : '展开预设库'}
          >
            {isOpen ? (
              <ChevronLeft size={20} className="text-cyan-400" />
            ) : (
              <div className="flex flex-col items-center gap-1 py-3">
                <Sparkles size={20} className="text-cyan-400" />
                <ChevronRight size={16} className="text-cyan-500/60" />
              </div>
            )}
          </button>

          {isOpen && (
            <div className="flex-1 flex items-center px-4 gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shrink-0">
                <Sparkles size={18} className="text-white" />
              </div>
              <div>
                <h3 className="text-cyan-100 font-semibold text-sm">预设示例库</h3>
                <p className="text-cyan-400/60 text-[11px]">
                  共 {CURVE_PRESETS.length + SURFACE_PRESETS.length} 个示例
                </p>
              </div>
            </div>
          )}
        </div>

        {isOpen && (
          <>
            <div className="px-4 pt-4">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索预设名称或描述..."
                  className="w-full bg-slate-800/80 border border-slate-700 focus:border-cyan-500/50 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="px-4 pt-3">
              <div className="flex bg-slate-800/60 rounded-xl p-1">
                {categories.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setPresetsCategory(key)}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all',
                      category === key
                        ? 'bg-gradient-to-r from-cyan-500/30 to-blue-500/30 text-cyan-200 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
                    )}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {Object.entries(groupedPresets).map(([groupKey, groupPresets]) => {
                if (groupPresets.length === 0) return null;
                const isCurveGroup = groupKey === 'curve';
                return (
                  <div key={groupKey}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={cn(
                        'w-1 h-5 rounded-full',
                        isCurveGroup ? 'bg-gradient-to-b from-emerald-400 to-teal-500' : 'bg-gradient-to-b from-indigo-400 to-purple-500'
                      )} />
                      <h4 className={cn(
                        'text-xs font-semibold uppercase tracking-wider',
                        isCurveGroup ? 'text-emerald-300/80' : 'text-indigo-300/80'
                      )}>
                        {isCurveGroup ? '曲线预设' : '曲面预设'}
                        <span className="ml-2 text-slate-500 normal-case tracking-normal">({groupPresets.length})</span>
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {groupPresets.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => handleLoadPreset(preset)}
                          className={cn(
                            'group relative text-left p-3 rounded-xl transition-all duration-200',
                            'bg-slate-800/50 hover:bg-slate-800',
                            'border border-slate-700/60 hover:border-cyan-500/40',
                            'hover:shadow-lg hover:shadow-cyan-500/5 hover:-translate-y-0.5'
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div className={cn(
                              'w-10 h-10 shrink-0 rounded-lg flex items-center justify-center text-xl',
                              'bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600/50',
                              'group-hover:from-cyan-500/20 group-hover:to-blue-500/20 group-hover:border-cyan-500/30',
                              'transition-all'
                            )}>
                              {PRESET_ICONS[preset.type] || '✨'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="text-slate-100 text-sm font-semibold mb-1 truncate group-hover:text-cyan-200 transition-colors">
                                {preset.name}
                              </h5>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className={cn(
                                  'px-1.5 py-0.5 rounded text-[10px] font-medium',
                                  isCurveGroup
                                    ? 'bg-emerald-500/15 text-emerald-300/90 border border-emerald-500/20'
                                    : 'bg-indigo-500/15 text-indigo-300/90 border border-indigo-500/20'
                                )}>
                                  {TYPE_LABELS[preset.type] || preset.type}
                                </span>
                                {preset.parameters && preset.parameters.length > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-300/80 border border-amber-500/20">
                                    {preset.parameters.length} 参数
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-400/80 text-[11px] leading-relaxed line-clamp-2">
                                {preset.description}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-700/50">
                            <code className="text-[10px] text-cyan-400/70 font-mono truncate block">
                              {preset.expression.slice(0, 45)}{preset.expression.length > 45 ? '...' : ''}
                            </code>
                          </div>

                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-6 h-6 rounded-md bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center">
                              <span className="text-cyan-300 text-[10px]">▶</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}

              {filteredPresets.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800/60 flex items-center justify-center">
                    <Search size={28} className="text-slate-600" />
                  </div>
                  <p className="text-slate-400 text-sm">未找到匹配的预设</p>
                  <p className="text-slate-500 text-xs mt-1">尝试使用其他关键词搜索</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
