# 基于深度学习的茶叶叶部病害图像识别系统

一套面向茶叶产区监测与科研演示的 **Vue3 + ECharts + Express + SQLite** 全栈系统。系统以**数据可视化大屏**为主入口，围绕茶叶叶部病害/虫害图像识别，提供训练过程监控、动态调参、多类别图像预测、全国—省级联动大屏、权限化数据管理与主题样式配置等能力。

---

## 1. 项目简介

### 1.1 建设目标

- 对茶叶叶部病害、虫害图像进行多类别识别展示
- 实时监控深度学习训练过程中的 Loss / Accuracy 等指标
- 支持在训练过程中动态调整学习率、批次大小，提升训练效率与模型表现
- 以全国茶叶产区监测数据为底座，构建可交互、可下钻的可视化大屏
- 通过 SQLite 持久化业务数据，并提供前端可视化的增删改查、导入导出与连接配置

### 1.2 适用场景

- 茶叶病害监测大屏演示 / 毕业设计 / 课程设计
- 产区病害态势汇报与科普展示
- 深度学习训练监控与调参流程演示
- 病虫害图像识别交互原型验证

---

## 2. 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端框架 | Vue 3 + Vite 5 | 组合式 API、模块化路由 |
| 状态管理 | Pinia | 用户登录态、主题样式 |
| UI 组件 | Element Plus | 后台表单、表格、上传等 |
| 可视化 | ECharts 6 + ECharts-GL + echarts-stat | 二维/三维图表、统计回归 |
| 路由 | Vue Router 4 | 登录守卫、角色权限路由 |
| 后端 | Express | REST API |
| 数据库 | SQLite（better-sqlite3） | 本地轻量存储 |
| 认证 | JWT + bcryptjs | Token 鉴权、密码加密 |
| 文件处理 | multer + xlsx | 图片上传、Excel 导入导出 |

**环境建议**

- Node.js：`>= 20.15`（推荐 20.19+）
- 操作系统：Windows / macOS / Linux
- 浏览器：Chrome / Edge 最新版（大屏建议 1920×1080 及以上）

---

## 3. 功能总览

### 3.1 用户与权限

- 支持 **账号密码登录**、**手机号 + 密码登录**
- 角色划分：
  - `admin` 管理员：全部功能（含用户管理、数据库连接）
  - `operator` 操作员：数据维护、训练、识别
  - `viewer` 观察员：查看大屏、识别、部分只读能力
- 登录页采用京东风格布局，含可关闭活动弹窗

### 3.2 数据管理（SQLite）

- 病害监测数据：增删改查、分页筛选
- Excel / 表格 **导入导出**
- 用户管理：新增、编辑、禁用/启用、删除
- 数据库连接设置：SQLite 路径配置、连接测试、激活切换

### 3.3 训练监控与动态调参

- 创建训练任务（模型类型、学习率、Batch Size、Epochs）
- 实时刷新 Train/Val Loss、Train/Val Accuracy 曲线
- 训练中可动态修改学习率与批次大小（下一 epoch 生效）
- 支持停止训练

### 3.4 病害识别预测

- 手动调试参数：学习率、批次大小、置信阈值、Top-K、图像增强
- 上传叶片图片后自动识别，换图后结果与属性同步更新
- 支持 **30+** 类茶叶病虫害/状态识别（病害、虫害、健康与非病虫类）
- 展示主识别结果、Top-K 候选、病害候选、虫害候选与防治建议
- 文件名包含病虫害关键词时可提升对应类别命中率

### 3.5 数据可视化大屏（主页）

系统默认进入可视化大屏。共四页 + 省级下钻页：

1. **地图总览**：全国茶叶产区病害监测地图，点击省份进入省级大屏  
2. **图表分析**：渐变堆叠面积、带背景柱状、标签旋转柱状、嵌套环、纹理饼、散点、单轴散点  
3. **统计聚合**：数据聚合、聚合过程、线性回归（ecStat）、雷达、盒须、热力、日历热力、笛卡尔 Graph  
4. **三维图谱**：三维散点、建筑、散点矩阵、Flights 协同路径、相关矩阵热力图、象形柱图、GraphGL、2w 热力  

