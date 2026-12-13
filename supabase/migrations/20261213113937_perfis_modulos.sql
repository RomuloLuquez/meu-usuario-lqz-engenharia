-- Fase 3: module_permissions só aceita um objeto { modulo: true|false }.
alter table public.profiles
  add constraint profiles_module_permissions_objeto
  check (
    jsonb_typeof(module_permissions) = 'object'
    and not jsonb_path_exists(module_permissions, '$.* ? (@.type() != "boolean")')
  );
