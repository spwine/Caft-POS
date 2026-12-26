-- CAFT POS v2 — รันใน Supabase > SQL Editor (รันซ้ำได้ ไม่ทำให้ข้อมูลเสีย)
-- เพิ่ม: ชุดตัวเลือก, group order, โปรไฟล์ลูกค้า, รายการตึก

-- 1) รายการตึกที่ส่งได้ (แก้ได้ที่หลังบ้าน > ตั้งค่า)
alter table settings add column if not exists buildings jsonb not null default '["ตึก A","ตึก B"]';

-- 2) ชุดตัวเลือก (option groups) ใช้ซ้ำได้หลายเมนู เช่น เมล็ดกาแฟ / ความหวาน / น้ำแข็ง
create table if not exists option_groups (
  id bigint generated always as identity primary key,
  name text not null,
  multi boolean not null default false,      -- เลือกได้หลายอย่าง
  required boolean not null default true,    -- ต้องเลือกอย่างน้อย 1
  sort int not null default 0
);

create table if not exists option_choices (
  id bigint generated always as identity primary key,
  group_id bigint not null references option_groups(id) on delete cascade,
  name text not null,
  extra numeric(10,2) not null default 0,
  is_default boolean not null default false,
  is_available boolean not null default true,
  sort int not null default 0
);
create index if not exists option_choices_group_idx on option_choices (group_id);

create table if not exists menu_item_option_groups (
  item_id bigint not null references menu_items(id) on delete cascade,
  group_id bigint not null references option_groups(id) on delete cascade,
  primary key (item_id, group_id)
);

-- 3) รายการในออเดอร์เก็บตัวเลือกที่เลือกจริง (snapshot) + ชื่อสมาชิก (group order)
alter table order_items add column if not exists options jsonb not null default '[]';
alter table order_items add column if not exists member text;

-- 4) โปรไฟล์ลูกค้า
create table if not exists customers (
  line_user_id text primary key,
  name text not null default '',
  building text not null default '',
  room text not null default '',
  updated_at timestamptz not null default now()
);

-- 5) Group order (ฟีเจอร์ซ่อน แอดมินสร้างและส่งเท่านั้น)
create table if not exists group_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  location text not null default '',
  note text not null default '',
  status text not null default 'open' check (status in ('open','closed','submitted','cancelled')),
  order_id uuid references orders(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists group_order_items (
  id bigint generated always as identity primary key,
  group_id uuid not null references group_orders(id) on delete cascade,
  line_user_id text not null,
  member_name text not null default '',
  item_id bigint references menu_items(id) on delete set null,
  name text not null,
  options jsonb not null default '[]',
  unit_price numeric(10,2) not null,
  qty int not null check (qty > 0),
  created_at timestamptz not null default now()
);
create index if not exists group_order_items_group_idx on group_order_items (group_id);

-- 6) ย้ายตัวเลือกแบบเก่า (menu_items.options) เป็นชุดตัวเลือกใหม่ — ทำครั้งเดียว ตอนที่ยังไม่มีชุดตัวเลือก
do $$
declare r record; gid bigint;
begin
  if not exists (select 1 from option_groups) then
    for r in select distinct options from menu_items where jsonb_typeof(options) = 'array' and jsonb_array_length(options) > 0 loop
      insert into option_groups (name, multi, required) values ('ตัวเลือก', false, true) returning id into gid;
      insert into option_choices (group_id, name, extra, is_default, sort)
        select gid, e.value->>'name', coalesce((e.value->>'extra')::numeric, 0), (e.ord = 1), e.ord::int
        from jsonb_array_elements(r.options) with ordinality as e(value, ord);
      insert into menu_item_option_groups (item_id, group_id)
        select id, gid from menu_items where options = r.options;
    end loop;
  end if;
end $$;

-- 7) ความปลอดภัย: เปิด RLS ไม่มี policy (ใช้ผ่านเซิร์ฟเวอร์ด้วย service_role เท่านั้น)
alter table option_groups enable row level security;
alter table option_choices enable row level security;
alter table menu_item_option_groups enable row level security;
alter table customers enable row level security;
alter table group_orders enable row level security;
alter table group_order_items enable row level security;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
