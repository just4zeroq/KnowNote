# KnowNote 插件系统设计

## 一、Siyuan 插件机制分析

### 1.1 核心架构

```
┌─────────────────────────────────────────────────────────────┐
│                      Siyuan 插件架构                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │  插件市场     │    │  插件安装    │    │  插件加载    │ │
│  │  (Bazaar)   │───▶│  (Install)   │───▶│  (Load)     │ │
│  └──────────────┘    └──────────────┘    └──────────────┘ │
│         │                                        │         │
│         ▼                                        ▼         │
│  ┌──────────────┐                        ┌──────────────┐ │
│  │  stage.json  │                        │  运行时      │ │
│  │  插件索引    │                        │  生命周期    │ │
│  └──────────────┘                        └──────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 插件目录结构

```
data/
├── plugins/                    # 插件目录
│   ├── plugin-a/              # 插件 A
│   │   ├── plugin.json        # 插件元数据
│   │   ├── icon.png           # 图标
│   │   ├── preview.png        # 预览图
│   │   ├── index.js           # 入口文件
│   │   └── ...
│   └── plugin-b/
│       └── ...
```

### 1.3 plugin.json 结构

```json
{
  "name": "plugin-name",
  "author": "作者",
  "url": "https://github.com/xxx",
  "version": "1.0.0",
  "minAppVersion": "3.0.0",
  "displayName": {
    "default": "插件名称",
    "zh_CN": "插件名称",
    "en_US": "Plugin Name"
  },
  "description": {
    "default": "插件描述",
    "zh_CN": "插件描述",
    "en_US": "Plugin description"
  },
  "readme": {
    "default": "README.md",
    "zh_CN": "README_zh_CN.md"
  },
  "keywords": ["tag1", "tag2"],
  "frontends": ["desktop", "mobile", "browser"],
  "backends": ["windows", "linux", "darwin", "ios", "android"],
  "funding": {
    "github": "sponsor"
  }
}
```

### 1.4 插件生命周期

| 阶段 | 说明 |
|------|------|
| 解析 | 读取 plugin.json 解析元数据 |
| 安装 | 复制插件文件到 plugins 目录 |
| 加载 | 执行插件入口，加载到运行时 |
| 启用 | 激活插件功能 |
| 禁用 | 暂停插件功能 |
| 卸载 | 删除插件文件 |

### 1.5 插件 API (Hooks)

```javascript
// 插件入口示例
export class Plugin {
  constructor() {
    this.name = 'my-plugin'
  }

  // 插件加载时调用
  onload() {
    console.log('插件已加载')
  }

  // 插件卸载时调用
  onunload() {
    console.log('插件已卸载')
  }

  // 快捷键
  onShortcut(e) {
    // 处理快捷键
  }

  // 编辑器事件
  onEditorReady(editor) {
    // 编辑器就绪
  }

