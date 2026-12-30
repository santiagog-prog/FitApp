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

-- Plan automático: la persona termina el diagnóstico y entra sin entrenador.
-- Crea su ficha, rutina y comida, o las rehace si ya las tenía. Solo toca lo suyo.
create or replace function crear_mi_plan(p_nombre text, p_perfil jsonb, p_rutina jsonb, p_plan jsonb, p_intake jsonb, p_fecha text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_id text; v_cod text := ''; v_b bytea; i int; v_nom text := left(trim(coalesce(p_nombre,'')), 60);
        v_hoy text := case when p_fecha ~ '^\d{4}-\d{2}-\d{2}$' then p_fecha else to_char(now(),'YYYY-MM-DD') end;
begin
  if auth.uid() is null or es_coach() then raise exception 'sin permiso'; end if;
  if length(p_rutina::text) > 60000 or length(coalesce(p_plan::text,'')) > 60000 or length(p_intake::text) > 20000
     or jsonb_typeof(p_rutina->'dias') is distinct from 'array' then raise exception 'datos no válidos'; end if;
  v_id := mi_alumno();
  if v_id is not null then
    select codigo into v_cod from alumnos where id = v_id and rutina_id = 'r_'||v_id;
    if v_cod is null then raise exception 'este plan lo maneja un entrenador'; end if;
    update alumnos set objetivo = p_perfil->>'objetivo', nivel = p_perfil->>'nivel', edad = (p_perfil->>'edad')::numeric,
      genero = coalesce(p_perfil->>'genero', genero), altura = (p_perfil->>'altura')::numeric, peso_actual = (p_perfil->>'peso')::numeric where id = v_id;
  else
    if v_nom = '' then raise exception 'falta el nombre'; end if;
    if (select count(*) from alumnos where extra->>'auto' = 'si' and (extra->>'creado')::timestamptz > now() - interval '1 hour') >= 60
      then raise exception 'cupo lleno'; end if;
    v_id := 'a_'||replace(gen_random_uuid()::text,'-','');
    v_b := decode(replace(gen_random_uuid()::text,'-',''),'hex');
    foreach i in array array[0,1,2,3,4,5,10,11] loop
      v_cod := v_cod || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(v_b,i) % 31, 1);
    end loop;
    insert into alumnos(id, codigo, nombre, edad, genero, objetivo, nivel, peso_inicial, peso_actual, altura, fecha_inicio, rutina_id, plan_alimentacion_id, activo, extra)
    values (v_id, v_cod, v_nom, (p_perfil->>'edad')::numeric, p_perfil->>'genero', p_perfil->>'objetivo', p_perfil->>'nivel',
      (p_perfil->>'peso')::numeric, (p_perfil->>'peso')::numeric, (p_perfil->>'altura')::numeric, v_hoy, 'r_'||v_id, 'p_'||v_id, true,
      jsonb_build_object('auto','si','creado',now()));
    insert into accesos(user_id, alumno_id) values (auth.uid(), v_id) on conflict (user_id) do update set alumno_id = excluded.alumno_id;
  end if;
  delete from rutinas where id = 'r_'||v_id;
  insert into rutinas(id, nombre, descripcion, objetivo, nivel, duracion_semanas, mesociclo, dias, extra)
  values ('r_'||v_id, left(p_rutina->>'nombre',80), left(p_rutina->>'descripcion',300), p_rutina->>'objetivo', p_rutina->>'nivel', 8, '', p_rutina->'dias', '{"auto":"si"}');
  delete from planes where id = 'p_'||v_id;
  if jsonb_typeof(p_plan->'comidas') = 'array' then
    insert into planes(id, nombre, objetivo, calorias_objetivo, macros, descripcion, suplementos, comidas, extra)
    values ('p_'||v_id, left(p_plan->>'nombre',80), p_plan->>'objetivo', (p_plan->>'calorias_objetivo')::numeric, p_plan->'macros', left(p_plan->>'descripcion',300), '[]', p_plan->'comidas', '{"auto":"si"}');
  end if;
  insert into datos_alumno(alumno_id, clave, data) values (v_id, 'intake', p_intake)
    on conflict (alumno_id, clave) do update set data = excluded.data;
  insert into pesos(alumno_id, fecha, kg) values (v_id, v_hoy, (p_perfil->>'peso')::numeric)
    on conflict (alumno_id, fecha) do update set kg = excluded.kg;
  return jsonb_build_object('id', v_id, 'codigo', v_cod);
