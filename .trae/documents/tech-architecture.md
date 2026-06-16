## 1. 架构设计

```mermaid
graph TB
    subgraph "前端应用"
        UI["交互控制层<br/>React UI Components"]
        Store["状态管理<br/>Zustand Store"]
        Expr["表达式引擎<br/>src/engine/"]
        Sample["采样网格<br/>src/sampling/"]
        R2D["2D 渲染器<br/>src/renderer2d/"]
        R3D["3D 渲染器<br/>src/renderer3d/"]
        Num["数值分析<br/>src/analysis/"]
        Preset["示例库<br/>src/presets/"]
        Worker["Web Worker<br/>src/workers/"]
    end

    UI --> Store
    Store --> Expr
    Expr --> Sample
    Sample --> R2D
    Sample --> R3D
    Store --> Num
    Num --> R2D
    Num --> R3D
    Sample --> Worker
    Expr --> Worker
    Preset --> Store
    R2D --> UI
    R3D --> UI
```

## 2. 技术说明

- **前端框架**：React 18 + TypeScript + Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **2D 渲染**：Canvas 2D API（曲线、等高线、坐标轴）
- **3D 渲染**：原生 WebGL 2（曲面、光照、配色映射）
- **后台计算**：Web Worker（表达式批量求值、采样网格生成）
- **图标**：lucide-react
- **无后端**：纯前端应用，所有计算在浏览器完成

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主界面，包含表达式输入、2D/3D 视图、数值分析、示例库 |

单页应用，通过组件状态切换 2D/3D 视图和面板，无需多路由。

## 4. 模块拆分与目录结构

```
src/
├── engine/                    # 表达式解析与求值引擎
│   ├── tokenizer.ts           # 词法分析器：输入字符串 → Token 流
│   ├── parser.ts              # 语法分析器：Token 流 → AST
│   ├── evaluator.ts           # 求值器：AST + 变量绑定 → 数值结果
│   ├── ast-types.ts           # AST 节点类型定义
│   ├── token-types.ts         # Token 类型定义
│   ├── math-functions.ts      # 内置数学函数库（sin, cos, ln, abs 等）
│   └── error-types.ts         # 错误类型与位置信息
│
├── sampling/                  # 采样网格生成
│   ├── adaptive-grid.ts       # 自适应采样：根据函数变化率递归细分
│   ├── uniform-grid.ts        # 均匀采样网格
│   ├── parametric-sampler.ts  # 参数方程采样器
│   ├── polar-sampler.ts       # 极坐标采样器
│   ├── implicit-sampler.ts    # 隐函数等高线采样（Marching Squares）
│   └── grid-types.ts          # 网格数据类型定义
│
├── renderer2d/                # 2D 渲染
│   ├── canvas-renderer.ts     # Canvas 2D 主渲染器
│   ├── curve-drawer.ts        # 函数曲线绘制
│   ├── contour-drawer.ts      # 等高线绘制（Marching Squares 可视化）
│   ├── axis-drawer.ts         # 坐标轴与网格绘制
│   ├── derivative-visual.ts   # 导数/积分可视化
│   ├── asymptote-drawer.ts    # 渐近线绘制
│   ├── coordinate-picker.ts   # 坐标拾取
│   └── svg-exporter.ts        # SVG 导出
│
├── renderer3d/                # 3D 渲染
│   ├── webgl-renderer.ts      # WebGL 主渲染器
│   ├── surface-mesh.ts        # 曲面网格生成与法线计算
│   ├── shader-program.ts      # 着色器编译与链接
│   ├── color-mapping.ts       # 配色映射（viridis, plasma 等）
│   ├── lighting.ts            # 光照模型（Phong）
│   ├── camera-controller.ts   # 轨道相机控制（旋转/缩放/平移）
│   ├── contour-projection.ts  # 等高线投影到底面
│   ├── section-cutter.ts      # 剖切截面
│   └── shaders/               # GLSL 着色器源码
│       ├── vertex.glsl        # 顶点着色器
│       └── fragment.glsl      # 片段着色器
│
├── analysis/                  # 数值分析
│   ├── root-finder.ts         # 零点求解（牛顿法/二分法）
│   ├── extremum-finder.ts     # 极值求解
│   ├── intersection-finder.ts # 交点求解
│   ├── tangent-normal.ts      # 切线与法线计算
│   ├── integral.ts            # 数值积分（Simpson 法则）
│   ├── volume.ts              # 旋转体体积估算
│   └── animator.ts            # 参数动画控制
│
├── workers/                   # Web Worker
│   ├── compute-worker.ts      # 计算 Worker（表达式批量求值+采样）
│   └── worker-bridge.ts       # 主线程与 Worker 通信桥
│
├── presets/                   # 示例库
│   ├── curves.ts              # 经典曲线预设（心形线、玫瑰线、螺旋线等）
│   ├── surfaces.ts            # 经典曲面预设（Möbius、Klein 瓶等）
│   └── preset-types.ts        # 预设类型定义
│
├── components/                # React UI 组件
│   ├── App.tsx                # 应用根组件
│   ├── ExpressionEditor.tsx   # 表达式编辑器（含语法高亮与错误定位）
│   ├── ParameterSliders.tsx   # 参数滑块组
│   ├── FunctionList.tsx       # 函数列表管理
│   ├── View2D.tsx             # 2D 视图容器
│   ├── View3D.tsx             # 3D 视图容器
│   ├── AnalysisPanel.tsx      # 数值分析面板
│   ├── PresetLibrary.tsx      # 预设示例库
│   ├── Toolbar.tsx            # 工具栏（截图/分享/全屏）
│   └── AnimationControls.tsx  # 动画播放控制
│
├── store/                     # Zustand 状态管理
│   └── use-app-store.ts       # 全局状态：函数列表、参数值、视图状态等
│
├── hooks/                     # 自定义 Hooks
│   ├── use-expression.ts      # 表达式解析与求值 Hook
│   ├── use-renderer2d.ts      # 2D 渲染 Hook
│   ├── use-renderer3d.ts      # 3D 渲染 Hook
│   └── use-animation.ts       # 动画帧循环 Hook
│
├── utils/                     # 工具函数
│   ├── url-codec.ts           # URL 参数编解码（分享链接）
│   ├── color-utils.ts         # 颜色工具
│   └── math-utils.ts          # 数学工具
│
├── types/                     # 全局类型定义
│   └── index.ts               # 公共类型
│
├── main.tsx                   # 应用入口
└── index.css                  # 全局样式 + Tailwind
```

