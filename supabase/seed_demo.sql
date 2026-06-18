insert into public.hubs (slug, name, city, latitude, longitude, geofence_radius, geofence_enabled, is_active)
values ('kyzylorda', 'Kyzylorda Hub', 'Kyzylorda', 44.8488, 65.4823, 150, false, true)
on conflict (slug) do update
set name = excluded.name,
    city = excluded.city,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    geofence_radius = excluded.geofence_radius,
    geofence_enabled = excluded.geofence_enabled,
    is_active = excluded.is_active,
    updated_at = now();

delete from public.gate_qrs
where code <> 'KZOHUB-COMMON-GATE';

insert into public.gate_qrs (hub_id, code, title, is_active)
values (null, 'KZOHUB-COMMON-GATE', 'Common entrance QR', true)
on conflict (code) do update
set hub_id = excluded.hub_id,
    title = excluded.title,
    is_active = excluded.is_active;

insert into public.employees
  (hub_id, public_id, name, role, organization, department, username, password, is_vip)
select id, 'EMP001', 'Aigerim Sakenova', 'manager', slug, 'Regional hub director office', 'aigerim', 'aigerim123', false
from public.hubs where slug = 'kyzylorda'
on conflict (public_id) do update
set hub_id = excluded.hub_id,
    name = excluded.name,
    role = excluded.role,
    organization = excluded.organization,
    department = excluded.department,
    username = excluded.username,
    password = excluded.password,
    is_vip = excluded.is_vip,
    updated_at = now();

insert into public.employees
  (hub_id, public_id, name, role, organization, department, username, password, is_vip)
select id, 'EMP002', 'Daulet Serik', 'staff', slug, 'Community team', 'daulet', 'daulet123', false
from public.hubs where slug = 'kyzylorda'
on conflict (public_id) do update
set hub_id = excluded.hub_id,
    name = excluded.name,
    role = excluded.role,
    organization = excluded.organization,
    department = excluded.department,
    username = excluded.username,
    password = excluded.password,
    is_vip = excluded.is_vip,
    updated_at = now();

insert into public.users (hub_id, username, password, role, organization, employee_id, is_active)
select e.hub_id, e.username, e.password, 'employee', e.organization, e.id, true
from public.employees e
where e.public_id in ('EMP001', 'EMP002')
on conflict (username) do update
set hub_id = excluded.hub_id,
    password = excluded.password,
    role = excluded.role,
    organization = excluded.organization,
    employee_id = excluded.employee_id,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.users (hub_id, username, password, role, organization, employee_id, is_active)
select id, 'kyzylorda-director', 'kyzylorda123', 'hub_admin', slug, null, true
from public.hubs
where slug = 'kyzylorda'
on conflict (username) do update
set hub_id = excluded.hub_id,
    password = excluded.password,
    role = excluded.role,
    organization = excluded.organization,
    employee_id = excluded.employee_id,
    is_active = excluded.is_active,
    updated_at = now();

insert into public.users (username, password, role, organization, employee_id, is_active)
values ('superadmin', 'superadmin123', 'super_admin', null, null, true)
on conflict (username) do update
set password = excluded.password,
    role = excluded.role,
    organization = excluded.organization,
    employee_id = excluded.employee_id,
    is_active = excluded.is_active,
    updated_at = now();
