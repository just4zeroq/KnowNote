# KnowNote 双向链接实现方案

> 基于 Siyuan 源码分析
> 日期: 2026-04-15

---

## 一、Siyuan 双向链接分析

### 1.1 核心概念

Siyuan 的双向链接基于 **块引用 (Block Ref)** 实现：

```
正向链接 (Forward Link): A 引用 B → B 是 A 的正向链接
反向链接 (Backlink): B 被 A 引用 → A 是 B 的反向链接
```

### 1.2 引用类型

| 类型 | 语法 | 说明 |
|------|------|------|
| 块引用 | `(())` 或 `(())#id` | 引用块 |
| 文档引用 | `[[文档名]]` | 引用文档 |
| 嵌入块 | `{{(/*id*)}}` | 嵌入块内容 |

### 1.3 数据结构

**引用表 (refs)**:
```sql
CREATE TABLE refs (
    id TEXT PRIMARY KEY,
    def_block_id TEXT,        -- 被引用的块 ID
    def_block_parent_id TEXT,
    def_block_root_id TEXT,   -- 根文档 ID
    def_block_path TEXT,
    block_id TEXT,            -- 引用块 ID (源)
    root_id TEXT,             -- 源文档 ID
    box TEXT,
    path TEXT,
    content TEXT,             -- 引用文本
    markdown TEXT,
    type TEXT
);
```

### 1.4 处理流程

```
1. 解析阶段
   - 解析 Markdown 文本
   - 识别块引用语法 ((id)) 或 [[name]]
   - 生成 AST 节点 (NodeBlockRef / NodeTextMark)

2. 存储阶段
   - 保存文档内容时，提取所有引用
   - 将引用信息存入 refs 表
   - 同时更新 defs 表（被引用次数）

3. 查询阶段
   - 根据块 ID 查询正向链接 (refs)
   - 根据块 ID 查询反向链接 (defs)
   - 构建反链面板数据
```

---

## 二、KnowNote 实现方案

### 2.1 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                    双向链接架构                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   编辑器层                           │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐         │   │
│  │  │WikiLink  │  │BlockRef  │  │EmbedBlock│         │   │
│  │  │Extension │  │Extension │  │Extension │         │   │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘         │   │
│  └───────┼─────────────┼─────────────┼────────────────┘   │
│          │             │             │                     │
│          ▼             ▼             ▼                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   解析层                             │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐         │   │
│  │  │解析 [[]] │  │解析 (()) │  │解析 {{()}}│         │   │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘         │   │
│  └───────┼─────────────┼─────────────┼────────────────┘   │
│          │             │             │                     │
│          ▼             ▼             ▼                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   存储层                             │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐         │   │
│  │  │  refs   │  │  defs   │  │  mentions│         │   │
│  │  │  SQLite │  │  SQLite │  │  SQLite  │         │   │
│  │  └──────────┘  └──────────┘  └──────────┘         │   │
│  └─────────────────────────────────────────────────────┘   │
│          │                                               │
│          ▼                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   UI 层                              │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐         │   │
│  │  │ 引用建议 │  │ 反链面板 │  │知识图谱  │         │   │
│  │  └──────────┘  └──────────┘  └──────────┘         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 引用语法

我们采用与 Siyuan 兼容的语法：

| 语法 | 类型 | 示例 |
|------|------|------|
| `((block-id))` | 块引用 | `((202404151234))` |
| `((block-id*))` | 块引用带别名 | `((202404151234*别名))` |
| `[[文档名]]` | 文档引用 | `[[我的笔记]]` |
| `{{(block-id)}}` | 嵌入块 | `{{(202404151234)}}` |

### 2.3 数据模型

**TypeScript 类型**:
```typescript
// 引用
interface Ref {
  id: string
  defBlockId: string       // 被引用块 ID
  defBlockParentId: string
  defBlockRootId: string   // 根文档 ID
  blockId: string          // 引用块 ID
  rootId: string           // 源文档 ID
  content: string          // 引用文本
  type: 'block' | 'doc' | 'embed'
}

// 反链
interface Backlink {
  blockId: string          // 源块 ID
  content: string          // 包含引用的内容片段
  context: string          // 上下文 (前后各 N 个字符)
  path: string             // 文档路径
}
```