## 5. 核心模块交互

### 5.1 表达式解析与求值引擎

```
输入字符串 → Tokenizer(词法分析) → Token 流 → Parser(语法分析) → AST → Evaluator(求值) → 数值
```

- **Tokenizer**：识别数字、运算符、函数名、变量名、括号，记录位置信息用于错误定位
- **Parser**：递归下降解析，支持运算符优先级、函数调用、隐式乘法（2x → 2*x）
- **Evaluator**：遍历 AST，代入变量值求值，支持自定义参数
- **内置函数**：sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, ln, log, exp, sqrt, abs, floor, ceil, sign, max, min
- **常量**：pi, e

### 5.2 采样网格生成

- **均匀网格**：给定范围与精度，生成等距采样点
- **自适应网格**：初始粗采样 → 检测相邻点函数值差异 → 差异超阈值处递归细分
- **参数采样**：对 t∈[t_min, t_max] 或 (u,v)∈[u_min,u_max]×[v_min,v_max] 均匀/自适应采样
- **极坐标采样**：对 θ∈[0, 2π] 采样，转换为笛卡尔坐标
- **隐函数采样**：在矩形区域上密集采样，使用 Marching Squares 提取零等值线

### 5.3 性能降级策略

| 场景 | 策略 | 阈值 |
|------|------|------|
| 采样点过多 | 自动降低细分精度 | >100,000 点 |
| 帧率过低 | 减少采样密度 | FPS < 30 |
| 3D 渲染卡顿 | 先低精度预览再渐进精化 | 首帧 > 100ms |
| 表达式求值慢 | 批量计算移入 Web Worker | 单次 > 16ms |

## 6. 数据模型

### 6.1 核心数据类型

```typescript
interface FunctionEntry {
  id: string;
  type: 'cartesian' | 'parametric' | 'polar' | 'implicit' | 'surface' | 'parametric-surface';
  expression: string;
  color: string;
  visible: boolean;
  ast: ASTNode | null;
  error: ParseError | null;
}

interface ParameterDef {
  name: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

interface ViewState {
  mode: '2d' | '3d';
  xRange: [number, number];
  yRange: [number, number];
  zRange: [number, number];
  cameraPosition: [number, number, number];
}

interface AnalysisResult {
  zeros: { x: number; y: number }[];
  extrema: { x: number; y: number; type: 'max' | 'min' }[];
  intersections: { x: number; y: number }[];
  tangentLine?: { point: [number, number]; slope: number };
  areaUnderCurve?: number;
  volumeOfRevolution?: number;
}

interface ParseError {
  message: string;
  position: { line: number; column: number };
  length: number;
}
```
