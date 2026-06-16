import { useState, useRef, useEffect } from 'react';
import {
  Square,
  Box,
  Grid3X3,
  MoveUpRight,
  FunctionSquare,
  Calculator,
  AlertTriangle,
  LineChart,
  Palette,
  Camera,
  FileImage,
  Share2,
  RotateCcw,
  RefreshCcw,
  Check,
  Copy,
  X,
  Layers,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { generateShareUrl } from '@/utils';
import { exportToSVG } from '@/renderer2d/svg-exporter';
import type { ColorMap } from '@/types';
import { cn } from '@/lib/utils';

const COLOR_MAPS: { value: ColorMap; label: string; gradient: string }[] = [
  { value: 'viridis', label: 'Viridis', gradient: 'from-emerald-400 via-teal-500 to-blue-600' },
  { value: 'plasma', label: 'Plasma', gradient: 'from-fuchsia-500 via-purple-500 to-amber-400' },
  { value: 'coolwarm', label: 'CoolWarm', gradient: 'from-blue-500 via-purple-400 to-red-500' },
  { value: 'inferno', label: 'Inferno', gradient: 'from-amber-500 via-red-600 to-slate-900' },
  { value: 'magma', label: 'Magma', gradient: 'from-fuchsia-600 via-red-600 to-amber-300' },
  { value: 'cividis', label: 'Cividis', gradient: 'from-slate-600 via-yellow-600 to-yellow-200' },
];

interface ToolbarProps {
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

export default function Toolbar({ canvasRef }: ToolbarProps) {
  const {
    viewState,
    renderOptions,
    functions,
    parameters,
    setViewMode,
    setRenderOption,
    setColorMap,
    resetView,
    resetAll,
  } = useAppStore();

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  const is2D = viewState.mode === '2d';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const findCanvas = (): HTMLCanvasElement | null => {
    if (canvasRef?.current) return canvasRef.current;
    return document.querySelector('canvas');
  };

  const handleScreenshot = () => {
    const canvas = findCanvas();
    if (!canvas) {
      showToast('未找到画布元素');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `mathviz-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      showToast('截图已保存为 PNG');
    } catch (e) {
      showToast('截图失败：画布可能被污染');
    }
  };

  const handleExportSVG = () => {
    if (!is2D) {
      showToast('SVG 导出仅支持 2D 模式');
      return;
    }
    const canvas = findCanvas();
    const width = canvas?.width || 1200;
    const height = canvas?.height || 800;

    try {
      const svgData = exportToSVG(
        functions.map((f) => ({
          points: [],
          color: f.color,
          lineWidth: f.lineWidth,
        })),
        viewState.xRange,
        viewState.yRange,
        width,
        height
      );

      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `mathviz-${Date.now()}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      showToast('SVG 文件已导出');
    } catch (e) {
      showToast('SVG 导出失败');
    }
  };

  const handleShare = async () => {
    try {
      const url = generateShareUrl({
        functions,
        parameters,
        viewState,
        renderOptions,
      });
      await navigator.clipboard.writeText(url);
      showToast('分享链接已复制到剪贴板');
    } catch (e) {
      showToast('复制链接失败');
    }
  };

  const handleResetAll = () => {
    resetAll();
    setShowResetConfirm(false);
    showToast('已全部重置');
  };

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-30 h-16 bg-slate-900/90 backdrop-blur-md border-b border-cyan-500/20">
        <div className="h-full max-w-[1600px] mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="flex bg-slate-800/80 rounded-xl p-1 border border-slate-700/60">
                <button
                  onClick={() => setViewMode('2d')}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    is2D
                      ? 'bg-gradient-to-r from-cyan-500/30 to-blue-500/30 text-cyan-100 border border-cyan-500/40 shadow-md shadow-cyan-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
                  )}
                >
                  <Square size={16} />
                  2D 视图
                </button>
                <button
                  onClick={() => setViewMode('3d')}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    !is2D
                      ? 'bg-gradient-to-r from-indigo-500/30 to-purple-500/30 text-indigo-100 border border-indigo-500/40 shadow-md shadow-indigo-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
                  )}
                >
                  <Box size={16} />
                  3D 视图
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-slate-800/60 rounded-xl px-2 py-1.5 border border-slate-700/50">
              {is2D ? (
                <>
                  <ToggleOption
                    icon={Grid3X3}
                    label="网格"
                    active={renderOptions.showGrid}
                    onChange={(v) => setRenderOption('showGrid', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={MoveUpRight}
                    label="坐标轴"
                    active={renderOptions.showAxes}
                    onChange={(v) => setRenderOption('showAxes', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={FunctionSquare}
                    label="导数"
                    active={renderOptions.showDerivative}
                    onChange={(v) => setRenderOption('showDerivative', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={Calculator}
                    label="积分"
                    active={renderOptions.showIntegral}
                    onChange={(v) => setRenderOption('showIntegral', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={AlertTriangle}
                    label="渐近线"
                    active={renderOptions.showAsymptotes}
                    onChange={(v) => setRenderOption('showAsymptotes', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={LineChart}
                    label="等高线"
                    active={renderOptions.showContour}
                    onChange={(v) => setRenderOption('showContour', v)}
                  />
                </>
              ) : (
                <>
                  <ToggleOption
                    icon={Grid3X3}
                    label="网格"
                    active={renderOptions.showGrid}
                    onChange={(v) => setRenderOption('showGrid', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={MoveUpRight}
                    label="坐标轴"
                    active={renderOptions.showAxes}
                    onChange={(v) => setRenderOption('showAxes', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={LineChart}
                    label="等高投影"
                    active={renderOptions.showContourProjection}
                    onChange={(v) => setRenderOption('showContourProjection', v)}
                  />
                  <Divider />
                  <ToggleOption
                    icon={Layers}
                    label="线框"
                    active={renderOptions.wireframe}
                    onChange={(v) => setRenderOption('wireframe', v)}
                  />
                </>
              )}
            </div>

            <div className="relative" ref={colorPickerRef}>
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/60 border border-slate-700/50 hover:border-cyan-500/30 transition-colors group"
              >
                <Palette size={16} className="text-cyan-400" />
                <span className="text-xs text-slate-300">配色</span>
                <div className={cn(
                  'w-16 h-3 rounded-full bg-gradient-to-r',
                  COLOR_MAPS.find((c) => c.value === renderOptions.colorMap)?.gradient || COLOR_MAPS[0].gradient
                )} />
              </button>

              {showColorPicker && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 bg-slate-800/95 backdrop-blur-md rounded-xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 p-2 z-50">
                  {COLOR_MAPS.map((cm) => (
                    <button
                      key={cm.value}
                      onClick={() => {
                        setColorMap(cm.value);
                        setShowColorPicker(false);
                      }}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all',
                        renderOptions.colorMap === cm.value
                          ? 'bg-cyan-500/15 border border-cyan-500/30'
                          : 'hover:bg-slate-700/50 border border-transparent'
                      )}
                    >
                      <div className={cn(
                        'flex-1 h-5 rounded-md bg-gradient-to-r',
                        cm.gradient
                      )} />
                      <span className="text-xs text-slate-300 w-16 text-right">{cm.label}</span>
                      {renderOptions.colorMap === cm.value && (
                        <Check size={14} className="text-cyan-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <ToolbarButton
              icon={Camera}
              label="截图"
              onClick={handleScreenshot}
              variant="primary"
            />
            <ToolbarButton
              icon={FileImage}
              label="SVG"
              onClick={handleExportSVG}
              disabled={!is2D}
            />
            <ToolbarButton
              icon={Share2}
              label="分享"
              onClick={handleShare}
              iconActive={Copy}
            />
            <ToolbarButton
              icon={RotateCcw}
              label="视角"
              onClick={() => {
                resetView();
                showToast('视角已重置');
              }}
            />
            <ToolbarButton
              icon={RefreshCcw}
              label="重置"
              onClick={() => setShowResetConfirm(true)}
              variant="danger"
            />
          </div>
        </div>
      </div>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-slate-900/95 backdrop-blur-md rounded-2xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/20 w-[400px] p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle size={24} className="text-red-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-slate-100 font-semibold text-lg mb-1">确认全部重置？</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  此操作将清除所有函数、参数、视角和渲染设置，恢复到初始状态。该操作不可撤销。
                </p>
              </div>
              <button
                onClick={() => setShowResetConfirm(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors border border-slate-700"
              >
                取消
              </button>
              <button
                onClick={handleResetAll}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white text-sm font-medium transition-all shadow-lg shadow-red-500/20 border border-red-500/30"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom duration-300">
          <div className="bg-slate-800/95 backdrop-blur-md border border-cyan-500/30 rounded-xl px-5 py-3 shadow-2xl shadow-cyan-500/10 flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
              <Check size={14} className="text-emerald-400" />
            </div>
            <span className="text-slate-200 text-sm">{toast}</span>
          </div>
        </div>
      )}
    </>
  );
}

interface ToggleOptionProps {
  icon: typeof Grid3X3;
  label: string;
  active: boolean;
  onChange: (v: boolean) => void;
}

function ToggleOption({ icon: Icon, label, active, onChange }: ToggleOptionProps) {
  return (
    <button
      onClick={() => onChange(!active)}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all',
        active
          ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40 border border-transparent'
      )}
      title={label}
    >
      <Icon size={14} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-slate-700/60 mx-0.5" />;
}

interface ToolbarButtonProps {
  icon: typeof Camera;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'primary' | 'danger';
  iconActive?: typeof Camera;
}

function ToolbarButton({ icon: Icon, label, onClick, disabled, variant = 'default', iconActive }: ToolbarButtonProps) {
  const baseClasses = cn(
    'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all border',
    disabled && 'opacity-40 cursor-not-allowed',
    !disabled && 'hover:-translate-y-0.5 active:translate-y-0'
  );

  const variantClasses = {
    default: cn(
      'bg-slate-800/60 border-slate-700/50 text-slate-300',
      !disabled && 'hover:bg-slate-700/60 hover:border-slate-600 hover:text-slate-100'
    ),
    primary: cn(
      'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-cyan-500/40 text-cyan-100',
      !disabled && 'hover:from-cyan-500/30 hover:to-blue-500/30 shadow-md shadow-cyan-500/10'
    ),
    danger: cn(
      'bg-slate-800/60 border-slate-700/50 text-slate-300',
      !disabled && 'hover:bg-red-500/15 hover:border-red-500/40 hover:text-red-300'
    ),
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(baseClasses, variantClasses[variant])}
      title={label}
    >
      {iconActive ? <Icon size={15} className={cn(disabled && 'text-slate-500')} /> : <Icon size={15} />}
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}
