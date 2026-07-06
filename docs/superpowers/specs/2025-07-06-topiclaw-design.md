# TopicLaw — 自动驾驶 Topic 问题诊断 Web Agent 架构设计

> 版本: v1.0 | 日期: 2025-07-06 | 状态: Draft

## 1. 概述

### 1.1 项目定位

TopicLaw 是一个面向自动驾驶系统的 **AI 驱动 Topic 通信问题诊断平台**。用户上传 bag 录制文件并描述车辆异常症状（如"车辆偏左"、"急刹"），系统自动结合 bag 数据和模块代码/产物包的知识图谱，进行多跳根因追溯，输出结构化的诊断报告。

### 1.2 核心工作流

```
用户上传 bag + 描述症状
  → AI 理解症状，映射到技术域（topic 链路）
  → 知识图谱追溯数据流拓扑，生成诊断计划
  → 专项 Agent 并行/串行执行分析任务
  → 综合证据，定位根因模块/代码
  → 输出诊断报告 + 修复建议
```

### 1.3 分析能力矩阵

| 分析方式 | 数据源 | 能力 |
|---------|--------|------|
| 方式 1 | Bag 真实数据 | 丢帧检测、延迟计算、异常值检测、频率检测、交叉对比 |
| 方式 2 | 模块代码 | 静态数据流提取、topic pub/sub 声明解析 |
| 方式 3 (1+2) | Bag + 代码 | 运行时数据 + 代码逻辑联合分析，完整问题定位 |
| 方式 4 | 产物包 | 从产物包元数据提取 topic 注册表，反向查找代码版本 |
| 方式 5 (1+4) | Bag + 产物包 | 基于产物包版本的问题分析定位 |

### 1.4 系统约束

| 维度 | 参数 |
|------|------|
| 模块数量 | ~20 个 |
| 单模块 Topic 数 | 5-30 个 |
| Topic 通信系统 | 自研（非 ROS），暂不实现，仅架构设计 |
| 产物包格式 | 自研，包含代码版本、构建信息、topic 元数据，仅架构设计 |
| 用户角色 | 系统集成/测试工程师、模块开发工程师、运维/部署工程师 |
| 故障类型 | 丢帧、延迟异常、数据内容错误、时序问题、接口不匹配、模块逻辑 Bug |
| 交互模式 | 对话式 AI Agent — 用户描述症状，Agent 自动执行诊断链路 |

---

## 2. 整体架构

### 2.1 架构分层

```
┌─────────────────────────────────────────────────────────────────┐
│                      Frontend (Web UI)                           │
│  Chat Panel │ Bag Upload │ Topology Viz │ Diagnosis Report       │
└──────────────────────────┬──────────────────────────────────────┘
                           │ WebSocket + REST
┌──────────────────────────▼──────────────────────────────────────┐
│                     API Gateway                                  │
│          Session Mgmt │ Auth │ Rate Limit │ Route                │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                  Orchestrator Agent                              │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────┐   │
│  │ Symptom     │  │ Diagnosis    │  │ Report                │   │
│  │ Classifier  │──│ Planner      │──│ Synthesizer          │   │
│  └─────────────┘  └──────────────┘  └───────────────────────┘   │
└──────┬──────────────────┬──────────────────┬────────────────────┘
       │                  │                  │
┌──────▼──────┐  ┌────────▼───────┐  ┌───────▼──────────────┐
│ Bag Scanner │  │ Topology Agent │  │ Code/Artifact Agent  │
│ Agent       │  │                │  │                      │
│ ─────────── │  │ ────────────── │  │ ──────────────────── │
│ • 时序解析   │  │ • 模块-Topic   │  │ • 代码仓库索引        │
│ • 延迟计算   │  │   图谱查询      │  │ • 数据流语义分析      │
│ • 丢帧检测   │  │ • 上下游追溯    │  │ • 产物包反向查找      │
│ • 异常值检测 │  │ • Schema 比对  │  │ • Topic 定义提取      │
│ • 频率检测   │  │ • 影响分析     │  │ • 按模块可插拔扩展    │
│ • 交叉对比   │  │ • QoS 比对    │  │                      │
└──────┬──────┘  └────────┬───────┘  └───────┬──────────────┘
       │                  │                  │
       └──────────────────┼──────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                    Knowledge Graph (Neo4j + pgvector)            │
│  ┌───────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Module Node   │  │ Topic Node   │  │ DataFlow Edge        │  │
│  │ name, version,│  │ name, type,  │  │ pub→sub, latency,    │  │
│  │ repo, path    │  │ schema, qos  │  │ frequency, history   │  │
│  └───────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────┐│
│  │ Case Library: 历史诊断案例嵌入 → RAG 检索 → 加速新诊断       ││
│  └──────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 分层职责

| 层 | 职责 | 技术选型 |
|-----|------|---------|
| Frontend | 对话交互、bag 上传、拓扑可视化、诊断报告渲染 | React + TypeScript, Vite, Cytoscape.js/D3 |
| API Gateway | 会话管理、文件上传、WebSocket 流式推送、认证 | FastAPI + WebSocket |
| Orchestrator | 症状理解 → 诊断计划 → 编排 Agent 执行 → 生成报告 | LLM (Claude API) + ReAct 循环 |
| Specialist Agents | 各自领域的确定性分析 + LLM 辅助解读 | Python 微服务, Celery 异步任务 |
| Knowledge Graph | 模块-Topic 拓扑、Schema 注册、历史案例 RAG | Neo4j Community + pgvector |

---

## 3. Agent 设计

### 3.1 Orchestrator Agent（总调度）

**职责：** 接收用户输入，理解症状，制定诊断计划，协调专项 Agent 执行，综合生成报告。

**内部流程：**

```
用户输入 (NL + bag 引用)
  │
  ▼