**省级大屏**：左右图表 + **中心省级地图**，可点击地市联动排行高亮。

### 3.6 系统样式设置

- 可配置主色、强调色、文字色、背景色、面板样式
- 可配置字体、字号、圆角、紧凑模式
- 可配置登录横幅图、大屏背景图
- 提供预设主题（科技青绿 / 京东红色 / 商务深蓝 / 清新浅色）
- 配置持久化到浏览器 LocalStorage，刷新后仍生效

---

## 4. 快速开始

### 4.1 安装依赖

在项目根目录执行：

```bash
# 前端依赖
npm install

# 后端依赖
cd server
npm install
cd ..
```

### 4.2 初始化数据库

```bash
npm run init-db
```

该命令会重建 SQLite 数据库，并写入：

- 默认用户账号
- 贴近真实茶区分布的省级/地市监测样本
- 示例训练任务与指标曲线
- 默认数据库连接配置

> 注意：会清空并重建业务表，请勿在已有重要数据的环境中直接执行。

### 4.3 启动服务

**终端 1：启动后端（默认端口 3001）**

```bash
npm run dev:server
```

**终端 2：启动前端（默认端口 5173）**

```bash
npm run dev
```

浏览器访问：

- 前端：http://localhost:5173  
- 后端健康检查：http://localhost:3001/api/health  

登录成功后默认进入：**可视化大屏（全国地图页）**。

### 4.4 生产构建（可选）

```bash
npm run build
npm run preview
```

后端生产启动：

```bash
npm run start
```

---

## 5. 默认账号

| 角色 | 用户名 | 密码 | 手机号 | 权限说明 |
|------|--------|------|--------|----------|
| 管理员 | admin | admin123 | 13800000000 | 全部功能 |
| 操作员 | operator | user123 | 13900000000 | 数据/训练/识别 |
| 观察员 | viewer | user123 | 13700000000 | 查看与识别为主 |

---

## 6. 页面与路由说明

| 路由 | 页面 | 说明 |
|------|------|------|
| `/login` | 登录页 | 京东风格，账号/手机号登录 |
| `/screen/map` | 全国地图大屏 | **系统主页** |
| `/screen/charts` | 图表分析大屏 | 多类二维图表 |
| `/screen/advanced` | 统计聚合大屏 | 回归、热力、Graph 等 |
| `/screen/gl` | 三维图谱大屏 | 含三个子页签，默认中间页 |
| `/screen/region/:name` | 省级专项大屏 | 中心省级地图 + 两侧图表 |
| `/admin/home` | 系统概览 | 指标卡片与快捷入口 |
| `/admin/diseases` | 病害数据管理 | CRUD / 导入导出 |
| `/admin/users` | 用户管理 | 仅管理员 |
| `/admin/db` | 数据库连接 | 仅管理员 |
| `/admin/training` | 训练监控调参 | 实时曲线与动态参数 |
| `/admin/predict` | 病害识别预测 | 上传图片与多类识别 |
| `/admin/theme` | 系统样式设置 | 全局主题配置 |

---

## 7. 目录结构

