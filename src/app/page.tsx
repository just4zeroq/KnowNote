'use client'
import { Store } from '@tauri-apps/plugin-store'
import { useRouter  } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isMobileDevice } from '@/lib/check'

export default function Home() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)

  async function init() {
    try {
      // 检查是否在 Tauri 环境中
      const isTauri = typeof window !== 'undefined' && !!(window as any).__TAURI_INTERNALS__
      if (isTauri) {
        const store = await Store.load('store.json')
        let currentPage = await store.get<string>('currentPage')

        if (isMobileDevice()) {
          if (currentPage?.includes('/mobile')) {
            router.push(currentPage || '/mobile/chat')
          } else {
            router.push('/mobile/chat')
          }
        } else {
          if (currentPage === '/core/article' || currentPage === '/core/record') {
            currentPage = '/core/main'
            await store.set('currentPage', '/core/main')
            await store.save()
          }

          if (!currentPage?.includes('/mobile')) {
            router.push(currentPage || '/core/main')
          } else {
            router.push('/core/main')
          }
        }
      } else {
        // 非 Tauri 环境（浏览器），直接跳转到主页面
        router.push('/core/main')
      }
    } catch (error) {
      console.error('Init error:', error)
      router.push('/core/main')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    init()
  }, [])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold mb-2">KnowNote</div>
          <div className="text-gray-500">Loading...</div>
        </div>
      </div>
    )
  }

  return null
}
