/**
 * Word Counter 插件
 *
 * 统计编辑器中的字数和字符数
 */

define({
  name: 'word-counter',
  version: '1.0.0',

  onLoad: async function(api) {
    console.log('[WordCounter] Plugin loaded')

    // 存储统计结果的元素
    let statsElement = null

    // 统计函数
    function countWords(text) {
      // 中文字符
      const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length
      // 英文单词
      const englishWords = text.match(/[a-zA-Z]+/g) || []
      // 其他字符
      const otherChars = text.length - chineseChars - englishWords.join('').length

      return {
        characters: text.length,
        chineseChars,
        englishWords: englishWords.length,
        otherChars
      }
    }

    // 创建统计显示
    function updateStats() {
      try {
        const content = api.editor.getContent()
        const stats = countWords(content)

        // 显示通知
        api.ui.showNotification(
          `字数统计:\n` +
          `- 总字符: ${stats.characters}\n` +
          `- 中文: ${stats.chineseChars}\n` +
          `- 英文单词: ${stats.englishWords}\n` +
          `- 其他: ${stats.otherChars}`,
          'info'
        )
      } catch (error) {
        console.error('[WordCounter] Error:', error)
      }
    }

    // 注册命令
    api.ui.addCommand({
      id: 'word-counter:count',
      label: '统计字数',
      shortcut: 'Mod+Shift+W',
      handler: function() {
        updateStats()
      }
    })

    // 监听编辑器内容变化
    api.editor.onChange(function(content) {
      // 可以在这里更新状态栏显示
      console.log('[WordCounter] Content changed, length:', content.length)
    })
  },

  onEnable: async function(api) {
    console.log('[WordCounter] Plugin enabled')
  },

  onDisable: async function(api) {
    console.log('[WordCounter] Plugin disabled')
  }
})