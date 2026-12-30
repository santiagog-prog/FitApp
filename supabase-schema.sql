-- ════════════════════════════════════════════════════════════
-- FitApp — Esquema v5 (acceso privado)
-- Supabase → SQL Editor → New query → pegar todo → Run
--
-- Cada alumno ve SOLO lo suyo. El coach ve todo.
-- Nadie sin cuenta puede leer nada; solo enviar una solicitud.
--
-- Antes: Authentication → Sign In / Providers → activar "Anonymous sign-ins".
-- Después: crear tu usuario de coach (ver el final de este archivo).
-- ════════════════════════════════════════════════════════════

-- ── PERSONAS ─────────────────────────────────────────────────
create table if not exists coaches (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists alumnos (
  id text primary key,
  codigo text unique not null check (length(codigo) >= 8),
  nombre text, apellido text, edad numeric, genero text,
  objetivo text, nivel text, peso_inicial numeric, peso_actual numeric,
  altura numeric, fecha_inicio text, rutina_id text, plan_alimentacion_id text,
  whatsapp text, precio_mensual numeric, fecha_pago_proximo text,
  activo boolean not null default true, extra jsonb
);

-- Qué dispositivo (usuario anónimo) entró con el código de qué alumno
create table if not exists accesos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alumno_id text not null references alumnos(id) on delete cascade,
  creado timestamptz not null default now()
);
create index if not exists accesos_alumno on accesos(alumno_id);

-- ── CONTENIDO DEL COACH ──────────────────────────────────────
create table if not exists rutinas (
  id text primary key, nombre text, descripcion text, objetivo text, nivel text,
  duracion_semanas numeric, mesociclo text, dias jsonb, extra jsonb
);
create table if not exists planes (
  id text primary key, nombre text, objetivo text, calorias_objetivo numeric,
  macros jsonb, descripcion text, suplementos jsonb, comidas jsonb, extra jsonb
);
create table if not exists ejercicios (
  id text primary key, nombre text, grupo text, series numeric, repeticiones text,
  descanso_seg numeric, peso_sugerido numeric, nota_tecnica text,
  video_url text, foto text, extra jsonb
);
create table if not exists gym_info (
  id text primary key, data jsonb, updated_at text, extra jsonb
);

-- ── DATOS DE CADA ALUMNO ─────────────────────────────────────
create table if not exists registros (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  fecha text, dia_numero numeric, sesion_nombre text, duracion_min numeric,
  sensacion numeric, rating numeric, nota text, ejercicios_completados numeric,
  ejercicios_total numeric, series_data jsonb, ejercicios jsonb, extra jsonb
);
create index if not exists registros_alumno on registros(alumno_id, fecha);

