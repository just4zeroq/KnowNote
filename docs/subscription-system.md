# KnowNote 会员订阅系统设计

## 一、系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                    订阅系统架构                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │  用户端      │    │  授权服务    │    │  支付网关    │ │
│  │  (前端)     │◀───▶│  (License)  │◀───▶│  (Payment)  │ │
│  └──────────────┘    └──────────────┘    └──────────────┘ │
│         │                   │                   │         │
│         │                   ▼                   │         │
│         │           ┌──────────────┐           │         │
│         │           │   订阅状态   │           │         │
│         │           │   本地缓存   │           │         │
│         │           └──────────────┘           │         │
│         │                                       │         │
│         ▼                                       ▼         │
│  ┌──────────────┐                       ┌──────────────┐ │
│  │  功能拦截    │                       │   数据库     │ │
│  │  (Middleware)│                       │  (用户/订阅) │ │
│  └──────────────┘                       └──────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 二、会员等级

| 等级 | 价格 | 功能 |
|------|------|------|
| **免费版** | ¥0 | 基础笔记、AI 对话 50 条/天、单设备 |
| **专业版** | ¥29/月 | AI 无限对话、插件市场、高级同步、多设备 |
| **企业版** | ¥99/月 | 团队协作、自定义插件、优先支持、API |

## 三、数据模型

### 3.1 用户

```typescript
interface User {
  id: string
  email: string
  nickname: string
  avatar?: string

  // 订阅信息
  subscription: Subscription

  // 设备管理
  devices: Device[]

  // 创建时间
  createdAt: string
  updatedAt: string
}

interface Subscription {
  plan: 'free' | 'pro' | 'enterprise'
  status: 'active' | 'expired' | 'cancelled' | 'trial'

  // 订阅时间
  startDate: string
  expireDate: string

  // 试用
  trialUsed: boolean
  trialStartDate?: string

  // 支付
  paymentMethod?: 'alipay' | 'wechat' | 'card'
  subscriptionId?: string
}
```

### 3.2 设备

```typescript
interface Device {
  id: string
  name: string
  platform: 'windows' | 'macos' | 'linux' | 'ios' | 'android'
  lastActive: string
  trusted: boolean
}
```

### 3.3 许可证

```typescript
interface License {
  key: string
  type: 'trial' | 'pro' | 'enterprise'

  // 绑定信息
  boundEmail?: string
  boundDevices: number

  // 时间限制
  issueDate: string
  expireDate?: string

  // 状态
  status: 'active' | 'suspended' | 'expired'
}
```

### 3.4 插件付费

```typescript
interface PluginPricing {
  pluginId: string
  pricing: {
    type: 'free' | 'one-time' | 'subscription'
    price?: number              // 价格（分）
    currency?: 'CNY' | 'USD'
    period?: 'monthly' | 'yearly'

    // 订阅价格
    monthlyPrice?: number
    yearlyPrice?: number

    // 免费功能
    freeFeatures?: string[]
    proFeatures?: string[]
    enterpriseFeatures?: string[]
  }

  // 许可证
  licenseKey?: string
}
```

## 四、核心功能

### 4.1 账户系统

```typescript
// 账户 API
interface AccountAPI {
  // 注册/登录
  register(email: string, password: string): Promise<User>
  login(email: string, password: string): Promise<User>
  logout(): Promise<void>

  // 第三方登录
  loginWithOAuth(provider: 'github' | 'google' | 'apple'): Promise<User>

  // 密码管理
  resetPassword(email: string): Promise<void>
  changePassword(oldPassword: string, newPassword: string): Promise<void>

  // 用户信息
  updateProfile(data: Partial<User>): Promise<User>
  uploadAvatar(file: File): Promise<string>
}
```

### 4.2 订阅管理

