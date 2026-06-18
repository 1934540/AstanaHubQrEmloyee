const { supabase, sendJson, methodNotAllowed, getJsonBody, handleError } = require("../_lib/supabase");
const { acceptsGateQr, calculateStatus, formatDuration, toDateParts } = require("../_lib/attendance");
const { mapEmployee, mapLog } = require("../_lib/mappers");

async function findEmployee(employeeId, employeeUid) {
  let query = supabase
    .from("employees")
    .select("*, hubs(*)")
    .eq("is_active", true);

  if (employeeUid) {
    query = query.eq("uid", employeeUid);
  } else {
    query = query.eq("public_id", employeeId);
  }

  return query.maybeSingle();
}

function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371000;
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
}

function validateHubLocation(employee, latitude, longitude) {
  const hub = employee.hubs || {};
  if (!hub.geofence_enabled) return null;

  const lat = Number(latitude);
  const lng = Number(longitude);
  const hubLat = Number(hub.latitude);
  const hubLng = Number(hub.longitude);
  const radius = Number(hub.geofence_radius || 150);

  if (![lat, lng, hubLat, hubLng, radius].every(Number.isFinite)) {
    return "Геолокация обязательна для отметки в этом хабе.";
  }

  const distance = calculateDistanceMeters(lat, lng, hubLat, hubLng);
  if (distance > radius) {
    return `Сканирование доступно только в радиусе ${radius} м от ${hub.name || "хаба"}. Сейчас: ${Math.round(distance)} м.`;
  }

  return null;
}

function validateHubLocationStrict(employee, latitude, longitude) {
  const hub = employee.hubs || {};
  if (!hub.geofence_enabled) return null;

  const lat = Number(latitude);
  const lng = Number(longitude);
  const hubLat = Number(hub.latitude);
  const hubLng = Number(hub.longitude);
  const radius = Number(hub.geofence_radius || 150);

  if (![lat, lng, hubLat, hubLng, radius].every(Number.isFinite)) {
    return {
      status: 403,
      payload: {
        success: false,
        message: "Для отметки необходимо разрешить доступ к геолокации."
      }
    };
  }

  const distance = calculateDistanceMeters(lat, lng, hubLat, hubLng);
  if (distance > radius) {
    return {
      status: 403,
      payload: {
        success: false,
        message: "Вы находитесь вне зоны отметки",
        distance_meters: Math.round(distance),
        allowed_radius: radius
      }
    };
  }

  return null;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);

  const body = getJsonBody(req);
  const employeeId = String(body.employeeId || body.employee_id || "").trim();
  const employeeUid = String(body.employeeUid || body.employee_uid || "").trim();
  const qrPayload = String(body.qrPayload || body.qr_payload || "").trim();
  const scannedAt = body.scannedAt || body.scanned_at;
  const latitude = body.latitude ?? body.lat;
  const longitude = body.longitude ?? body.lng;

  if (!employeeId && !employeeUid) {
    return sendJson(res, 400, { detail: "Employee id is required." });
  }

  if (!acceptsGateQr(qrPayload)) {
    return sendJson(res, 400, { detail: "Неверный QR входа." });
  }

  const employeeResult = await findEmployee(employeeId, employeeUid);
  if (employeeResult.error) return handleError(res, employeeResult.error, "Failed to load employee.");
  if (!employeeResult.data) return sendJson(res, 404, { detail: "Сотрудник не найден." });

  const employee = employeeResult.data;
  const locationError = validateHubLocationStrict(employee, latitude, longitude);
  if (locationError) return sendJson(res, locationError.status, locationError.payload);

  const { date, time, weekday } = toDateParts(scannedAt);

  const gateResult = await supabase
    .from("gate_qrs")
    .select("*")
    .eq("code", "KZOHUB-COMMON-GATE")
    .eq("is_active", true)
    .maybeSingle();

  if (gateResult.error) return handleError(res, gateResult.error, "Failed to load gate QR.");

  const existingResult = await supabase
    .from("attendance_logs")
    .select("*, employees(*)")
    .eq("employee_id", employee.id)
    .eq("date", date)
    .maybeSingle();

  if (existingResult.error) return handleError(res, existingResult.error, "Failed to load attendance log.");

  if (!existingResult.data) {
    const status = calculateStatus(employee, time);
    const insertResult = await supabase
      .from("attendance_logs")
      .insert({
        employee_id: employee.id,
        hub_id: employee.hub_id || gateResult.data?.hub_id || null,
        gate_id: gateResult.data?.id || null,
        date,
        check_in_time: time,
        status: status.status,
        details: status.details
      })
      .select("*, employees(*)")
      .single();

    if (insertResult.error) return handleError(res, insertResult.error, "Failed to create attendance log.");
    return sendJson(res, 200, {
      eventType: "in",
      employee: mapEmployee(employee),
      log: mapLog(insertResult.data)
    });
  }

  if (!existingResult.data.check_out_time) {
    const updateResult = await supabase
      .from("attendance_logs")
      .update({
        gate_id: existingResult.data.gate_id || gateResult.data?.id || null,
        check_out_time: time,
        work_duration: formatDuration(existingResult.data.check_in_time, time),
        updated_at: new Date().toISOString()
      })
      .eq("id", existingResult.data.id)
      .select("*, employees(*)")
      .single();

    if (updateResult.error) return handleError(res, updateResult.error, "Failed to update attendance log.");
    return sendJson(res, 200, {
      eventType: "out",
      employee: mapEmployee(employee),
      log: mapLog(updateResult.data)
    });
  }

  return sendJson(res, 200, {
    eventType: "complete",
    employee: mapEmployee(employee),
    log: mapLog(existingResult.data)
  });
};