create table if not exists pesos (
  alumno_id text references alumnos(id) on delete cascade, fecha text, kg numeric, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists medidas (
  alumno_id text references alumnos(id) on delete cascade, fecha text,
  cuello numeric, pecho numeric, cintura numeric, cadera numeric,
  brazo_izq numeric, brazo_der numeric, muslo_izq numeric, muslo_der numeric,
  pantorrilla numeric, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists medallas_alumno (
  alumno_id text references alumnos(id) on delete cascade, medalla_id text, extra jsonb,
  primary key (alumno_id, medalla_id)
);
create table if not exists notas (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  fecha text, texto text, leida boolean default false, extra jsonb
);
create table if not exists habitos (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  nombre text, icono text, hora_sugerida text, racha numeric default 0, creado text, extra jsonb
);
create table if not exists habito_checks (
  alumno_id text references alumnos(id) on delete cascade, fecha text, checks jsonb, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists nutricion_diaria (
  alumno_id text references alumnos(id) on delete cascade, fecha text,
  opciones jsonb, comidos jsonb, agua numeric default 0, alimentos jsonb,
  extras jsonb, suplementos jsonb, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists progreso_diario (
  alumno_id text references alumnos(id) on delete cascade, fecha text,
  pasos numeric default 0, agua_ml numeric default 0,
  sueno_h numeric default 0, calorias_activas numeric default 0, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists fitscore (
  alumno_id text references alumnos(id) on delete cascade, fecha text, score_data jsonb, extra jsonb,
  primary key (alumno_id, fecha)
);
create table if not exists food_scans (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  fecha text, scan_data jsonb, extra jsonb
);
create table if not exists objetivos (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  data jsonb, extra jsonb
);
create table if not exists fotos (
  id text primary key, alumno_id text not null references alumnos(id) on delete cascade,
  storage_path text, fecha text, tipo text, descripcion text, extra jsonb
);
-- Cuestionario, videos de técnica y pagos ("pagos" es solo del coach)
create table if not exists datos_alumno (
  alumno_id text references alumnos(id) on delete cascade, clave text, data jsonb, extra jsonb,
  primary key (alumno_id, clave)
);

-- ── SOLICITUDES ("Quiero empezar") ───────────────────────────
create table if not exists solicitudes (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  nombre text not null check (length(nombre) between 1 and 120),
  whatsapp text check (length(whatsapp) <= 40),
  datos jsonb not null check (length(datos::text) < 20000),
  estado text not null default 'nueva', extra jsonb
);

-- ── FUNCIONES DE ACCESO ──────────────────────────────────────
create or replace function es_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from coaches where user_id = auth.uid());
$$;

-- Si el coach pausa al alumno (activo = false), pierde el acceso al instante
create or replace function mi_alumno() returns text
language sql stable security definer set search_path = public as $$
  select x.alumno_id from accesos x join alumnos a on a.id = x.alumno_id
  where x.user_id = auth.uid() and a.activo;
$$;

create or replace function mi_rutina() returns text
language sql stable security definer set search_path = public as $$
  select rutina_id from alumnos where id = mi_alumno();
$$;
create or replace function mi_plan() returns text
language sql stable security definer set search_path = public as $$
  select plan_alimentacion_id from alumnos where id = mi_alumno();
$$;

create or replace function canjear_codigo(p_codigo text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v_id text;
begin
  if auth.uid() is null then return null; end if;
  select id into v_id from alumnos
   where codigo = upper(regexp_replace(coalesce(p_codigo,''), '[^A-Za-z0-9]', '', 'g')) and activo;
  if v_id is null then return null; end if;
  insert into accesos(user_id, alumno_id) values (auth.uid(), v_id)
    on conflict (user_id) do update set alumno_id = excluded.alumno_id;
  return v_id;
end $$;

create or replace function hay_cupo_solicitudes() returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) < 100 from solicitudes where creado > now() - interval '1 hour';
$$;

revoke execute on function es_coach(), mi_alumno(), mi_rutina(), mi_plan(), canjear_codigo(text) from public, anon;
grant execute on function es_coach(), mi_alumno(), mi_rutina(), mi_plan(), canjear_codigo(text) to authenticated;
grant execute on function hay_cupo_solicitudes() to anon, authenticated;

-- El alumno edita su perfil, pero no su código, plan, precio ni estado
create or replace function proteger_alumno() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not es_coach() then
    new.id := old.id; new.codigo := old.codigo; new.activo := old.activo;
    new.rutina_id := old.rutina_id; new.plan_alimentacion_id := old.plan_alimentacion_id;
    new.precio_mensual := old.precio_mensual; new.fecha_pago_proximo := old.fecha_pago_proximo;
    new.fecha_inicio := old.fecha_inicio;
  end if;
  -- Código nuevo = los dispositivos con el código viejo quedan fuera
  if new.codigo is distinct from old.codigo then
    delete from accesos where alumno_id = old.id;
  end if;
  return new;
end $$;
drop trigger if exists proteger_alumno on alumnos;
create trigger proteger_alumno before update on alumnos for each row execute function proteger_alumno();

-- El alumno solo puede marcar sus notas como leídas
create or replace function proteger_nota() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not es_coach() then
    new.id := old.id; new.alumno_id := old.alumno_id; new.fecha := old.fecha;
    new.texto := old.texto; new.extra := old.extra;
  end if;
  return new;
end $$;
drop trigger if exists proteger_nota on notas;
create trigger proteger_nota before update on notas for each row execute function proteger_nota();

-- ── PERMISOS ─────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'coaches','alumnos','accesos','rutinas','planes','ejercicios','gym_info','registros','pesos',
    'medidas','medallas_alumno','notas','habitos','habito_checks','nutricion_diaria',
    'progreso_diario','fitscore','food_scans','objetivos','fotos','datos_alumno','solicitudes'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('drop policy if exists "allow all" on %I', t);
    execute format('drop policy if exists "coach" on %I', t);
    execute format('drop policy if exists "alumno" on %I', t);
    if t not in ('coaches','accesos') then
      execute format('grant select, insert, update, delete on %I to authenticated', t);
      execute format('create policy "coach" on %I for all to authenticated using ((select es_coach())) with check ((select es_coach()))', t);
    end if;
  end loop;

  foreach t in array array[
    'registros','pesos','medidas','medallas_alumno','habitos','habito_checks','nutricion_diaria',
    'progreso_diario','fitscore','food_scans','objetivos','fotos'
  ] loop
    execute format('create policy "alumno" on %I for all to authenticated using (alumno_id = (select mi_alumno())) with check (alumno_id = (select mi_alumno()))', t);
  end loop;
end $$;

create policy "alumno" on alumnos for select to authenticated using (id = (select mi_alumno()));
drop policy if exists "alumno edita" on alumnos;
create policy "alumno edita" on alumnos for update to authenticated
  using (id = (select mi_alumno())) with check (id = (select mi_alumno()));
create policy "alumno" on rutinas for select to authenticated using (id = (select mi_rutina()));
create policy "alumno" on planes  for select to authenticated using (id = (select mi_plan()));
create policy "alumno" on ejercicios for select to authenticated using ((select mi_alumno()) is not null);
create policy "alumno" on gym_info   for select to authenticated using ((select mi_alumno()) is not null);
create policy "alumno" on notas for select to authenticated using (alumno_id = (select mi_alumno()));
drop policy if exists "alumno lee nota" on notas;
create policy "alumno lee nota" on notas for update to authenticated
  using (alumno_id = (select mi_alumno())) with check (alumno_id = (select mi_alumno()));
create policy "alumno" on datos_alumno for all to authenticated
  using (alumno_id = (select mi_alumno()) and clave <> 'pagos')
  with check (alumno_id = (select mi_alumno()) and clave <> 'pagos');

grant insert (nombre, whatsapp, datos) on solicitudes to anon;
drop policy if exists "cualquiera solicita" on solicitudes;
create policy "cualquiera solicita" on solicitudes for insert to anon, authenticated
  with check (estado = 'nueva' and hay_cupo_solicitudes());

-- ── FOTOS (privadas: solo su dueño y el coach) ───────────────
insert into storage.buckets (id, name, public) values ('fotos','fotos', false)
  on conflict (id) do update set public = false;
drop policy if exists "fitapp fotos" on storage.objects;
create policy "fitapp fotos" on storage.objects for all to authenticated
  using      (bucket_id = 'fotos' and ((select es_coach()) or (storage.foldername(name))[1] = (select mi_alumno())))
  with check (bucket_id = 'fotos' and ((select es_coach()) or (storage.foldername(name))[1] = (select mi_alumno())));

-- ── TU USUARIO DE COACH ──────────────────────────────────────
-- 1. Authentication → Users → Add user (tu correo y una contraseña que solo tú sepas)
-- 2. Cambia el correo aquí abajo, quita los dos guiones y ejecuta solo esa línea:
-- insert into coaches(user_id) select id from auth.users where email = 'TU_CORREO';