end $$;
revoke execute on function crear_mi_plan(text,jsonb,jsonb,jsonb,jsonb,text) from public, anon;
grant execute on function crear_mi_plan(text,jsonb,jsonb,jsonb,jsonb,text) to authenticated;

-- ── AVISOS ───────────────────────────────────────────────────
-- A quién avisar ahora: le toca entrenar hoy, a esta hora, y aún no entrenó.
-- Solo responde a quien tenga la clave privada de avisos (aquí va su huella, no la clave).
create or replace function avisos_pendientes(p_clave text, p_hora int)
returns table(alumno text, sub jsonb, texto text)
language sql stable security definer set search_path = public as $$
  with h as (select (now() at time zone 'America/Guayaquil')::date as dia)
  select a.id, d.data->'sub', d.data->'dias'->>(extract(dow from h.dia)::int::text)
  from h, datos_alumno d join alumnos a on a.id = d.alumno_id and a.activo
  where d.clave = 'avisos'
    and encode(sha256(convert_to(p_clave,'UTF8')),'hex') = 'c9902279609d4655bb80e9f911125edca36929d1503e7730127c6605d91af521'
    and d.data->>'hora' = p_hora::text
    and jsonb_typeof(d.data->'sub') = 'object'
    and d.data->'dias' ? (extract(dow from h.dia)::int::text)
    and not exists (select 1 from registros r where r.alumno_id = a.id and r.fecha::text = h.dia::text);
$$;
revoke all on function avisos_pendientes(text,int) from public;
grant execute on function avisos_pendientes(text,int) to anon;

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

-- ── PREGUNTAS ────────────────────────────────────────────────
-- El alumno pregunta, la IA responde (.github/workflows/preguntas.yml)
create table if not exists preguntas (
  id bigint generated always as identity primary key,
  alumno_id text not null references alumnos(id) on delete cascade,
  texto text not null, sobre text, respuesta text,
  creado timestamptz not null default now(), respondido timestamptz
);
create index if not exists preguntas_alumno on preguntas(alumno_id, creado desc);
alter table preguntas enable row level security;
revoke all on preguntas from anon, authenticated;
grant select on preguntas to authenticated;
drop policy if exists "alumno" on preguntas;
create policy "alumno" on preguntas for select to authenticated using (alumno_id = (select mi_alumno()) or (select es_coach()));

-- Máximo 10 por persona y 300 en total al día: así el gasto tiene techo
create or replace function preguntar(p_texto text, p_sobre text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v text := mi_alumno(); t text := left(btrim(coalesce(p_texto,'')), 500);
begin
  if v is null then return 'sin_sesion'; end if;
  if length(t) < 3 then return 'vacia'; end if;
  perform pg_advisory_xact_lock(hashtext('preguntar'));
  if (select count(*) from preguntas where alumno_id = v and creado > now() - interval '1 day') >= 10
  or (select count(*) from preguntas where creado > now() - interval '1 day') >= 300 then return 'limite'; end if;
  insert into preguntas(alumno_id, texto, sobre) values (v, t, left(p_sobre, 80));
  return 'ok';
end $$;
revoke all on function preguntar(text,text) from public, anon;
grant execute on function preguntar(text,text) to authenticated;

create or replace function clave_envio_ok(p_clave text) returns boolean
language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(coalesce(p_clave,''),'UTF8')),'hex') = 'c9902279609d4655bb80e9f911125edca36929d1503e7730127c6605d91af521';
$$;
revoke all on function clave_envio_ok(text) from public, anon, authenticated;

