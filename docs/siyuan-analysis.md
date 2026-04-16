# Siyuan (思源笔记) 功能源码分析

> 分析日期: 2026-04-15
> 源码路径: siyuan-code/kernel/

---

## 一、功能概览

| 功能模块 | 文件 | 优先级 | 说明 |
|---------|------|--------|------|
| 块操作 | api/block.go, api/block_op.go | P0 | 内容基本单元 |
| 文件树 | api/filetree.go | P0 | 文档层级管理 |
| 属性视图 | api/av.go, kernel/av/ | P0 | 数据库/表格功能 |
| 知识图谱 | api/graph.go | P1 | 可视化知识关联 |
| 全文搜索 | api/search.go | P0 | 多模式搜索 |
| 同步 | api/sync.go | P1 | 多端同步 |
| 闪卡复习 | api/riff.go | P1 | 间隔重复学习 |
| 集市 | api/bazaar.go | P2 | 插件/主题市场 |

---

## 二、块操作 (Block)

### 2.1 核心概念

块是思源笔记的基本内容单元，每个块有：
- 唯一 ID
- 类型 (document, paragraph, heading, list, code, math 等)
- 内容 (Markdown/JSON)
- 引用关系

### 2.2 数据结构

```go
type Block struct {
    Box, Path, HPath, ID, RootID, ParentID string
    Name, Alias, Memo, Tag, Content, FContent, Markdown string
    Folded bool
    Type, SubType, RefText string
    Defs, Refs []*Block
    IAL map[string]string          // Inline Attribute List
    Children []*Block
    Depth, Count, RefCount, Sort int
    Created, Updated string
    RiffCardID string              // 关联闪卡
}
```

### 2.3 API 接口

| 接口 | 说明 |
|------|------|
| getBlockDOM | 获取块的 DOM 用于渲染 |
| getBlockKramdown | 获取块的 Markdown |
| getChildBlocks | 获取子块 |
| moveBlock | 移动块 |
| appendBlock/prependBlock | 追加/前置块 |
| insertBlock | 插入块 |
| updateBlock | 更新块 |
| deleteBlock | 删除块 |
| getBlockTreeInfos | 获取块树结构信息 |
| getBlockSiblingID | 获取兄弟块 ID |

### 2.4 KnowNote 实现建议

```typescript
// 块类型定义
interface Block {
  id: string
  type: 'document' | 'paragraph' | 'heading' | 'list' | 'code' | 'math' | 'table' | ...
  content: string
  children?: Block[]
  ial: Record<string, string>  // 属性
  refs: string[]               // 引用的块
  defs: string[]               // 定义的块
}
```

---

## 三、属性视图 (Attribute View)

### 3.1 功能说明

属性视图是思源笔记的数据库功能，类似 Notion 的表格、Airtable。

**支持布局**:
- Table (表格)
- Gallery (画廊)
- Kanban (看板)

**支持列类型**:
- Text (文本)
- Number (数字)
- Date (日期)
- Select (单选)
- Multi-select (多选)
- URL, Email, Phone
- Asset (文件)
- Template (模板)
- Relation (关联)
- Rollup (汇总)

### 3.2 数据结构

```go
type AttributeView struct {
    ID, Name string
    KeyValues []*KeyValues      // 列数据
    KeyIDs []string             // 列 ID 列表
    Views []*View               // 多个视图
}

type Key struct {
    ID, Name, Icon, Desc string
    Type KeyType                // 列类型
    Options []*SelectOption     // 选项 (select/multi-select)
    NumberFormat NumberFormat   // 数字格式
    Template string             // 模板列
    Relation *Relation          // 关联
    Rollup *Rollup              // 汇总
    Date *Date                  // 日期配置
}

type View struct {
    ID, Icon, Name string
    Filters []*ViewFilter       // 筛选
    Sorts []*ViewSort           // 排序
    PageSize int
    LayoutType LayoutType       // table/gallery/kanban
    ItemIDs []string            // 行 ID
    Group *ViewGroup            // 分组
}
```

### 3.3 存储位置

- 位置: `data/storage/av/*.json`
- 格式: JSON 文件

### 3.4 API 接口

| 接口 | 说明 |
|------|------|
| renderAttributeView | 渲染属性视图 |
| addAttributeViewKey | 添加列 |
| removeAttributeViewKey | 删除列 |
| setAttributeViewBlockAttr | 设置单元格 |
| batchSetAttributeViewBlockAttrs | 批量设置 |
| sortAttributeViewKey | 排序 |
| setAttrViewGroup | 分组 |
| changeAttrViewLayout | 切换布局 |

### 3.5 KnowNote 实现建议

```typescript
// 属性视图
interface AttributeView {
  id: string
  name: string
  keys: AttributeViewKey[]      // 列定义
  views: View[]                 // 视图
  rows: Record<string, Row>     // 行数据 (key: block id)
}

// 列类型
type ColumnType = 
  | 'text' | 'number' | 'date' | 'select' | 'multiSelect'
  | 'url' | 'email' | 'phone' | 'asset' | 'template'
  | 'relation' | 'rollup' | 'checkbox' | 'created' | 'updated'

// 布局类型
type LayoutType = 'table' | 'gallery' | 'kanban'
```

---

## 四、知识图谱

### 4.1 功能说明

可视化展示块之间的引用关系。

- 全局图谱: 所有块的关联
- 本地图谱: 特定块周围的关联

### 4.2 数据结构

```go
// 图谱节点
type GraphNode struct {
    ID string
    Name string
    Type string
    DoCount int           // 被引用次数
}

// 图谱边
type GraphLink struct {
    Source string         // 源块 ID
    Target string         // 目标块 ID
}
```

