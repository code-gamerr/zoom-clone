import { redirect } from "next/navigation";

/** Alias: some nav rewrites used /products/mail-calendar; Zoom CMS path is email-calendar. */
export default function Page() {
  redirect("/products/email-calendar");
}