**SQLite 表**:
```sql
-- 引用表
CREATE TABLE refs (
  id TEXT PRIMARY KEY,
  def_block_id TEXT NOT NULL,
  def_block_root_id TEXT,
  block_id TEXT NOT NULL,
  root_id TEXT NOT NULL,
  content TEXT,
  type TEXT DEFAULT 'block',
  created_at INTEGER,
  updated_at INTEGER
);

-- 索引
CREATE INDEX idx_refs_def_block_id ON refs(def_block_id);
CREATE INDEX idx_refs_block_id ON refs(block_id);
CREATE INDEX idx_refs_root_id ON refs(root_id);

-- 被引用次数表
CREATE TABLE defs (
  id TEXT PRIMARY KEY,
  ref_count INTEGER DEFAULT 0,
  updated_at INTEGER
);
```

---

## 三、实现步骤

### Step 1: Tiptap 扩展开发

#### 3.1.1 WikiLink 扩展

```typescript
// extensions/wikilink.ts
import { Node, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { InputRule } from '@tiptap/core'

export const WikiLink = Node.create({
  name: 'wikiLink',

  group: 'inline',

  inline: true,

  atom: true,

  addAttributes() {
    return {
      id: { default: null },
      text: { default: '' },
      type: { default: 'doc' }, // 'doc' | 'block' | 'embed'
    }
  },

  parseHTML() {
    return [
      { tag: 'span[data-wikilink]' },
    ]
  },

  renderHTML({ node }) {
    return ['span', {
      'data-wikilink': '',
      'data-id': node.attrs.id,
      'data-type': node.attrs.type,
      'class': 'wikilink'
    }, node.attrs.text || node.attrs.id]
  },

  addInputRules() {
    return [
      // [[文档名]] 触发器
      new InputRule({
        find: /\[\[([^\]]+)\]\]$/,
        handler: ({ state, range, match }) => {
          const text = match[1]
          // 搜索匹配的文档
          const id = searchDocByName(text)
          if (id) {
            const node = this.type().create({
              id,
              text,
              type: 'doc'
            })
            state.tr.replaceWith(range.from, range.to, node)
          }
        }
      }),
      // ((block-id)) 触发器
      new InputRule({
        find: /\(\(([^\)]+)\)\)$/,
        handler: ({ state, range, match }) => {
          const id = match[1].split('*')[0] // 支持别名
          const text = match[1].split('*')[1] || id
          const node = this.type().create({
            id,
            text,
            type: 'block'
          })
          state.tr.replaceWith(range.from, range.to, node)
        }
      })
    ]
  },

  addProseMirrorPlugins() {
    return [
      // 悬浮显示引用预览
      new Plugin({
        key: new PluginKey('wikiLinkHover'),
        props: {
          handleDoubleClickOn: (view, pos, node, nodePos, event) => {
            // 双击跳转到引用
          }
        }
      })
    ]
  }
})
```

#### 3.1.2 嵌入块扩展

```typescript
// extensions/embed-block.ts
export const EmbedBlock = Node.create({
  name: 'embedBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      blockId: { default: null },
      blockContent: { default: null },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-embed-block]' }]
  },

  renderHTML({ node }) {
    return ['div', {
      'data-embed-block': '',
      'data-block-id': node.attrs.blockId,
      'class': 'embed-block'
    }, node.attrs.blockContent || '加载中...']
  }
})
```

### Step 2: 引用解析服务