Symptom Classifier ─────────────────────────────────────
• 提取关键实体：症状类型、车辆行为、时间范围、工况条件
• 映射到技术域：车辆偏左 → 横向控制 → steering_angle topic
              急刹 → 纵向控制 → brake_cmd topic
• 输出：结构化症状描述 + 候选根因路径 (Top-K)
  │
  ▼
Diagnosis Planner ─────────────────────────────────────
• 基于知识图谱：从症状关联的 topic 出发，向上游追溯
  例：/control/steering_cmd 异常
       → 上游发布者：planning_module
       → 再上游：/planning/trajectory
       → 再上游：prediction_module, perception_module
       → 候选根因链：[perception → prediction → planning → control]
• 结合 RAG 检索的相似历史案例
• 为每条候选链生成 DiagnosticsPlan（有序步骤列表，含条件分支）
  │
  ▼
Agent Dispatcher ─────────────────────────────────────
• 按 DiagnosticsPlan 顺序执行
• 每步结果决定下一步是否调整计划
• 同一层级的 Agent 调用可并行
  │
  ▼
Report Synthesizer ────────────────────────────────────
• 汇总所有 Agent 输出
• 生成根因分析报告：症状 → 数据证据链 → 根因定位 → 修复建议
• 提取关键证据片段（bag 时间窗、代码逻辑片段）
```

**标准输出协议：**

```json
{
  "session_id": "...",
  "diagnosis_result": {
    "symptom": "车辆偏左，高速路段(100km/h)，持续约5s",
    "root_cause": {
      "module": "planning_module",
      "topic": "/planning/trajectory",
      "cause_type": "logic_bug",
      "confidence": 0.87,
      "detail": "规划模块在高速换道场景下输出的横向偏移量计算异常"
    },
    "evidence_chain": [
      {
        "step": 1,
        "agent": "bag_scanner",
        "finding": "/control/steering_cmd 在 T+3s 时刻出现 -3.2° 异常跳变",
        "confidence": 0.95
      },
      {
        "step": 2,
        "agent": "bag_scanner",
        "finding": "/planning/trajectory 在 T+2.8s 输出 lat_offset=1.2m（期望≤0.3m）",
        "confidence": 0.92
      }
    ],
    "code_analysis": {
      "file": "planning/lane_change.cpp:342",
      "snippet": "...",
      "finding": "lane_change_cost 在 v>90km/h 时未做饱和处理"
    },
    "recommendation": "在 lane_change.cpp:342 增加高速场景下的横向偏移量上限裁剪"
  }
}
```

### 3.2 Bag Scanner Agent

**职责：** 对 bag 文件中的 topic 数据进行时序分析，检测异常模式。

**核心能力：**

| 能力 | 描述 | 输入 | 输出 |
|------|------|------|------|
| 时序提取 | 按 topic + 时间窗口提取数据帧序列 | topic_name, [t_start, t_end] | 结构化时间序列 |
| 丢帧检测 | 对比发布/订阅两侧序列号或时间戳间距 | publisher_topic, subscriber_topic | 丢帧率、丢失帧时间点 |
| 延迟计算 | 计算端到端延迟 | publisher_topic, subscriber_topic | 延迟曲线 (P50/P99/max) |
| 异常值检测 | 检测字段值的统计异常 | topic_name, field_name | 异常点时间 + 异常值 |
| 频率检测 | 检测发布频率是否符合预期 | topic_name, expected_hz | 实际频率曲线、抖动 |
| 交叉对比 | 多 topic 时间对齐联合分析 | topic_list, time_window | 联合分析报告 |

**对外工具接口：**

```python
def list_topics(bag_id: str) -> TopicIndex
    # 返回 bag 中所有 topic 名称、类型、时间跨度、帧数

