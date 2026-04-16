# Logseq 特性分析

> 日期: 2026-04-15

---

## 一、核心定位

**Logseq** - 隐私优先的开源知识管理平台

- **核心理念**: 大纲 (Outline) + 双链
- **数据存储**: 本地优先 (Local-first)
- **文件格式**: Markdown + Org-mode
- **技术栈**: ClojureScript + Electron

---

## 二、核心特性

### 2.1 大纲模式 (Outline)

Logseq 以**大纲**为核心，区别于传统线性笔记：

```
- 根页面
  - 子页面 1
    - 子子页面 A
    - 子子页面 B
  - 子页面 2
    - 内容块
```

**特性**:
- 无限层级嵌套
- 块级编辑 (Block-level editing)
- 拖拽排序
- 折叠/展开

### 2.2 双向链接 (Bidirectional Links)

```markdown
[[页面名]]          → 链接到页面
{{[[页面名]]}}      → 嵌入页面内容
{{[[页面名#章节]]}} → 嵌入页面特定章节
```

**高级语法**:
```markdown
[[页面名|显示文本]]  → 自定义显示文本
[[页面名]]          → 引用时会自动创建反向链接
```

### 2.3 属性系统 (Properties)

类似 Notion 的数据库字段，定义在文档顶部：

```markdown
property:: value
tags:: [tag1, tag2]
date:: 2024-01-01
author:: 张三
priority:: high
```

**内置属性**:
- `tags` - 标签
- `alias` - 别名
- `template` - 使用的模板
- `created` / `updated` - 时间戳

### 2.4 查询 (Queries)

Logseq 强大的查询功能，类似 SQL：

```markdown
{{query (and [[tag1]] (between :created "2024-01-01" "2024-12-31"))}}
```

**常见查询**:
```markdown
{{query (task todo)}}           → 所有待办
{{query (task done)}}           → 已完成
{{query (from [[页面名]])}}     → 某页面的引用
{{query (between :updated today)}} → 今天更新的
```

### 2.5 任务管理

```markdown
- TODO 任务 1
- DOING 正在进行
- DONE 已完成
- LATER 稍后做
- NOW 立即做
```

**特性**:
- 任务优先级 (A, B, C)
- 任务计划日期 (SCHEDULED, DEADLINE)
- 任务日志

### 2.6 PDF 标注

- 高亮
- 标注
- 引用到笔记
- 嵌入 PDF

### 2.7 插件系统

```javascript
// 插件示例
export default {
  name: 'my-plugin',
  version: '1.0.0',
  hooks: {
    'onload'() {
      console.log('Plugin loaded')
    }
  }
}
```

**API**:
- 块操作
- 页面操作
- 事件监听
- 自定义渲染

---

## 三、数据模型

### 3.1 页面 (Page)

```typescript
interface Page {
  id: string
  name: string
  originalName: string
  namespace?: string
  properties: Record<string, any>
  createdAt: number
  updatedAt: number
}
```

### 3.2 块 (Block)

```typescript
interface Block {
  id: string
  content: string
  parent: { id: string }
  left: { id: string }
  properties: Record<string, any>
  markers: ('todo' | 'doing' | 'done' | 'later' | 'now')[]
  scheduledAt?: number
  deadlineAt?: number
  createdAt: number
  updatedAt: number
}
```

### 3.3 引用

```typescript
interface Ref {
  sourceId: string      // 引用方
  targetId: string      // 被引用方
  targetPageName: string
}
```

---

## 四、与 Siyuan/Obsidian 对比

| 特性 | Logseq | Siyuan | Obsidian |
|------|--------|--------|----------|
| **编辑模式** | 大纲 | 块 | 线性 |
| **文件格式** | MD/Org | `.sy` (JSON) | Markdown |
| **双向链接** | `[[]]` | `[[]]` + `(())` | `[[]]` |
| **属性** | 支持 | 支持 (IAL) | 支持 (YAML) |
| **查询** | 强大 | SQL | Dataview |
| **任务管理** | 原生 | 插件 | 插件 |
| **PDF 标注** | 原生 | 原生 | 插件 |
| **同步** | 官方云 | 多种 | 官方云 |
| **插件** | 有 | 有 | 丰富 |
| **移动端** | 有 | 有 | 有 |

---

## 五、值得借鉴的特性

### 5.1 大纲编辑

Logseq 的**块级编辑**很好用：
- 任意块都可以单独编辑
- 拖拽调整位置
- 缩进/取消缩进

### 5.2 查询系统

```markdown
{{query (and (task todo) (between :created today))}}
```

非常强大，可以实现类似数据库的查询。

### 5.3 任务管理

原生支持的任务系统：
```markdown
- TODO 学习 Go
  SCHEDULED: <2024-01-15>
  DEADLINE: <2024-01-20>
  priority:: A
```

### 5.4 属性

```markdown
rating:: 5
review:: false
```

比 Siyuan 的 IAL 更直观。

---

## 六、对 KnowNote 的借鉴

### 可以借鉴

1. **块级操作** - 让任意块可编辑
2. **查询语法** - 实现类似 Logseq 的查询
3. **任务管理** - 原生任务支持
4. **属性系统** - 更灵活的元数据

### 不借鉴

1. **大纲模式** - 与当前编辑器冲突
2. **Org-mode** - 暂不支持
3. **ClojureScript** - 技术栈差异大

---

## 七、总结

Logseq 的核心优势：

| 特性 | 价值 |
|------|------|
| 大纲模式 | 结构化思考 |
| 双向链接 | 知识关联 |
| 查询 | 数据检索 |
| 任务 | 项目管理 |
| 隐私优先 | 数据本地 |

**推荐 KnowNote 借鉴**:
1. 查询系统 (简化版)
2. 任务管理
3. 属性系统