```typescript
// lib/links/parser.ts

interface ParsedRef {
  type: 'block' | 'doc' | 'embed'
  id: string
  text: string
  position: { start: number, end: number }
}

/**
 * 解析文档中的所有引用
 */
export function parseRefs(markdown: string): ParsedRef[] {
  const refs: ParsedRef[] = []

  // 1. 解析块引用 ((id))
  const blockRefRegex = /\(\(([^)]+)\)\)/g
  let match
  while ((match = blockRefRegex.exec(markdown)) !== null) {
    const [full, content] = match
    const [id, text] = content.split('*')
    refs.push({
      type: 'block',
      id: id.trim(),
      text: text?.trim() || id.trim(),
      position: { start: match.index, end: match.index + full.length }
    })
  }

  // 2. 解析文档引用 [[name]]
  const docRefRegex = /\[\[([^\]]+)\]\]/g
  while ((match = docRefRegex.exec(markdown)) !== null) {
    const name = match[1]
    refs.push({
      type: 'doc',
      id: name, // 需要通过名称查询文档 ID
      text: name,
      position: { start: match.index, end: match.index + match[0].length }
    })
  }

  // 3. 解析嵌入块 {{(id)}}
  const embedRegex = /\{\{\(([^)]+)\)\}\}/g
  while ((match = embedRegex.exec(markdown)) !== null) {
    refs.push({
      type: 'embed',
      id: match[1],
      text: match[1],
      position: { start: match.index, end: match.index + match[0].length }
    })
  }

  return refs
}
```

### Step 3: 引用存储服务

```typescript
// lib/links/storage.ts
import { db } from '@/db'

interface Ref {
  id: string
  defBlockId: string
  defBlockRootId: string
  blockId: string
  rootId: string
  content: string
  type: 'block' | 'doc' | 'embed'
}

/**
 * 保存文档的引用
 */
export async function saveRefs(docId: string, refs: Ref[]): Promise<void> {
  const tx = db.transaction('refs', 'defs', 'write')

  try {
    // 删除旧的引用
    await tx('refs').where('root_id', docId).delete()

    // 插入新引用
    for (const ref of refs) {
      await tx('refs').insert({
        id: ref.id || generateId(),
        def_block_id: ref.defBlockId,
        def_block_root_id: ref.defBlockRootId,
        block_id: ref.blockId,
        root_id: ref.rootId,
        content: ref.content,
        type: ref.type,
        created_at: Date.now(),
        updated_at: Date.now()
      })

      // 更新被引用次数
      await tx('defs')
        .insert({
          id: ref.defBlockId,
          ref_count: 1,
          updated_at: Date.now()
        })
        .onConflict('id')
        .merge(sql`ref_count = ref_count + 1`)
    }

    await tx.commit()
  } catch (error) {
    await tx.rollback()
    throw error
  }
}

/**
 * 获取正向链接 (我引用的)
 */
export async function getForwardLinks(blockId: string): Promise<Ref[]> {
  return db('refs').where('block_id', blockId)
}

/**
 * 获取反向链接 (引用我的)
 */
export async function getBacklinks(blockId: string): Promise<Ref[]> {
  return db('refs').where('def_block_id', blockId)
}

/**
 * 获取文档的所有引用
 */
export async function getDocRefs(docId: string): Promise<Ref[]> {
  return db('refs').where('root_id', docId)
}
```

### Step 4: 搜索建议

```typescript
// components/editor/wikilink-suggestion.tsx
import { ReactRenderer } from '@tiptap/react'
import tippy from 'tippy.js'

export const wikiLinkSuggestion = {
  items: async ({ query }: { query: string }) => {
    // 搜索文档和块
    const results = await searchDocsAndBlocks(query, 10)
    return results
  },

  render: () => {
    let component: ReactRenderer
    let popup: any

    return {
      onStart: (props: any) => {
        component = new ReactRenderer(WikiLinkList, {
          props,
          editor: props.editor,
        })

        popup = tippy('body', {
          getReferenceClientRect: props.clientRect,
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: 'manual',
          placement: 'bottom-start',
        })
      },

      onUpdate(props: any) {
        component.updateProps(props)
        popup[0].setProps({
          getReferenceClientRect: props.clientRect,
        })
      },

      onKeyDown(props: any) {
        if (props.event.key === 'Escape') {
          popup[0].hide()
          return true
        }
        return component.ref?.onKeyDown(props)
      },

      onExit() {
        popup[0].destroy()
        component.destroy()
      },
    }
  },
}
```

### Step 5: 反链面板