def extract_timeseries(bag_id: str, topic: str, fields: list[str],
                       time_range: tuple[float, float]) -> TimeseriesData
    # 返回指定 topic/字段/时间窗的结构化数据

def detect_anomaly(bag_id: str, topic: str,
                   check_type: Literal["drop", "latency", "spike", "frequency", "stale"],
                   time_range: tuple[float, float], params: dict) -> AnomalyReport
    # 返回异常事件列表 + 置信度

def cross_compare(bag_id: str, topics: list[str],
                  time_range: tuple[float, float]) -> ComparisonReport
    # 同时拉取多个 topic 并做时间对齐后对比
```

### 3.3 Topology Agent

**职责：** 维护和查询模块间的 topic 通信拓扑，负责数据流追溯。

**核心能力：**

| 能力 | 描述 |
|------|------|
| 上下游追溯 | 给定一个 topic，找到所有发布方/订阅方模块 |
| 路径搜索 | 给定两个模块，找到它们之间所有 topic 通信路径 |
| Schema 查询 | 查询 topic 的数据结构定义，支持版本对比 |
| 影响分析 | 给定一个模块异常，分析影响下游哪些 topic |
| QoS 比对 | 检查发布方和订阅方 QoS 配置是否匹配 |

### 3.4 Code/Artifact Agent

**职责：** 分析模块代码中的 topic 数据处理逻辑，以及逆向查找产物包对应的代码版本。

**核心能力：**

| 能力 | 描述 |
|------|------|
| 数据流提取 | 从代码中提取"接收哪些 topic → 内部如何处理 → 发布哪些 topic" |
| 逻辑审查 | 针对 topic 处理逻辑，检查潜在问题（边界、超时、溢出等） |
| 产物包反向查找 | 给定产物包版本 → 定位代码仓库 commit → 切换到对应版本 |
| Topic 定义提取 | 从代码提取 msg/schema 定义，与 bag 实际数据做 schema 比对 |
| 变更影响分析 | 对比两个版本间 topic 相关逻辑的变化 |

**产物包 → 代码反向查找流程：**

```
产物包 (package_id)
  → 解析 metadata.json
    → module_versions: {"planning_module": "v2.3.1", ...}
    → git_commits: {"planning_module": "abc123def", ...}
    → topic_registry: [{name, type, ...}, ...]
  → git checkout abc123def
  → 提取该版本 topic pub/sub 声明
  → 生成该版本模块数据流摘要
```

**可插拔扩展设计：** Code/Artifact Agent 预留按模块注册专属分析器的扩展点。不同模块的代码结构差异较大时，可以为特定模块注册定制的分析逻辑，而不影响通用分析流程。

---

## 4. Knowledge Graph 设计

### 4.1 节点与关系

```
(Module)-[:PUBLISHES {qos, frequency}]->(Topic)
(Topic)-[:SUBSCRIBED_BY {qos, callback}]->(Module)
(Module)-[:DEPENDS_ON {dataflow_type}]->(Module)
(Topic)-[:HAS_SCHEMA]->(Schema)
(Schema)-[:VERSION_OF]->(Schema)

