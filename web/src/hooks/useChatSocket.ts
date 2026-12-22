import { Client } from '@stomp/stompjs'
import { useEffect, useRef } from 'react'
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

    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const client = new Client({
      brokerURL: `${protocol}://${window.location.host}/ws`,
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
      reconnectDelay: 3000,
      onConnect: () => {
        client.subscribe(`/topic/chats.${chatId}`, (frame) => {
          const message = JSON.parse(frame.body) as Message
          onMessageRef.current(message)
        })
      },
    })

    client.activate()

    return () => {
      void client.deactivate()
    }
  }, [accessToken, chatId])
}