  // 面板渲染
  renderCustomPanel() {
    // 渲染自定义面板
  }
}
```

---

## 二、KnowNote 插件系统设计

### 2.1 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    KnowNote 插件架构                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                    插件管理器                         │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │   │
│  │  │ 扫描    │ │ 加载    │ │ 生命周期│ │ API    │   │   │
│  │  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │   │
│  └───────┼───────────┼───────────┼───────────┼────────┘   │
│          │           │           │           │             │
│          ▼           ▼           ▼           ▼             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                    插件沙箱                          │   │
│  │  - 隔离的 JS 执行环境                                │   │
│  │  - 受限的 API 访问                                   │   │
│  │  - 生命周期管理                                      │   │
│  └─────────────────────────────────────────────────────┘   │
│          │                                               │
│          ▼                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                    插件市场 (可选)                   │   │
│  │  - 插件列表                                          │   │
│  │  - 安装/卸载                                         │   │
│  │  - 搜索/分类                                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 目录结构

```
knowote/
├── src/
│   ├── lib/
│   │   └── plugin/                    # 插件系统核心
│   │       ├── index.ts               # 导出入口
│   │       ├── types.ts               # 类型定义
│   │       ├── manager.ts             # 插件管理器
│   │       ├── loader.ts              # 插件加载器
│   │       ├── sandbox.ts             # 沙箱环境
│   │       ├── api/                   # 插件 API
│   │       │   ├── index.ts
│   │       │   ├── editor.ts          # 编辑器 API
│   │       │   ├── ui.ts              # UI API
│   │       │   ├── storage.ts         # 存储 API
│   │       │   └── event.ts           # 事件 API
│   │       └── store.ts               # 状态管理
│   │
│   ├── components/
│   │   └── plugin/                    # 插件相关组件
│   │       ├── plugin-manager.tsx     # 插件管理界面
│   │       ├── plugin-card.tsx        # 插件卡片
│   │       └── plugin-settings.tsx    # 插件设置
│   │
│   └── app/
│       └── core/
│           └── setting/
│               └── plugin/            # 插件设置页面
│                   └── page.tsx
│
├── plugins/                           # 内置/预装插件
│   └── (empty for now)
│
└── plugins-local/                     # 用户安装的插件
    └── (created at runtime)
```

### 2.3 核心类型定义

```typescript
// plugin.json 定义
interface PluginManifest {
  name: string                           // 插件唯一标识
  version: string                        // 语义化版本
  author: string                         // 作者
  description: string                    // 描述
  icon?: string                          // 图标路径
  homepage?: string                      // 主页
  minAppVersion?: string                 // 最低应用版本
  keywords?: string[]                    // 关键词
  permissions?: string[]                 // 需要的权限

  // 兼容性
  platforms?: ('desktop' | 'mobile' | 'browser')[]
  backends?: ('windows' | 'linux' | 'darwin' | 'ios' | 'android')[]

  // 入口
  main: string                           // 入口文件
  settings?: string                      // 设置页面
}

// 插件实例
interface PluginInstance {
  manifest: PluginManifest
  enabled: boolean
  loaded: boolean

  // 生命周期
  onLoad(): void | Promise<void>
  onEnable(): void | Promise<void>
  onDisable(): void | Promise<void>
  onUnload(): void | Promise<void>

  // 设置
  onSettingsChange?(key: string, value: any): void
  getSettings?: () => Record<string, any>
}

// 插件 API
interface PluginAPI {
  // 编辑器
  editor: {
    getCurrentEditor(): Editor | null
    insertContent(content: string): void
    registerCommand(command: EditorCommand): void
    onEditorReady(callback: (editor: Editor) => void): void
    onEditorChange(callback: (content: string) => void): void
  }

  // UI
  ui: {
    addSidebarItem(item: SidebarItem): void
    addToolbarButton(button: ToolbarButton): void
    addCommand(command: Command): void
    showDialog(options: DialogOptions): void
    showNotification(message: string, type: 'info' | 'success' | 'warning' | 'error'): void
  }

  // 存储
  storage: {
    get(key: string): Promise<any>
    set(key: string, value: any): Promise<void>
    delete(key: string): Promise<void>
  }

  // 事件
  event: {
    on(event: string, callback: Function): void
    off(event: string, callback: Function): void
    emit(event: string, data?: any): void
  }

  // AI
  ai: {
    chat(messages: Message[]): Promise<string>
    embed(texts: string[]): Promise<number[][]>
  }
}
```

### 2.4 插件管理器

```typescript
class PluginManager {
  // 插件注册
  registerBuiltInPlugin(plugin: PluginInstance): void

  // 扫描和加载
  async scanPlugins(): Promise<PluginManifest[]>
  async loadPlugin(name: string): Promise<PluginInstance>
  async unloadPlugin(name: string): Promise<void>

  // 生命周期
  async enablePlugin(name: string): Promise<void>
  async disablePlugin(name: string): Promise<void>
  async installPlugin(manifest: PluginManifest, files: PluginFiles): Promise<void>
  async uninstallPlugin(name: string): Promise<void>