(Case)-[:HAD_SYMPTOM]->(Symptom)
(Case)-[:ROOT_CAUSE_IN]->(Module)
(Case)-[:INVOLVED_TOPIC]->(Topic)
```

**节点属性：**

| 节点类型 | 关键属性 |
|---------|---------|
| Module | name, version, repo_url, code_path |
| Topic | name, msg_type, schema_hash, qos_profile |
| Schema | field_definitions, hash, version |
| Case | id, symptom_text, symptom_embedding, date, confidence |

### 4.2 数据同步策略

| 触发时机 | 数据源 | 写入内容 |
|---------|--------|---------|
| 代码仓库变更 (webhook) | 源码静态解析 | Module/Topic/Schema 节点, PUBLISHES/SUBSCRIBES 边 |
| 产物包上传 | metadata.json | Module 节点版本关联, git commit hash |
| Bag 上传成功 | Bag 索引 | Topic 运行时实例节点, 关联到 Case |
| 诊断完成 | Orchestrator 输出 | Case 节点 + ROOT_CAUSE 边 + symptom_embedding |

### 4.3 RAG 记忆系统

```
用户新症状 → LLM Embedding → 向量
  → 在 Case 节点中 pgvector 相似度检索
  → Top-K 相似历史案例
  → 作为少样本上下文注入 Diagnosis Planner
  → 加速诊断路径生成，复用已验证的诊断模式
```

---

## 5. 前端交互设计

### 5.1 整体布局（三栏模式）

```
┌──────────────┬────────────────────────┬─────────────────────┐
│  会话面板     │    诊断主区域            │   上下文面板         │
│  (左侧 320px)│    (中间 自适应)         │   (右侧 300px)      │
│              │                        │                     │
│  对话流       │  Agent 消息卡片          │  当前 Bag 摘要      │
│  - 用户输入   │  - 诊断计划步骤          │  拓扑图 (迷你)      │
│  - Agent回复 │  - 分析结果 + 迷你图表    │  相似案例           │
│              │  - 证据链时间线           │  相关模块列表       │
│              │  - 根因定位              │                     │
│  输入框      │                        │                     │
└──────────────┴────────────────────────┴─────────────────────┘
```

### 5.2 核心交互组件

**会话面板（左侧）：**
- 用户输入 + Agent 思考/行动/结果的消息流
- Agent 思考过程可折叠（thinking accordion）
- 支持多轮追问
- 会话历史持久化，按 Case 回看

**诊断主区域（中间）：**
- **诊断计划卡片**：步骤列表 + 实时执行状态（等待/进行中/完成）
- **分析结果卡片**：Bag Scanner 异常检测结果，内嵌迷你图表
- **证据链卡片**：从症状 → 根因的完整回溯路径，时间线形式
- **根因定位卡片**：置信度、代码片段、修复建议（高亮突出）
- 用户可对结论做反馈（👍/👎），用于优化后续诊断

**上下文面板（右侧）：**
- 当前绑定的 Bag 文件摘要（名称、时长、topic 数量）
- 相关模块-Topic 拓扑图（迷你交互版，可展开全屏）
- 匹配到的历史相似案例
- 诊断涉及的关键模块列表

### 5.3 拓扑可视化（全屏模态）

- 节点类型：Module（方块）、Topic（圆形）
- 边类型：发布（实线箭头）、订阅（虚线箭头）
- 异常/可疑/正常节点分别用红/黄/绿编码
- 节点大小反映 topic 频率或模块复杂度
- 点击节点展开详情面板
- 支持力导向自动布局 + 手动拖拽

### 5.4 诊断报告

诊断结束生成结构化报告，包含：症状描述、证据链时间线、根因分析（模块/文件/代码片段）、修复建议、影响范围。支持导出 PDF、分享链接、归档为案例。

---

## 6. 部署架构

```
┌──────────────────────────────────────────────────────────────────┐
│                         Nginx / CDN                              │
│                   (静态资源 + 反向代理)                            │
└────────────────────────────┬─────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
  ┌─────▼─────┐       ┌─────▼─────┐       ┌─────▼─────┐
  │ Frontend  │       │  Backend   │       │  File     │
  │ (React)   │       │ (FastAPI)  │       │  Storage  │
  │ :3000     │       │ :8000      │       │ (MinIO/S3)│
  └────────────┘       └─────┬───────┘       └───────────┘
                             │
 ┌───────────────────────────┼───────────────────────────┐
 │                           │                           │
┌─────▼──────┐      ┌───────▼──────┐            ┌───────▼──────┐
│ LLM        │      │ Task Queue   │            │ KG Store     │
│ Service    │      │ (Celery/Redis│            │              │
│            │      │  或 ARQ)     │            │ Neo4j        │
│ Claude API │      │              │            │ +            │
│ / 自部署    │      │ • Bag 解析   │            │ pgvector     │
│            │      │ • 代码索引   │            │              │
└────────────┘      │ • 报告生成   │            └──────────────┘
                    └──────────────┘
