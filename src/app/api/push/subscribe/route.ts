import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { subscription } = await request.json()

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return NextResponse.json({ error: 'Suscripción inválida' }, { status: 400 })
    }

    const userAgent = request.headers.get('user-agent') || ''
    const payload = {
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      user_agent: userAgent,
      updated_at: new Date().toISOString(),
    }

    // Usar adminClient tras verificar identidad con auth.getUser() para evitar fallos silenciosos de RLS en upsert (UPDATE)
    const admin = getAdminClient()
    const { error: adminError } = await admin
      .from('push_subscriptions')
      .upsert(payload, { onConflict: 'endpoint' })

    if (adminError) {
      const { error } = await supabase
        .from('push_subscriptions')
        .upsert(payload, { onConflict: 'endpoint' })

      if (error) {
        console.error('Error guardando push_subscription:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error en /api/push/subscribe:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { endpoint } = await request.json()

    if (endpoint) {
      const admin = getAdminClient()
      await admin
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', endpoint)
        .eq('user_id', user.id)
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error eliminando push_subscription:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