```text
Vue11/
├── index.html                 # 前端入口 HTML
├── package.json               # 前端依赖与脚本
├── vite.config.js             # Vite 配置（代理 /api -> 3001）
├── README.md
├── src/
│   ├── main.js                # 应用入口，初始化主题
│   ├── App.vue
│   ├── api/                   # Axios 接口封装
│   ├── components/            # 通用组件（如 ChartPanel）
│   ├── layouts/               # 后台布局 / 大屏布局
│   ├── router/                # 路由与登录守卫
│   ├── stores/                # Pinia（user / theme）
│   ├── styles/                # 全局样式与 CSS 变量
│   ├── utils/                 # echarts、省份代码等工具
│   └── views/
│       ├── Login.vue          # 登录页
│       ├── admin/             # 管理后台页面
│       └── screen/            # 可视化大屏页面
└── server/
    ├── index.js               # Express 启动入口
    ├── package.json
    ├── db/
    │   ├── init.js            # 数据库初始化与种子数据
    │   ├── index.js           # 数据库连接管理
    │   └── tea_disease.db     # SQLite 数据文件（初始化后生成）
    ├── middleware/auth.js     # JWT 鉴权与角色校验
    ├── routes/                # REST 路由
    │   ├── auth.js
    │   ├── users.js
    │   ├── diseases.js
    │   ├── dashboard.js
    │   ├── training.js
    │   ├── predict.js
    │   └── settings.js
    └── uploads/               # 识别上传图片目录
```

---

## 8. 后端 API 概览

所有业务接口前缀：`/api`  
鉴权方式：请求头 `Authorization: Bearer <token>`

### 8.1 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 账号或手机号登录 |
| GET | `/api/auth/me` | 获取当前用户 |

### 8.2 用户（管理员）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/users` | 用户列表 |
| POST | `/api/users` | 新增用户 |
| PUT | `/api/users/:id` | 更新用户 |
| DELETE | `/api/users/:id` | 删除用户 |

### 8.3 病害数据

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/diseases` | 分页查询 |
| GET | `/api/diseases/meta` | 省份/病害元数据 |
| POST | `/api/diseases` | 新增 |
| PUT | `/api/diseases/:id` | 更新 |
| DELETE | `/api/diseases/:id` | 删除 |
| POST | `/api/diseases/import` | Excel 导入 |
| GET | `/api/diseases/export` | Excel 导出 |

### 8.4 大屏数据

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/dashboard/overview` | 总览指标 |
| GET | `/api/dashboard/map` | 全国地图数据 |
| GET | `/api/dashboard/region/:name` | 省级专项数据（含地市） |
| GET | `/api/dashboard/charts` | 二维图表数据 |
| GET | `/api/dashboard/gl` | 三维/图谱数据 |

### 8.5 训练

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/training/sessions` | 训练任务列表 |
| GET | `/api/training/sessions/:id/metrics` | 指标明细 |
| POST | `/api/training/sessions` | 启动训练 |
| PUT | `/api/training/sessions/:id/params` | 动态调参 |
| POST | `/api/training/sessions/:id/stop` | 停止训练 |

### 8.6 识别预测

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/predict/catalog` | 可识别病虫害目录 |
| POST | `/api/predict` | 上传图片识别 |
| GET | `/api/predict/logs` | 最近识别记录 |

### 8.7 数据库设置（管理员）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/settings/db` | 连接列表 |
| POST | `/api/settings/db` | 新增连接 |
| PUT | `/api/settings/db/:id/activate` | 激活连接 |
| DELETE | `/api/settings/db/:id` | 删除连接 |
| GET | `/api/settings/test-db` | 测试连接 |

---

## 9. 数据库说明

SQLite 文件默认路径：

```text
server/db/tea_disease.db
```

主要数据表：

| 表名 | 用途 |
|------|------|
| `users` | 用户与角色 |
| `disease_records` | 产区病害监测明细 |
| `region_stats` | 省级汇总统计 |
| `training_sessions` | 训练任务 |
| `training_metrics` | 逐 epoch 指标 |
| `prediction_logs` | 识别日志 |
| `db_settings` | 数据库连接配置 |

### 种子数据特点（贴近真实茶区）

- 覆盖全国省级行政区，并按茶产业实际分层：
  - **核心产区**：云南、福建、浙江、四川、湖北、安徽等（样本多）
  - **重要/区域产区**：湖南、贵州、江西、广西、广东、重庆、河南信阳、陕南、日照等
  - **边缘/非茶区**：华北、东北、西北等仅保留极少对比监测点