```

### 6.1 服务职责

| 服务 | 职责 | 技术选项 |
|------|------|---------|
| Frontend | Web UI SPA | React + TypeScript, Vite |
| Backend | API Gateway + Orchestrator 主控 | Python FastAPI + WebSocket |
| LLM Service | Agent 推理 | Claude API (外部) 或 vLLM (自部署) |
| Task Queue | 异步耗时任务调度 | Celery + Redis 或 ARQ |
| File Storage | Bag/产物包/报告的持久化 | MinIO 或 S3 兼容存储 |
| KG Store | 知识图谱 + 向量检索 | Neo4j Community + pgvector |
| Nginx | 静态托管 + 反向代理 + 限流 | Nginx |

### 6.2 关键数据流

```
1. Bag 上传:
   User → Frontend → Backend → File Storage
                               → Task Queue → Bag Parser Worker
                                            → 写入索引到 KG

2. 诊断请求 (WebSocket 流式):
   User ↔ Frontend ←──WebSocket──→ Backend
                                     ├→ LLM Service
                                     ├→ KG Store (拓扑查询)
                                     ├→ Task Queue (Bag 分析)
                                     └→ 流式推送 Agent 消息

3. 产物包分析:
   User → Frontend → Backend → File Storage
                              → Task Queue → Artifact Parser
                                           → 关联代码版本 → KG

4. 知识图谱构建:
   代码仓库 webhook → Backend → Task Queue → Code Indexer
                                           → 静态解析 → KG
```

### 6.3 扩展性考虑

| 维度 | 策略 |
|------|------|
| Bag 文件大小 | 流式解析，不全量加载内存；解析结果写入临时索引 |
| LLM Token 消耗 | Orchestrator 控制上下文窗口，仅必要证据片段送入 LLM |
| 代码仓库规模 | 增量索引，仅解析变更文件；解析结果缓存 |
| 并发诊断 | Task Queue 解耦，Worker 水平扩展 |
| KG 规模 | Neo4j 单机可支撑百万级节点；pgvector HNSW 索引加速检索 |

---

## 7. 接口协议

### 7.1 诊断会话 API

```
POST   /api/sessions                   创建诊断会话
GET    /api/sessions/{id}              获取会话状态
POST   /api/sessions/{id}/upload       上传 bag 文件
WS     /ws/sessions/{id}/diagnose      诊断 WebSocket 连接

POST   /api/sessions/{id}/feedback     提交结论反馈 (👍/👎)

GET    /api/sessions/{id}/report       获取诊断报告
GET    /api/sessions/{id}/report/pdf   导出 PDF 报告
```

### 7.2 知识图谱 API

```
GET    /api/topology/modules                模块列表
GET    /api/topology/modules/{name}         模块详情 + 关联 topic
GET    /api/topology/topics/{name}          Topic 详情 + pub/sub 模块
GET    /api/topology/path                   两模块间路径搜索
GET    /api/topology/impact/{module}        模块影响范围分析
```

### 7.3 WebSocket 消息协议

```json
// Server → Client
{"type": "plan", "steps": [...], "timestamp": "..."}
{"type": "agent_action", "agent": "bag_scanner", "action": "detect_anomaly", "params": {...}}
{"type": "agent_result", "agent": "bag_scanner", "result": {...}}
{"type": "evidence", "item": {...}}
{"type": "root_cause", "finding": {...}}
{"type": "report", "report": {...}}
{"type": "error", "message": "..."}

// Client → Server
{"type": "user_message", "text": "请帮我检查这个 bag 中车辆偏左的原因"}
{"type": "feedback", "finding_id": "...", "rating": "thumbs_up"}
{"type": "abort", "session_id": "..."}
```

---

## 8. 待定与扩展

### 8.1 当前不实现（纯架构设计）

- 自研 Topic 通信系统的具体数据格式解析
- 自研产物包格式的具体解析逻辑
- 模块代码分析的具体实现（Code/Artifact Agent 预留可插拔扩展点，后续按模块逐个实现）

### 8.2 后续扩展方向

- 实时监控模式：对接在线车辆流式 topic 数据，实时异常告警
- 多 Bag 对比：同一场景不同版本的 Bag 横向对比
- 自动化回归：修复后自动重新运行 Bag 验证问题是否解决
- CI/CD 集成：代码变更时自动运行 Bag 回归测试
- 自定义诊断规则 DSL：允许用户编写可复用的诊断模板
