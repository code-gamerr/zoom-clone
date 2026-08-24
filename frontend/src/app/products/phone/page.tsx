import { redirect } from "next/navigation";

/** Alias: catalog waffle used /products/phone; Zoom CMS path is voip-phone. */
export default function Page() {
  redirect("/products/voip-phone");
}