-- Va sin nombre, código ni teléfono: solo lo que hace falta para responder bien
create or replace function preguntas_pendientes(p_clave text)
returns table(id bigint, texto text, sobre text, perfil jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.texto, p.sobre, jsonb_build_object('edad', a.edad, 'objetivo', a.objetivo, 'nivel', a.nivel,
    'lugar', d.data->'lugar_entreno', 'lesiones', d.data->'lesiones', 'salud', d.data->'condiciones_medicas', 'no_come', d.data->'alergias')
  from preguntas p join alumnos a on a.id = p.alumno_id and a.activo
  left join datos_alumno d on d.alumno_id = a.id and d.clave = 'intake'
  where clave_envio_ok(p_clave) and p.respuesta is null and p.creado > now() - interval '3 days'
  order by p.creado limit 30;
$$;

-- Guarda la respuesta y devuelve a dónde mandar el aviso (o nada)
create or replace function responder_pregunta(p_clave text, p_id bigint, p_respuesta text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v text;
begin
  if not clave_envio_ok(p_clave) then return null; end if;
  update preguntas set respuesta = left(p_respuesta, 1500), respondido = now()
   where id = p_id and respuesta is null returning alumno_id into v;
  return (select data->'sub' from datos_alumno where alumno_id = v and clave = 'avisos');
end $$;
revoke all on function preguntas_pendientes(text), responder_pregunta(text,bigint,text) from public;
grant execute on function preguntas_pendientes(text), responder_pregunta(text,bigint,text) to anon;

-- ── SALUD DEL CELULAR ────────────────────────────────────────
-- El atajo del iPhone manda pasos, sueño y calorías con una clave propia que solo sirve para eso
create table if not exists salud_claves (
  alumno_id text primary key references alumnos(id) on delete cascade,
  huella text not null unique
);
alter table salud_claves enable row level security;
revoke all on salud_claves from anon, authenticated;

create or replace function crear_clave_salud() returns text
language plpgsql volatile security definer set search_path = public as $$
declare v text := mi_alumno(); k text := replace(gen_random_uuid()::text, '-', '');
begin
  if v is null then raise exception 'sin_sesion'; end if;
  insert into salud_claves values (v, encode(sha256(convert_to(k,'UTF8')),'hex'))
  on conflict (alumno_id) do update set huella = excluded.huella;
  return k;
end $$;
revoke all on function crear_clave_salud() from public, anon;
grant execute on function crear_clave_salud() to authenticated;

-- El iPhone en español escribe los decimales con coma
create or replace function numero_salud(t text, tope numeric) returns numeric
language sql immutable as $$
  select case when replace(btrim(t), ',', '.') ~ '^[0-9]{1,7}([.][0-9]{1,20})?$' then least(round(replace(btrim(t), ',', '.')::numeric, 1), tope) else 0 end
$$;

create or replace function guardar_salud(p_clave text, p_fecha text, p_pasos text default null, p_sueno text default null, p_calorias text default null) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v text;
begin
  select s.alumno_id into v from salud_claves s join alumnos a on a.id = s.alumno_id and a.activo
  where s.huella = encode(sha256(convert_to(coalesce(btrim(p_clave),''),'UTF8')),'hex');
  if v is null then return 'Clave incorrecta'; end if;
  if p_fecha is null or p_fecha not in (to_char(now(),'YYYY-MM-DD'), to_char(now() - interval '1 day','YYYY-MM-DD'), to_char(now() + interval '1 day','YYYY-MM-DD')) then return 'Fecha incorrecta'; end if;
  insert into progreso_diario as d (alumno_id, fecha, pasos, sueno_h, calorias_activas)
  values (v, p_fecha, round(coalesce(numero_salud(p_pasos,100000),0)), coalesce(numero_salud(p_sueno,24),0), round(coalesce(numero_salud(p_calorias,10000),0)))
  on conflict (alumno_id, fecha) do update set pasos = greatest(coalesce(d.pasos,0), excluded.pasos),
    sueno_h = greatest(coalesce(d.sueno_h,0), excluded.sueno_h), calorias_activas = greatest(coalesce(d.calorias_activas,0), excluded.calorias_activas);
  return 'Listo';
end $$;
revoke all on function guardar_salud(text,text,text,text,text) from public;
grant execute on function guardar_salud(text,text,text,text,text) to anon, authenticated;

-- ── IA: FOTO DE COMIDA Y RESPUESTAS AL MOMENTO ───────────────
-- La usa solo la función "ia" (supabase/functions/ia). El alumno no puede tocar estas tablas.
create table if not exists premium (
  alumno_id text primary key references alumnos(id) on delete cascade,
  hasta date not null
);
create table if not exists ia_fotos (
  alumno_id text primary key references alumnos(id) on delete cascade,
  total int not null default 0, dia date not null default current_date, hoy int not null default 0
);
alter table premium enable row level security;
alter table ia_fotos enable row level security;
revoke all on premium, ia_fotos from anon, authenticated;

-- 3 fotos gratis por persona; con Plus, 15 al día. Tope general de 300 al día para cuidar el gasto
create or replace function ia_usar_foto(p_alumno text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare plus boolean; f ia_fotos;
begin
  perform pg_advisory_xact_lock(hashtext('ia_foto'));
  select exists(select 1 from premium where alumno_id = p_alumno and hasta >= current_date) into plus;
  insert into ia_fotos(alumno_id) values (p_alumno) on conflict do nothing;
  update ia_fotos set hoy = 0, dia = current_date where alumno_id = p_alumno and dia <> current_date;
  select * into f from ia_fotos where alumno_id = p_alumno;
  if not plus and f.total >= 3 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  if f.hoy >= 15 or (select coalesce(sum(hoy),0) from ia_fotos where dia = current_date) >= 300 then return jsonb_build_object('ok', false, 'motivo', 'dia'); end if;
  update ia_fotos set total = total + (case when plus then 0 else 1 end), hoy = hoy + 1 where alumno_id = p_alumno;
  return jsonb_build_object('ok', true, 'quedan', case when plus then null else 2 - f.total end);
end $$;

create or replace function ia_devolver_foto(p_alumno text) returns void
language sql volatile security definer set search_path = public as $$
  update ia_fotos set total = case when exists(select 1 from premium where alumno_id = p_alumno and hasta >= current_date) then total else greatest(total-1,0) end, hoy = greatest(hoy-1,0) where alumno_id = p_alumno;
$$;

-- Sin nombre, código ni teléfono: solo lo que hace falta para responder bien
create or replace function ia_preguntas(p_alumno text)
returns table(id bigint, texto text, sobre text, perfil jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.texto, p.sobre, jsonb_build_object('edad', a.edad, 'genero', a.genero, 'peso_kg', a.peso_actual, 'altura_cm', a.altura, 'objetivo', a.objetivo, 'nivel', a.nivel,
    'lugar', d.data->'lugar_entreno', 'dias', d.data->'dias_disponibles', 'lesiones', d.data->'lesiones', 'salud', d.data->'condiciones_medicas', 'no_come', d.data->'alergias',
    'gimnasio_sin', g.data->'faltan', 'comida', c.data->'r')
  from preguntas p join alumnos a on a.id = p.alumno_id and a.activo
  left join datos_alumno d on d.alumno_id = a.id and d.clave = 'intake'
  left join datos_alumno g on g.alumno_id = a.id and g.clave = 'gimnasio'
  left join datos_alumno c on c.alumno_id = a.id and c.clave = 'mi_comida'
  where p.alumno_id = p_alumno and p.respuesta is null and p.creado > now() - interval '3 days'
  order by p.creado desc limit 3;
$$;

create or replace function ia_responder(p_id bigint, p_respuesta text) returns void
language sql volatile security definer set search_path = public as $$
  update preguntas set respuesta = left(p_respuesta, 1500), respondido = now() where id = p_id and respuesta is null;
$$;
revoke all on function ia_usar_foto(text), ia_devolver_foto(text), ia_preguntas(text), ia_responder(bigint,text) from public, anon, authenticated;
grant execute on function ia_usar_foto(text), ia_devolver_foto(text), ia_preguntas(text), ia_responder(bigint,text) to service_role;