```typescript
// components/backlink-panel.tsx
import { useEffect, useState } from 'react'
import { getBacklinks } from '@/lib/links/storage'

interface BacklinkItem {
  blockId: string
  content: string
  context: string
  path: string
}

export function BacklinkPanel({ blockId }: { blockId: string }) {
  const [backlinks, setBacklinks] = useState<BacklinkItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBacklinks()
  }, [blockId])

  async function loadBacklinks() {
    const refs = await getBacklinks(blockId)
    // 转换为带上下文的反链
    const items = await Promise.all(
      refs.map(async (ref) => ({
        blockId: ref.blockId,
        content: ref.content,
        context: await getBlockContext(ref.blockId),
        path: ref.rootId,
      }))
    )
    setBacklinks(items)
    setLoading(false)
  }

  if (loading) {
    return <div className="p-4 text-gray-500">加载中...</div>
  }

  if (backlinks.length === 0) {
    return <div className="p-4 text-gray-500">暂无反链</div>
  }

  return (
    <div className="backlink-panel">
      <div className="font-medium p-3 border-b">
        反链 ({backlinks.length})
      </div>
      <div className="max-h-60 overflow-y-auto">
        {backlinks.map((item) => (
          <div
            key={item.blockId}
            className="p-3 hover:bg-gray-50 cursor-pointer border-b"
            onClick={() => navigateToBlock(item.blockId)}
          >
            <div className="text-sm text-gray-700 line-clamp-2">
              {highlightKeyword(item.context, blockId)}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              {item.path}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 四、UI 交互设计

### 4.1 引用输入

```
输入 [[      → 触发文档搜索建议
输入 ((      → 触发块搜索建议
输入 {{(     → 触发嵌入块搜索建议
```

### 4.2 引用显示

```
[[我的笔记]]      → 显示为蓝色链接，点击跳转
((202404151234)) → 显示为引用样式，悬浮显示预览
{{(202404151234)}} → 显示嵌入内容块
```

### 4.3 反链面板

```
┌─────────────────────────────────┐
│ 反链 (5)                    ×  │
├─────────────────────────────────┤
│ ┌─────────────────────────────┐ │
│ │ 在 [[项目计划]] 中提到...  │ │
│ │ /docs/project-plan          │ │
│ └─────────────────────────────┘ │
│ ┌─────────────────────────────┐ │
│ │ 在 ((task-001)) 中提到...  │ │
│ │ /docs/tasks                 │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### 4.4 悬浮预览

```
鼠标悬浮在 [[链接]] 上 → 显示预览卡片
┌─────────────────────┐
│ 文档标题            │
│ 预览内容...         │
│ ─────────────────── │
│ 点击跳转            │
└─────────────────────┘
```

---

## 五、与现有系统集成

### 5.1 保存时提取引用

```typescript
// 在保存文档时调用
async function saveDocument(docId: string, content: string) {
  // 1. 解析引用
  const refs = parseRefs(content)

  // 2. 保存文档
  await saveMarkdownFile(docId, content)

  // 3. 更新引用表
  await saveRefs(docId, refs)

  // 4. 触发反链更新事件
  emitter.emit('backlinks-updated', {
    docId,
    refCount: refs.length
  })
}
```

### 5.2 搜索集成

```typescript
// 在搜索中添加引用筛选
const searchResults = await search({
  query: 'keyword',
  includeRefs: true,  // 包含引用的文档
})
```

---

## 六、Milestone

### Phase 1: 核心功能 (1周)

- [ ] WikiLink Tiptap 扩展
- [ ] 引用解析服务
- [ ] SQLite 存储
- [ ] 搜索建议

### Phase 2: 反链功能 (2天)

- [ ] 反链面板 UI
- [ ] 反链数据查询
- [ ] 引用计数更新

### Phase 3: 增强功能 (1周)

- [ ] 嵌入块
- [ ] 悬浮预览
- [ ] 图谱集成

---

## 七、总结

| 模块 | 实现方式 | 难度 |
|------|----------|------|
| WikiLink 扩展 | Tiptap Node | 中 |
| 引用解析 | 正则 + AST | 低 |
| 存储 | SQLite | 低 |
| 搜索建议 | Tiptap Suggestion | 中 |
| 反链面板 | React | 低 |
| 图谱 | D3.js | 高 |

---

*文档版本: 1.0*
*创建时间: 2026-04-15*