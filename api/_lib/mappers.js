function mapEmployee(row) {
  return {
    id: row.public_id,
    uid: row.uid,
    name: row.name,
    role: row.role,
    organization: row.organization,
    department: row.department || "",
    studentGroup: "",
    username: row.username,
    password: row.password || "",
    avatar: row.avatar || "",
    isVip: Boolean(row.is_vip),
    isActive: row.is_active !== false
  };
}

function mapLog(row) {
  const employee = row.employees || row.employee || {};
  return {
    id: row.uid,
    employeeId: employee.public_id || row.employee_public_id || "",
    employeeUid: employee.uid || row.employee_uid || "",
    employeeName: employee.name || row.employee_name || "",
    role: employee.role || row.role || "",
    organization: employee.organization || row.organization || "",
    date: row.date,
    checkInTime: String(row.check_in_time || "").slice(0, 5),
    checkOutTime: row.check_out_time ? String(row.check_out_time).slice(0, 5) : "",
    workDuration: row.work_duration || "",
    status: row.status,
    details: row.details || ""
  };
}

function mapHub(row) {
  return {
    id: row.id,
    uid: row.uid,
    slug: row.slug,
    name: row.name,
    city: row.city || "",
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
    geofence_radius: row.geofence_radius,
    geofence_enabled: Boolean(row.geofence_enabled),
    is_active: row.is_active !== false,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

module.exports = {
  mapEmployee,
  mapLog,
  mapHub
};
