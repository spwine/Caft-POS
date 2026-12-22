import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const sb = db();
  const [s, c, i] = await Promise.all([
    sb
      .from("settings")
      .select("shop_name,is_open,closed_message")
      .eq("id", 1)
      .single(),
    sb.from("categories").select("*").order("sort").order("id"),
    sb.from("menu_items").select("*").order("sort").order("id"),
  ]);
  if (s.error || c.error || i.error) {
    return Response.json({ error: "โหลดเมนูไม่สำเร็จ" }, { status: 500 });
  }
  const categories = c.data
    .map((cat) => ({
      ...cat,
      items: i.data.filter((it) => it.category_id === cat.id),
    }))
    .filter((cat) => cat.items.length > 0);
  return Response.json({ settings: s.data, categories });
}
// import { db } from "@/lib/supabase";

// export const dynamic = "force-dynamic";

// export async function GET() {
//   try {
//     const sb = db();
//     const [s, c, i] = await Promise.all([
//       sb
//         .from("settings")
//         .select("shop_name,is_open,closed_message")
//         .eq("id", 1)
//         .single(),
//       sb.from("categories").select("*").order("sort").order("id"),
//       sb.from("menu_items").select("*").order("sort").order("id"),
//     ]);
//     const err = s.error || c.error || i.error;
//     if (err) {
//       console.error("menu error", err);
//       return Response.json(
//         { error: "โหลดเมนูไม่สำเร็จ", detail: err.message },
//         { status: 500 },
//       );
//     }
//     const categories = c.data
//       .map((cat) => ({
//         ...cat,
//         items: i.data.filter((it) => it.category_id === cat.id),
//       }))
//       .filter((cat) => cat.items.length > 0);
//     return Response.json({ settings: s.data, categories });
//   } catch (e) {
//     console.error("menu exception", e);
//     return Response.json(
//       { error: "โหลดเมนูไม่สำเร็จ", detail: String(e.message || e) },
//       { status: 500 },
//     );
//   }
// }
