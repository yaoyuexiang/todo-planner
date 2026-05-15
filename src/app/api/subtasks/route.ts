import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  const { task_id, title, sort_order } = await request.json()

  const { data, error } = await supabase
    .from('subtasks')
    .insert({ task_id, title: title.trim(), sort_order })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
