## 1. 架构设计

```mermaid
graph TB
    subgraph "前端应用 (React + Vite)"
        A["监控大屏页面 (Home.tsx)"]
        B["时间轴组件 (TimelineSlider.tsx)"]
        C["笼舍卡片组件 (CageCard.tsx)"]
        D["活动曲线组件 (ActivityChart.tsx)"]
        E["侧边栏详情组件 (DetailSidebar.tsx)"]
        F["状态管理 (Zustand store)"]
        G["Mock数据生成器"]
        H["异常检测算法工具"]
    end
    F --> A
    G --> F
    H --> F
    A --> B
    A --> C
    C --> D
    A --> E
```

## 2. 技术描述

- **前端框架**：React@18.3.1 + TypeScript@5.8
- **构建工具**：Vite@6.3
- **样式方案**：TailwindCSS@3.4（自定义森林绿主题色）
- **状态管理**：Zustand@5.0
- **图标库**：lucide-react@0.511
- **后端**：无（纯前端Mock数据）
- **数据可视化**：原生SVG绘制活动曲线（无需额外图表库）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 监控大屏主页（默认路由，承载全部功能） |

## 4. 数据模型

### 4.1 核心类型定义

```typescript
// 单条传感记录（每5分钟一条）
interface SensorRecord {
  id: string;
  timestamp: number;        // Unix时间戳（毫秒）
  activityIndex: number;    // 活动指数 0-100
  feedingMark: boolean;     // 进食标记
  socialInteraction: number;// 社交互动次数
  isAbnormal: boolean;      // 是否异常点
}

// 笼舍信息
interface Cage {
  id: string;
  name: string;             // 笼舍编号如 "A1"
  species: string;          // 物种名称如 "川金丝猴"
  emoji: string;            // 动物表情符号
  sevenDayAvgActivity: number; // 近7日活动均值
  records: SensorRecord[];  // 当日传感记录
  hasAlert: boolean;        // 是否有告警
  isFalsePositive: boolean; // 是否已标记误报
  alertStartIndex?: number; // 告警起始记录索引
}

// 时间轴选择范围
interface TimeRange {
  startHour: number;        // 0-24
  endHour: number;          // 0-24
}

// 侧栏详情状态
interface SidebarState {
  isOpen: boolean;
  cageId: string | null;
  recordIndex: number | null;  // 选中的记录索引
}

// 全局Store
interface MonitorStore {
  cages: Cage[];
  timeRange: TimeRange;
  sidebar: SidebarState;
  setTimeRange: (range: TimeRange) => void;
  openSidebar: (cageId: string, recordIndex: number) => void;
  closeSidebar: () => void;
  markFalsePositive: (cageId: string) => void;
  detectAnomalies: (cage: Cage) => boolean;
}
```

### 4.2 异常检测算法

**规则**：当某物种连续3个采样点活动指数 < 其近7日均值 × 40% 时，触发告警。

```typescript
function detectAnomalies(cage: Cage): { hasAlert: boolean; alertStartIndex?: number } {
  const threshold = cage.sevenDayAvgActivity * 0.4;
  let consecutiveLow = 0;
  let startIdx = -1;
  
  for (let i = 0; i < cage.records.length; i++) {
    if (cage.records[i].activityIndex < threshold) {
      if (consecutiveLow === 0) startIdx = i;
      consecutiveLow++;
      if (consecutiveLow >= 3) {
        return { hasAlert: true, alertStartIndex: startIdx };
      }
    } else {
      consecutiveLow = 0;
      startIdx = -1;
    }
  }
  return { hasAlert: false };
}
```

## 5. 组件结构

```
src/
├── pages/
│   └── Home.tsx                  # 监控大屏主页（布局容器）
├── components/
│   ├── TimelineSlider.tsx        # 顶部时间轴滑块
│   ├── CageCard.tsx              # 笼舍卡片
│   ├── ActivityChart.tsx         # SVG活动曲线图
│   ├── DetailSidebar.tsx         # 右侧详情侧栏
│   └── SensorRecordItem.tsx      # 单条传感记录展示
├── store/
│   └── useMonitorStore.ts        # Zustand状态管理
├── data/
│   └── mockData.ts               # Mock数据生成器
├── utils/
│   └── anomalyDetection.ts       # 异常检测算法
└── types/
    └── index.ts                  # TypeScript类型定义
```
