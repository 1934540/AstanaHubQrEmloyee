const { supabase, sendJson, methodNotAllowed, requireAdmin, handleError } = require("../_lib/supabase");
const { mapHub } = require("../_lib/mappers");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  if (requireAdmin(req, res)) return null;

  const { data, error } = await supabase
    .from("hubs")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) return handleError(res, error, "Failed to load hubs.");
  return sendJson(res, 200, { hubs: (data || []).map(mapHub) });
};
