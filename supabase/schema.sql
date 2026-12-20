-- CAFT POS schema — รันใน Supabase > SQL Editor

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  shop_name text not null default 'CAFT',
  is_open boolean not null default false,
  closed_message text not null default 'ร้านปิดอยู่ตอนนี้ แวะมาใหม่ช่วงเปิดร้านนะ 🐾',
  promptpay_id text not null default ''
);
insert into settings (id) values (1) on conflict do nothing;

create table if not exists categories (
  id bigint generated always as identity primary key,
  name text not null,
  sort int not null default 0
);

create table if not exists menu_items (
  id bigint generated always as identity primary key,
  category_id bigint not null references categories(id) on delete restrict,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  sort int not null default 0,
  -- ตัวเลือก เช่น [{"name":"เย็น","extra":5}]
  options jsonb not null default '[]'
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity,
  line_user_id text not null,
  customer_name text not null,
  location text not null default '',
  note text not null default '',
  total numeric(10,2) not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','slip_uploaded','preparing','ready','completed','cancelled')),
  slip_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on orders (status);
create index if not exists orders_created_idx on orders (created_at desc);
create index if not exists orders_user_idx on orders (line_user_id);
create index if not exists orders_no_idx on orders (order_no);

create table if not exists order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  item_id bigint references menu_items(id) on delete set null,
  name text not null,
  option text,
  unit_price numeric(10,2) not null,
  qty int not null check (qty > 0)
);
create index if not exists order_items_order_idx on order_items (order_id);

-- บัญชีรายรับรายจ่าย (ออเดอร์หน้าร้านจะถูกบันทึกอัตโนมัติเมื่อยืนยันรับเงิน)
create table if not exists ledger (
  id bigint generated always as identity primary key,
  entry_date date not null,
  kind text not null check (kind in ('income','expense')),
  source text not null default 'other' check (source in ('pos','grab','lineman','other')),
  category text not null default '',
  amount numeric(12,2) not null check (amount >= 0),   -- ยอดขายรวม (income) หรือจำนวนเงิน (expense)
  fee numeric(12,2) not null default 0 check (fee >= 0), -- ค่าหักจากแพลตฟอร์ม (GP ฯลฯ)
  orders_count int not null default 0,
  note text not null default '',
  order_id uuid unique references orders(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists ledger_date_idx on ledger (entry_date);

-- เปิด RLS ทุกตาราง และไม่สร้าง policy -> เข้าถึงได้เฉพาะ service_role จากฝั่งเซิร์ฟเวอร์เท่านั้น
alter table settings enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table ledger enable row level security;

-- Storage: menu = public (รูปเมนู), slips = private (สลิป)
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('slips', 'slips', false) on conflict do nothing;