### 4.3 API 接口

| 接口 | 说明 |
|------|------|
| getGraph | 获取全局图谱 |
| getLocalGraph | 获取本地图谱 |
| resetGraph | 重置图谱配置 |

### 4.4 KnowNote 实现建议

使用 D3.js 或 React Flow 实现图谱可视化。

---

## 五、搜索

### 5.1 功能说明

支持多种搜索模式:
- 关键词搜索
- 查询语法搜索
- SQL 搜索 (管理员)
- 正则表达式搜索

### 5.2 搜索语法

```
# 搜索类型
关键词                    // 关键词搜索
方法:1 关键词             // 查询语法
方法:2 SELECT * FROM ...  // SQL 查询
方法:3 正则               // 正则表达式

# 筛选条件
类型:paragraph           // 块类型
路径:/folder/            // 文档路径
标签:#tag                // 标签
```

### 5.3 API 接口

| 接口 | 说明 |
|------|------|
| fullTextSearchBlock | 全文搜索块 |
| fullTextSearchAssetContent | 搜索资源内容 |
| searchEmbedBlock | 搜索嵌入块 |
| searchRefBlock | 搜索引用块 |
| findReplace | 查找替换 |
| listInvalidBlockRefs | 列出无效引用 |

### 5.4 KnowNote 实现建议

- 基于 SQLite FTS5 实现全文搜索
- 维护搜索索引
- 支持高级查询语法

---

## 六、同步

### 6.1 功能说明

支持多种同步方案:
- 思源云 (官方)
- WebDAV
- S3 (AWS S3 / MinIO)
- 本地 Git

### 6.2 同步流程

1. 检查同步条件
2. 锁定同步进程
3. 执行仓库同步 (上传/下载)
4. 重新索引 affected 文件
5. 广播同步状态

### 6.3 API 接口

| 接口 | 说明 |
|------|------|
| performSync | 执行同步 |
| getSyncInfo | 获取同步状态 |
| setSyncEnable | 启用/禁用同步 |
| setSyncInterval | 设置同步间隔 |
| setSyncProvider | 设置同步 provider |

### 6.4 KnowNote 实现建议

目前 KnowNote 已有 GitHub/Gitee 同步，可以复用 NoteGen 的实现。

---

## 七、闪卡复习 (Spaced Repetition)

### 7.1 功能说明

基于 FSRS (Free Spaced Repetition Scheduler) 算法的间隔重复学习系统。

**核心概念**:
- Deck (卡组)
- Card (卡片)
- Review (复习)

### 7.2 数据结构

```go
type RiffCard struct {
    Due time.Time
    Reps, Lapses uint64
    State fsrs.State       // New, Learning, Review, Relearning
    LastReview time.Time
}

type Flashcard struct {
    DeckID, CardID, BlockID string
    Lapses, Reps int
    State riff.State
    LastReview int64
    NextDues map[riff.Rating]string  // 下次复习时间
}
```

### 7.3 API 接口

| 接口 | 说明 |
|------|------|
| getRiffDecks | 获取卡组列表 |
| createRiffDeck/renameRiffDeck/removeRiffDeck | 卡组管理 |
| getRiffCards | 获取卡片 |
| getRiffDueCards | 获取待复习卡片 |
| reviewRiffCard | 复习卡片 |
| skipReviewRiffCard | 跳过卡片 |
| addRiffCards/removeRiffCards | 卡片管理 |

### 7.4 FSRS 算法

使用 `go-fsrs` 库实现，参数:
- Request Retention: 0.9
- Maximum Interval: 365 天
- Weights: 可配置

### 7.5 KnowNote 实现建议

可以复用现有 learning 模块:
- 实现 FSRS 算法
- 支持从笔记提取卡片
- 支持复习界面

---

## 八、事务系统

### 8.1 概念

思源使用事务系统确保操作的原子性:

```go
type Transaction struct {
    DoOperations []*Operation      // 正向操作
    UndoOperations []*Operation    // 回滚操作
}

type Operation struct {
    Action string                  // 操作类型
    ID string                      // 块 ID
    ParentID string                // 父块 ID
    PreviousID string              // 前一个兄弟块 ID
    Data interface{}               // 数据
}
```

### 8.2 操作类型

- `update`: 更新块内容
- `insert`: 插入块
- `delete`: 删除块
- `move`: 移动块

### 8.3 KnowNote 实现建议

实现事务系统支持撤销/重做。

---

## 九、广播系统

### 9.1 功能

使用 WebSocket 向前端广播消息:
- 同步状态
- 事务变更
- 进度消息
- 通知

### 9.2 消息类型

```go
type PushMsg struct {
    Type string      // main, tray, etc.
    Cmd string       // reload, sync, etc.
    Callback string  // 回调
    Data interface{}
}
```

---

## 十、待实现功能优先级

### 高优先级 (P0)

| 功能 | 说明 | 难度 |
|------|------|------|
| 块操作 | 块 CRUD、引用 | 中 |
| 文件树 | 文档管理 | 低 |
| 属性视图 | 数据库功能 | 高 |
| 全文搜索 | FTS 搜索 | 中 |

### 中优先级 (P1)

| 功能 | 说明 | 难度 |
|------|------|------|
| 知识图谱 | 可视化 | 中 |
| 闪卡复习 | 间隔重复 | 中 |
| 同步增强 | 多 provider | 低 |

### 低优先级 (P2)

| 功能 | 说明 | 难度 |
|------|------|------|
| 模板系统 | 文档模板 | 低 |
| 导出功能 | PDF/Epub | 中 |
| 历史版本 | 文件历史 | 低 |

---

*文档版本: 1.0*
*创建时间: 2026-04-15*