  // 查询
  getPlugin(name: string): PluginInstance | null
  getEnabledPlugins(): PluginInstance[]
  getAllPlugins(): PluginInstance[]

  // 权限
  checkPermission(plugin: string, permission: string): boolean
}
```

### 2.5 沙箱环境

```typescript
class PluginSandbox {
  constructor(
    private pluginName: string,
    private manifest: PluginManifest
  ) {}

  // 创建安全的插件运行环境
  createContext(): PluginAPI {
    return {
      editor: this.createEditorAPI(),
      ui: this.createUIAPI(),
      storage: this.createStorageAPI(),
      event: this.createEventAPI(),
      ai: this.createAIAPI()
    }
  }

  // 权限检查
  private checkPermission(permission: string): boolean {
    const allowed = this.manifest.permissions || []
    return allowed.includes(permission) || allowed.includes('*')
  }
}
```

### 2.6 插件加载流程

```
┌─────────────┐
│  启动应用   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  扫描目录   │  plugins/, plugins-local/
└──────┬──────┘
       │
       ▼
┌─────────────┐     ┌─────────────┐
│  解析 JSON  │────▶│  验证元数据  │
└──────┬──────┘     └──────┬──────┘
       │                   │
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│  加载入口   │────▶│  权限检查    │
└──────┬──────┘     └──────┬──────┘
       │                   │
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│  创建沙箱   │────▶│  调用 onLoad │
└──────┬──────┘     └──────┬──────┘
       │                   │
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│  注册 API   │────▶│  注册事件   │
└──────┬──────┘     └──────┬──────┘
       │                   │
       ▼                   ▼
┌─────────────┐
│  插件就绪   │
└─────────────┘
```

### 2.7 权限系统

| 权限 | 说明 |
|------|------|
| `editor:read` | 读取编辑器内容 |
| `editor:write` | 修改编辑器内容 |
| `storage:local` | 本地存储 |
| `storage:sync` | 同步存储 |
| `ui:toolbar` | 添加工具栏按钮 |
| `ui:sidebar` | 添加侧边栏项目 |
| `ai:chat` | AI 对话 |
| `ai:embed` | 向量嵌入 |
| `network:fetch` | 网络请求 |
| `fs:read` | 读取文件 |
| `fs:write` | 写入文件 |

---

## 三、API 接口设计

### 3.1 编辑器 API

```typescript
interface EditorAPI {
  // 获取当前编辑器实例
  getCurrentEditor(): Editor | null

  // 获取编辑器内容
  getContent(): string
  getHTML(): string
  getJSON(): JSON

  // 修改内容
  insertContent(content: string, position?: 'cursor' | 'start' | 'end'): void
  replaceSelection(content: string): void
  deleteSelection(): void

  // 选区
  getSelection(): Selection
  setSelection(start: number, end: number): void

  // 命令
  registerCommand(command: EditorCommand): void
  unregisterCommand(commandId: string): void

  // 事件
  onReady(callback: (editor: Editor) => void): void
  onChange(callback: (content: string) => void): void
  onSelectionChange(callback: (selection: Selection) => void): void

  // 扩展
  registerExtension(extension: Extension): void
  registerSlashCommand(command: SlashCommand): void
}
```

### 3.2 UI API

```typescript
interface UIAPI {
  // 侧边栏
  addSidebarItem(item: SidebarItem): string  // 返回 ID
  removeSidebarItem(id: string): void
  updateSidebarItem(id: string, item: Partial<SidebarItem>): void

  // 工具栏
  addToolbarButton(button: ToolbarButton): string
  removeToolbarButton(id: string): void

  // 命令面板
  addCommand(command: Command): string
  removeCommand(id: string): void

  // 对话框
  showDialog(options: DialogOptions): DialogHandle
  showConfirm(options: ConfirmOptions): Promise<boolean>
  showPrompt(options: PromptOptions): Promise<string | null>

  // 通知
  showNotification(message: string, type?: NotificationType): void