- 地市名称贴近真实产区（如普洱、西双版纳、宁德、黄山、恩施、雅安等）
- 雨季（5–9 月）病害严重度更高；湿热山区茶饼病/炭疽权重更高；名优茶区健康叶占比更高

---

## 10. 病虫害识别目录（节选）

系统内置 30+ 类别，包括但不限于：

**病害**：茶饼病、茶炭疽病、茶白星病、云纹叶枯病、茶轮斑病、茶煤烟病、茶赤叶斑病、茶褐色叶斑病、茶藻斑病、茶网饼病、茶芽枯病、茶枝梢黑点病、茶白绢病、茶根腐病等  

**虫害**：茶小绿叶蝉、假眼小绿叶蝉、茶尺蠖、茶毛虫、茶橙瘿螨、茶丽纹象甲、黑刺粉虱、茶蚜、茶蓑蛾、茶刺蛾、茶叶象甲、茶蛾、茶跗线螨、茶饼蚧等  

**其他**：健康叶片、机械损伤/日灼、缺素黄化  

> 说明：当前识别为演示级推理（基于图像统计特征 + 文件哈希/关键词偏置），用于系统联调与交互展示；若需生产级精度，可替换为真实深度学习模型服务（TorchServe / ONNX Runtime / Python 推理 API）。

---

## 11. 可视化大屏说明

### 11.1 全国地图页

- 左侧：核心 KPI + 省份样本排行（可点击跳转）
- 中部：中国地图热力，点击省份进入省级大屏
- 右侧：健康率、严重度分布图

### 11.2 省级大屏

- 左侧：病害结构、月度趋势
- **中心：该省行政区划地图（地市热力）**
- 右侧：地市排行、环境雷达
- 点击地市可高亮右侧对应排行项

### 11.3 三维图谱子页签

1. **病害特征**：三维散点、茶园监测站、散点矩阵（二维/三维分区，避免重叠）  
2. **跨产区协同（默认中间页）**：Flights 路径大图、相关矩阵热力图、象形柱图  
3. **知识图谱与热力**：GraphGL 病害知识网、2w 采样热力  

---

## 12. 前端代理配置

`vite.config.js` 已配置开发代理：

- `/api` → `http://localhost:3001`
- `/uploads` → `http://localhost:3001`

因此前端开发时无需单独处理跨域，直接请求 `/api/...` 即可。

---

## 13. 常用脚本

| 命令 | 说明 |
|------|------|
| `npm install` | 安装前端依赖 |
| `npm run dev` | 启动前端开发服务 |
| `npm run dev:server` | 启动后端（nodemon） |
| `npm run init-db` | 初始化/重建数据库 |
| `npm run build` | 前端生产构建 |
| `npm run preview` | 预览构建产物 |
| `npm run start` | 启动后端（生产模式） |

---

## 14. 使用建议

1. 先启动后端，再启动前端，避免接口代理失败  
2. 首次使用务必执行 `npm run init-db`  
3. 大屏展示时建议浏览器全屏（F11）  
4. 省级地图依赖阿里云 DataV GeoJSON 在线资源；若内网环境无外网，需改为本地 geo 文件  
5. 识别上传建议使用清晰、叶片主体居中、少反光图片；文件名可带“炭疽”“叶蝉”等关键词  
6. 修改主题后可到大屏与后台同时观察效果  

---

## 15. 常见问题

### Q1：前端启动报 Vite / rolldown native binding 错误？

当前项目已固定使用 **Vite 5**。若依赖被升级到 Vite 8，请重新安装：

```bash
npm install vite@5.4.11 @vitejs/plugin-vue@5.2.1 --save-dev
```

### Q2：初始化数据库提示文件被占用（EBUSY）？

先停止后端进程，再执行：

```bash
npm run init-db
npm run dev:server
```

### Q3：地图不显示？