```typescript
interface SubscriptionAPI {
  // 获取当前订阅
  getSubscription(): Promise<Subscription>

  // 订阅套餐
  getPlans(): Promise<PricingPlan[]>

  // 订阅/续订
  subscribe(planId: string, paymentMethod: PaymentMethod): Promise<Subscription>
  renew(): Promise<Subscription>

  // 取消
  cancel(): Promise<void>

  // 试用
  startTrial(): Promise<Subscription>

  // 兑换码
  redeemCode(code: string): Promise<Subscription>
}
```

### 4.3 设备管理

```typescript
interface DeviceAPI {
  // 列出设备
  listDevices(): Promise<Device[]>

  // 信任设备
  trustDevice(deviceId: string): Promise<void>

  // 移除设备
  removeDevice(deviceId: string): Promise<void>

  // 当前设备
  getCurrentDevice(): Promise<Device>
}
```

### 4.4 功能拦截

```typescript
// 功能检查 Hook
function useFeature(feature: Feature): {
  allowed: boolean
  reason?: string
  upgrade?: () => void
}

// 功能列表
type Feature =
  | 'ai.unlimited_chat'
  | 'plugin.paid'
  | 'sync.advanced'
  | 'device.unlimited'
  | 'api.access'
  | 'priority.support'

// 使用示例
function AIChatButton() {
  const { allowed, upgrade } = useFeature('ai.unlimited_chat')

  if (!allowed) {
    return (
      <Button onClick={upgrade}>
        升级到专业版解锁无限 AI 对话
      </Button>
    )
  }

  return <AIChat />
}
```

## 五、支付流程

### 5.1 订阅流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  选择套餐   │────▶│  支付       │────▶│  激活订阅   │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  显示价格   │     │  唤起支付   │     │  验证支付   │
│  对比功能   │     │  (支付宝/   │     │  返回订阅   │
│             │     │   微信/卡)  │     │  状态       │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 5.2 支付接口

```typescript
interface PaymentAPI {
  // 创建支付订单
  createOrder(planId: string, period: 'monthly' | 'yearly'): Promise<PaymentOrder>

  // 支付结果回调
  handleWebhook(event: PaymentEvent): Promise<void>

  // 取消订阅
  cancelSubscription(): Promise<void>

  // 退款
  requestRefund(orderId: string): Promise<Refund>
}

interface PaymentOrder {
  orderId: string
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  paymentUrl: string
  expireAt: string
}
```

## 六、授权验证

### 6.1 本地验证

```typescript
// 本地缓存订阅状态
class SubscriptionCache {
  private cache: Subscription

  // 获取缓存的订阅状态
  get(): Subscription

  // 更新缓存
  set(subscription: Subscription): void

  // 验证功能权限
  canUse(feature: Feature): { allowed: boolean; reason?: string }

  // 距离过期天数
  getDaysUntilExpire(): number
}
```

### 6.2 在线验证

```typescript
// 授权服务
class LicenseService {
  // 验证许可证
  async verifyLicense(licenseKey: string): Promise<LicenseResult>

  // 激活许可证
  async activateLicense(licenseKey: string): Promise<License>

  // 停用许可证
  async deactivateLicense(licenseKey: string): Promise<void>

  // 同步订阅状态
  async syncSubscription(): Promise<Subscription>
}
```

### 6.3 离线支持

```gracePeriod``` - 过期后宽限期（7天）
```offlineFeatures``` - 离线可用功能

```typescript
interface OfflineConfig {
  // 过期后宽限期（天）
  gracePeriod: number

  // 离线可用功能
  offlineFeatures: Feature[]

  // 离线最大使用次数
  offlineLimit: number
}
```

## 七、插件付费

### 7.1 插件定义付费功能

```json
{
  "name": "ai-writer",
  "version": "1.0.0",
  "pricing": {
    "type": "subscription",
    "monthlyPrice": 900,
    "yearlyPrice": 9000,
    "freeFeatures": ["basic-rewrite"],
    "proFeatures": ["advanced-rewrite", "tone-adjust"],
    "enterpriseFeatures": ["custom-style", "batch-process"]
  }
}
```

