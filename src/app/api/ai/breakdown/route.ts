import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: 'ANTHROPIC_API_KEY is not set in .env.local' },
      { status: 503 }
    )
  }

  const { title, notes } = await request.json()

  if (!title?.trim()) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 })
  }

  const prompt = `Given this task: "${title}"
Notes: "${notes || 'none'}"

Break it down into a flat, sequenced list of subtasks (max 7).
Return ONLY a JSON array of strings, ordered by suggested sequence.
Each subtask should be concrete and completable in one sitting.
Do not over-break — if the task is already atomic, return an empty array.`

  const message = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''

  // Parse the JSON array from the response
  let subtasks: string[] = []
  try {
    const match = text.match(/\[[\s\S]*\]/)
    if (match) subtasks = JSON.parse(match[0])
    if (!Array.isArray(subtasks)) subtasks = []
  } catch {
    subtasks = []
  }

  return NextResponse.json({ subtasks })
}
