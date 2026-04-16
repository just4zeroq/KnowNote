/**
 * Hello World 插件示例
 *
 * 这是一个简单的插件示例，演示了插件的基本结构
 */

define({
  // 插件元数据
  name: 'hello-world',
  version: '1.0.0',

  // 插件加载时调用
  onLoad: async function(api) {
    console.log('[HelloWorld] Plugin loaded')

    // 注册一个命令
    api.ui.addCommand({
      id: 'hello-world:greet',
      label: 'Say Hello',
      shortcut: 'Mod+Shift+H',
      handler: function() {
        api.ui.showNotification('Hello from KnowNote Plugin!', 'info')
      }
    })

    // 监听快捷键
    api.event.on('shortcut:triggered', function(shortcut) {
      if (shortcut === 'Mod+Shift+H') {
        api.ui.showNotification('Hello World!', 'success')
      }
    })
  },

  // 插件启用时调用
  onEnable: async function(api) {
    console.log('[HelloWorld] Plugin enabled')

    // 存储启用状态
    await api.storage.set('enabled', true)
  },

  // 插件禁用时调用
  onDisable: async function(api) {
    console.log('[HelloWorld] Plugin disabled')

    // 清除启用状态
    await api.storage.set('enabled', false)
  },

  // 插件卸载时调用
  onUnload: async function(api) {
    console.log('[HelloWorld] Plugin unloaded')
  },

  // 设置变更时调用
  onSettingsChange: function(key, value) {
    console.log('[HelloWorld] Setting changed:', key, value)
  },

  // 获取设置
  getSettings: function() {
    return {
      greeting: 'Hello',
      showNotification: true
    }
  }
})