### 7.2 插件检查

```typescript
// 检查插件访问权限
async function checkPluginAccess(pluginId: string): Promise<{
  allowed: boolean
  requiredPlan: 'free' | 'pro' | 'enterprise'
  trialDays?: number
}> {
  const subscription = await getSubscription()
  const plugin = await getPluginPricing(pluginId)

  if (plugin.pricing.type === 'free') {
    return { allowed: true, requiredPlan: 'free' }
  }

  // 检查订阅级别
  const planLevel = { free: 0, pro: 1, enterprise: 2 }
  const required = planLevel[plugin.requiredPlan]
  const current = planLevel[subscription.plan]

  if (current >= required) {
    return { allowed: true, requiredPlan: plugin.requiredPlan }
  }

  // 可以试用
  if (!subscription.trialUsed) {
    return { allowed: true, requiredPlan: plugin.requiredPlan, trialDays: 7 }
  }

  return { allowed: false, requiredPlan: plugin.requiredPlan }
}
```

## 八、后台管理

### 8.1 管理面板

```typescript
interface AdminAPI {
  // 用户管理
  listUsers(filters: UserFilters): Promise<User[]>
  getUser(userId: string): Promise<User>
  updateUser(userId: string, data: Partial<User>): Promise<User>

  // 订阅管理
  listSubscriptions(filters: SubscriptionFilters): Promise<Subscription[]>
  updateSubscription(userId: string, plan: string): Promise<Subscription>

  // 订单管理
  listOrders(filters: OrderFilters): Promise<Order[]>
  refundOrder(orderId: string): Promise<void>

  // 统计分析
  getStats(period: string): Promise<DashboardStats>
}
```

### 8.2 数据统计

```typescript
interface DashboardStats {
  // 收入
  revenue: {
    today: number
    month: number
    year: number
    growth: number
  }

  // 用户
  users: {
    total: number
    newToday: number
    active: number
    churn: number
  }

  // 订阅
  subscriptions: {
    free: number
    pro: number
    enterprise: number
    mrr: number
    arpu: number
  }
}
```

## 九、第三方支付集成

### 9.1 支付宝

```typescript
// 支付宝支付
async function createAlipayOrder(amount: number, subject: string): Promise<{
  orderStr: string  // 支付串
  tradeNo: string   // 订单号
}>
```

### 9.2 微信支付

```typescript
// 微信支付
async function createWechatPayOrder(amount: number, description: string): Promise<{
  codeUrl: string   // 扫码支付链接
  orderId: string
}>
```

### 9.3 Stripe (国际)

```typescript
// Stripe 支付
async function createStripePayment(amount: number, currency: string): Promise<{
  clientSecret: string
  paymentIntentId: string
}>
```

## 十、安全考虑

### 10.1 许可证保护

- 许可证与设备绑定（最多 N 台设备）
- 许可证可转移（需手动停用原设备）
- 禁止共享许可证

### 10.2 防篡改

- 本地订阅状态加密存储
- 定期在线验证
- 异常行为检测

### 10.3 数据安全

- HTTPS 传输加密
- 敏感数据脱敏
- 符合 GDPR 等法规

---

## 十一、实施计划

### Phase 1: 基础会员系统

- [ ] 用户注册/登录
- [ ] 会员等级定义
- [ ] 本地订阅状态缓存
- [ ] 基础功能拦截

### Phase 2: 支付集成

- [ ] 支付宝/微信支付
- [ ] 订阅管理界面
- [ ] 订单管理

### Phase 3: 高级功能

- [ ] 设备管理
- [ ] 许可证系统
- [ ] 插件付费

### Phase 4: 国际化

- [ ] Stripe 支付
- [ ] 多语言支持

---

*文档版本: 1.0*
*创建时间: 2026-04-15*