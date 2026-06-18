const { supabase, sendJson, methodNotAllowed, getJsonBody, requireAdmin, handleError } = require("../../_lib/supabase");
const { mapHub } = require("../../_lib/mappers");

function normalizeRole(value) {
  const role = String(value || "").trim();
  if (role === "owner") return "super_admin";
  if (role === "admin") return "hub_admin";
  return role;
}

function getHubId(req) {
  return String(req.query.id || req.query.hub_id || "").trim();
}

function validateGeofence(body) {
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const radius = Number(body.geofence_radius ?? body.radius);
  const enabled = Boolean(body.geofence_enabled ?? body.geofenceEnabled);

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { error: "Latitude must be between -90 and 90." };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { error: "Longitude must be between -180 and 180." };
  }
  if (!Number.isFinite(radius) || radius <= 0) {
    return { error: "Geofence radius must be greater than 0." };
  }

  return {
    value: {
      latitude,
      longitude,
      geofence_radius: Math.round(radius),
      geofence_enabled: enabled
    }
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== "PATCH") return methodNotAllowed(res, ["PATCH"]);
  if (requireAdmin(req, res)) return null;

  const hubId = getHubId(req);
  if (!hubId) return sendJson(res, 400, { detail: "Hub id is required." });

  const body = getJsonBody(req);
  const actorRole = normalizeRole(body.actor_role || body.actorRole || req.headers["x-kzohub-role"]);
  const actorHubSlug = String(body.actor_hub_slug || body.actorHubSlug || req.headers["x-kzohub-hub-slug"] || "").trim();

  if (!["super_admin", "hub_admin"].includes(actorRole)) {
    return sendJson(res, 403, { detail: "Only hub administrators can update geofence settings." });
  }

  const validation = validateGeofence(body);
  if (validation.error) return sendJson(res, 400, { detail: validation.error });

  const hubResult = await supabase
    .from("hubs")
    .select("*")
    .eq("id", hubId)
    .eq("is_active", true)
    .maybeSingle();

  if (hubResult.error) return handleError(res, hubResult.error, "Failed to load hub.");
  if (!hubResult.data) return sendJson(res, 404, { detail: "Hub not found." });

  if (actorRole === "hub_admin" && hubResult.data.slug !== actorHubSlug) {
    return sendJson(res, 403, { detail: "Regional hub administrators can update only their own hub." });
  }

  const updateResult = await supabase
    .from("hubs")
    .update({
      ...validation.value,
      updated_at: new Date().toISOString()
    })
    .eq("id", hubId)
    .select("*")
    .single();

  if (updateResult.error) return handleError(res, updateResult.error, "Failed to update hub geofence.");
  return sendJson(res, 200, { success: true, hub: mapHub(updateResult.data) });
};
