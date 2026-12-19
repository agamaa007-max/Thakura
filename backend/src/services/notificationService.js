export async function createNotification(supabase, {
  organizationId,
  userId = null,
  type,
  title,
  message,
  entityType = null,
  entityId = null,
}) {
  if (!supabase || !organizationId) return;
  try {
    await supabase.from('notifications').insert({
      organization_id: organizationId,
      user_id: userId,
      type,
      title,
      message,
      entity_type: entityType,
      entity_id: entityId,
    });
  } catch (err) {
    console.error('[notification] Failed to insert notification:', err.message);
  }
}

export async function notifyApprovers(supabaseAdmin, organizationId, payload) {
  if (!supabaseAdmin) return;
  try {
    const { data: approvers } = await supabaseAdmin
      .from('organization_members')
      .select('user_id')
      .eq('organization_id', organizationId)
      .eq('status', 'active')
      .in('role_key', ['super_admin', 'owner', 'admin', 'finance_manager']);

    if (!approvers?.length) return;
    const rows = approvers.map((m) => ({
      organization_id: organizationId,
      user_id: m.user_id,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      entity_type: payload.entityType || null,
      entity_id: payload.entityId || null,
    }));
    await supabaseAdmin.from('notifications').insert(rows);
  } catch (err) {
    console.error('[notification] Failed to notify approvers:', err.message);
  }
}