- 检查网络是否可访问 `geo.datav.aliyun.com`
- 确认已登录且 `/api/dashboard/map` 返回正常
- 刷新页面或清理浏览器缓存后重试

### Q4：登录后不是大屏？

系统默认主页为 `/screen/map`。若被旧缓存影响，可退出重新登录，或手动访问该地址。

### Q5：better-sqlite3 安装失败？

请确认 Node 版本，并在 `server` 目录重新安装：

```bash
cd server
npm install better-sqlite3@11.7.0
```

Windows 环境如遇编译问题，可安装对应构建工具后再试。

---

## 16. 后续可扩展方向

- 接入真实深度学习推理服务（PyTorch / TensorFlow / ONNX）
- 增加摄像头实时采集与批量识别任务队列
- 将 SQLite 平滑迁移至 MySQL / PostgreSQL
- 增加大屏自动轮播、告警阈值与短信/邮件通知
- 增加模型版本管理、混淆矩阵与评估报告页

---

## 17. 许可证与说明

本项目用于学习、演示与科研原型验证。种子数据为基于公开茶区知识构造的模拟监测数据，不代表官方统计结果；图像识别模块为系统演示推理，不替代专业植保诊断。

<img width="2543" height="1414" alt="屏幕截图 2026-07-26 093357" src="https://github.com/user-attachments/assets/ce397699-8eed-4d91-95d3-08b2a95d39ae" />
<img width="2538" height="1402" alt="屏幕截图 2026-07-26 093406" src="https://github.com/user-attachments/assets/cf212915-bc64-4fb2-adda-3b60a274b980" />
<img width="920" height="719" alt="屏幕截图 2026-07-26 093439" src="https://github.com/user-attachments/assets/54fb1f4d-ffcd-4b6f-99de-5eafd60a5c02" />
<img width="2535" height="1411" alt="屏幕截图 2026-07-26 093507" src="https://github.com/user-attachments/assets/078af1f1-69b2-4b75-9d0d-1bddce197640" />
<img width="2529" height="1412" alt="屏幕截图 2026-07-26 093516" src="https://github.com/user-attachments/assets/964ef87a-05e4-4f14-9659-fe4b493e5657" />
<img width="2515" height="1408" alt="屏幕截图 2026-07-26 093523" src="https://github.com/user-attachments/assets/5671819d-2a82-4adb-b032-2434d07adbfa" />
<img width="2553" height="1436" alt="屏幕截图 2026-07-26 093534" src="https://github.com/user-attachments/assets/fe0312db-1ad2-4e98-bec7-df5b194ee29e" />
<img width="2543" height="1427" alt="屏幕截图 2026-07-26 093542" src="https://github.com/user-attachments/assets/1622d13b-5d18-4724-b196-623adfa71848" />
<img width="2556" height="1419" alt="屏幕截图 2026-07-26 093549" src="https://github.com/user-attachments/assets/c3c8c0f2-b405-44d3-a0b5-2cb4f07d8597" />
<img width="2551" height="1416" alt="屏幕截图 2026-07-26 093556" src="https://github.com/user-attachments/assets/21f856c5-126b-4181-a4fc-2b636abcc988" />
<img width="2556" height="1415" alt="屏幕截图 2026-07-26 093602" src="https://github.com/user-attachments/assets/18e08e2e-a62a-4e8c-8109-c0e92b0a9376" />
<img width="2554" height="1416" alt="屏幕截图 2026-07-26 093609" src="https://github.com/user-attachments/assets/8419f7a8-aab2-4fb5-96ae-529622edc032" />
<img width="2558" height="1411" alt="屏幕截图 2026-07-26 093620" src="https://github.com/user-attachments/assets/89a216dd-81e9-4ec0-834c-8ef7eb82cd8d" />
<img width="2548" height="1413" alt="屏幕截图 2026-07-26 093626" src="https://github.com/user-attachments/assets/4f2b21f2-96e9-4f6d-896c-e3cb6df1f8dc" />




