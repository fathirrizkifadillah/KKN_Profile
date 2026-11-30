import { revalidatePath } from "next/cache";

export function revalidateAllSitePaths() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/tim");
  revalidatePath("/desa");
  revalidatePath("/proker");
  revalidatePath("/dokumentasi");
  revalidatePath("/laporan");
  revalidatePath("/kontak");
  revalidatePath("/admin");
}
