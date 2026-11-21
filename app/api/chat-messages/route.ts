import type { NextRequest } from 'next/server'
import { client, getInfo } from '@/app/api/utils/common'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const {
    inputs,
    query,
    files,
    conversation_id: conversationId,
    response_mode: responseMode,
  } = body
  const participantCode = inputs?.participant_code
  if (typeof participantCode !== 'string' || !participantCode.trim()) {
    return Response.json({ code: 'invalid_param', message: '請先填寫受測代碼。' }, { status: 400 })
  }

  const { user } = getInfo(request)
  const res = await client.createChatMessage({ ...inputs, participant_code: participantCode.trim() }, query, user, responseMode, conversationId, files)
  return new Response(res.data as any)
}
