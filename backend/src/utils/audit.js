export async function logActivity(supabase, {
  organizationId,
  actorId,
  action,
  entityType,
  entityId = null,
  metadata = {},
  ipAddress = null,
}) {
  if (!supabase || !organizationId) return;
  try {
    await supabase.from('activity_logs').insert({
      organization_id: organizationId,
      actor_id: actorId || null,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      metadata,
      ip_address: ipAddress,
    });
  } catch (err) {
    console.error('[audit] Failed to write activity log:', err.message);
  }
}
