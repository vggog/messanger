import { Client } from '@stomp/stompjs'
import { useEffect, useRef } from 'react'
import { WS_BASE } from '../config'
import type { Message } from '../types'

interface UseChatSocketOptions {
  accessToken: string | undefined
  chatId: string | null
  onMessage: (message: Message) => void
}

export function useChatSocket({ accessToken, chatId, onMessage }: UseChatSocketOptions) {
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  useEffect(() => {
    if (!accessToken || !chatId) {
      return
    }
    const client = new Client({
      brokerURL: `${WS_BASE}/ws`,
      connectHeaders: { Authorization: `Bearer ${accessToken}` },
      reconnectDelay: 3000,
      onConnect: () => {
        client.subscribe(`/topic/chats.${chatId}`, (frame) => {
          onMessageRef.current(JSON.parse(frame.body) as Message)
        })
      },
    })
    client.activate()
    return () => {
      void client.deactivate()
    }
  }, [accessToken, chatId])
}