  // 面板
  addPanel(panel: PanelOptions): string
  removePanel(id: string): void

  // 主题
  getTheme(): 'light' | 'dark' | 'auto'
  onThemeChange(callback: (theme: string) => void): void
}
```

### 3.3 事件系统

```typescript
interface EventAPI {
  // 订阅
  on(event: string, callback: EventCallback): string  // 返回订阅 ID
  once(event: string, callback: EventCallback): void

  // 取消
  off(event: string, subscriptionId?: string): void

  // 发布
  emit(event: string, data?: any): void

  // 系统事件
  'app:ready': () => void
  'app:close': () => void
  'editor:ready': (editor: Editor) => void
  'editor:change': (content: string) => void
  'file:open': (file: File) => void
  'file:save': (file: File) => void
  'file:new': () => void
  'sync:start': () => void
  'sync:complete': (success: boolean) => void
  'shortcut:triggered': (shortcut: string) => void
}
```

---

## 四、开发示例

### 4.1 创建插件

```typescript
// my-plugin/index.js
import { definePlugin } from '@knownote/plugin'

export default definePlugin({
  name: 'my-plugin',
  version: '1.0.0',
  author: 'Your Name',
  description: 'My first plugin',

  async onLoad(api) {
    // 注册侧边栏按钮
    api.ui.addSidebarItem({
      id: 'my-plugin-sidebar',
      title: 'My Plugin',
      icon: 'icon.svg',
      render: () => <MyPluginPanel />
    })

    // 注册命令
    api.ui.addCommand({
      id: 'my-plugin:action',
      label: 'Do Something',
      shortcut: 'Mod+Shift+M',
      handler: () => {
        console.log('Action triggered!')
      }
    })
  },

  onSettingsChange(key, value) {
    console.log(`Setting ${key} changed to ${value}`)
  }
})
```

### 4.2 使用编辑器 API

```typescript
// 在插件中使用编辑器 API
export default definePlugin({
  name: 'code-formatter',
  description: 'Format code blocks',

  async onLoad(api) {
    // 监听编辑器就绪
    api.editor.onReady((editor) => {
      console.log('Editor ready:', editor)
    })

    // 监听内容变化
    api.editor.onChange((content) => {
      console.log('Content changed:', content.length)
    })

    // 注册快捷命令
    api.ui.addCommand({
      id: 'code-formatter:format',
      label: 'Format Code',
      handler: () => {
        const editor = api.editor.getCurrentEditor()
        if (editor) {
          const selection = editor.getSelection()
          const formatted = formatCode(selection)
          editor.replaceSelection(formatted)
        }
      }
    })
  }
})
```

---

## 五、与 Siyuan 对比

| 特性 | Siyuan | KnowNote (设计) |
|------|--------|----------------|
| 插件格式 | plugin.json | plugin.json |
| 入口执行 | 独立 JS 沙箱 | ES Module + 沙箱 |
| 生命周期 | onload/onunload | onLoad/onEnable/onDisable/onUnload |
| API 扩展 | Protyle 事件 | Tiptap 扩展 + React |
| 权限控制 | 无 | 权限系统 |
| 插件市场 | 有 (Bazaar) | 可选 (MVP 暂不实现) |
| 存储 | 插件独立目录 | API 抽象 |
| 主题支持 | 独立主题系统 | 集成在插件 |

---

## 六、里程碑

### Phase 1: 核心框架

- [ ] 插件类型定义
- [ ] 插件管理器 (扫描/加载/卸载)
- [ ] 基础 API (editor, ui, storage, event)
- [ ] 插件设置页面

### Phase 2: 功能完善

- [ ] 权限系统
- [ ] 插件市场 (本地/远程)
- [ ] 插件配置面板

### Phase 3: 生态系统

- [ ] 插件模板/脚手架
- [ ] 文档和示例
- [ ] 插件市场后端

---

*文档版本: 1.0*
*创建时间: 2026-04-15*