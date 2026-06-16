import { useEffect, useRef } from 'react';
import { useAppStore, initStore } from '@/store/use-app-store';
import { parseShareUrl } from '@/utils';
import ExpressionEditor from '@/components/ExpressionEditor';
import ParameterSliders from '@/components/ParameterSliders';
import FunctionList from '@/components/FunctionList';
import View2D from '@/components/View2D';
import View3D from '@/components/View3D';
import AnalysisPanel from '@/components/AnalysisPanel';
import PresetLibrary from '@/components/PresetLibrary';
import Toolbar from '@/components/Toolbar';
import AnimationControls from '@/components/AnimationControls';

export default function Home() {
  const initializedRef = useRef(false);
  const viewMode = useAppStore((s) => s.viewState.mode);
  const selectedFunctionId = useAppStore.getState().selectedFunctionId;
  const showPresets = useAppStore((s) => s.uiState.showPresets);
  const showAnalysis = useAppStore((s) => s.uiState.showAnalysis);
  const functions = useAppStore((s) => s.functions);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    initStore();

    const sharedState = parseShareUrl();
    if (sharedState) {
      useAppStore.setState({
        functions: sharedState.functions,
        parameters: sharedState.parameters,
        viewState: sharedState.viewState,
        renderOptions: sharedState.renderOptions,
      });
    }

    const currentState = useAppStore.getState();
    if (!currentState.selectedFunctionId && currentState.functions.length > 0) {
      useAppStore.setState({ selectedFunctionId: currentState.functions[0].id });
    }

    const handleHashChange = () => {
      const shared = parseShareUrl();
      if (shared) {
        useAppStore.setState({
          functions: shared.functions,
          parameters: shared.parameters,
          viewState: shared.viewState,
          renderOptions: shared.renderOptions,
        });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const currentFn = functions.find((f) => f.id === selectedFunctionId);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0a0e1a] text-gray-200 overflow-hidden select-none">
      <div className="flex-none h-14 border-b border-[#1e3a5f]/60 bg-gradient-to-r from-[#0a0e1a] via-[#0d1424] to-[#0a0e1a]">
        <Toolbar />
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        <PresetLibrary />

        <div
          className={`flex-none transition-all duration-300 ease-out overflow-y-auto overflow-x-hidden border-r border-[#1e3a5f]/60 bg-[#0d1424]/80 backdrop-blur-sm ${
            showPresets ? 'w-[320px]' : 'w-[320px]'
          }`}
          style={{ zIndex: 10 }}
        >
          <div className="p-4 space-y-5 pb-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <div className="w-1 h-5 bg-gradient-to-b from-[#00e5a0] to-[#00b3d4] rounded-full"></div>
                <h2 className="text-sm font-semibold text-[#00e5a0] tracking-wide">函数列表</h2>
                <span className="ml-auto text-xs text-gray-500">{functions.length} 个</span>
              </div>
              <FunctionList />
            </div>

            {currentFn && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <div className="w-1 h-5 bg-gradient-to-b from-[#4fc3f7] to-[#80deea] rounded-full"></div>
                  <h2 className="text-sm font-semibold text-[#4fc3f7] tracking-wide">表达式编辑</h2>
                </div>
                <ExpressionEditor functionId={currentFn.id} />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <div className="w-1 h-5 bg-gradient-to-b from-[#ffe082] to-[#ffca28] rounded-full"></div>
                <h2 className="text-sm font-semibold text-[#ffd54f] tracking-wide">参数控制</h2>
              </div>
              <ParameterSliders />
            </div>
          </div>
        </div>

        <div className="flex-1 relative overflow-hidden">
          {viewMode === '2d' ? <View2D /> : <View3D />}

          <AnimationControls />

          <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/40 backdrop-blur-sm border border-[#1e3a5f]/50 text-xs text-gray-400 font-mono">
            <span className="text-[#00e5a0]">●</span> 数学函数可视化实验室
            <span className="mx-2 text-gray-600">|</span>
            <span>模式: {viewMode.toUpperCase()}</span>
            <span className="mx-2 text-gray-600">|</span>
            <span>函数: {functions.filter(f => f.visible).length}/{functions.length}</span>
          </div>
        </div>
      </div>

      <AnalysisPanel />
    </div>
  );
}
